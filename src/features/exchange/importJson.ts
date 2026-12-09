/**
 * Import d'un fichier d'échange JSON v1 produit par Claude, ou d'une sauvegarde US37 (US40, B4).
 *
 * Trois temps, pour ne jamais écrire un fichier douteux :
 * 1. lecture : JSON, dates normalisées, validation stricte par le schéma d'échange ;
 * 2. plan de fusion (fonction pure) : ce qui sera ajouté, mis à jour, renommé ou ignoré. Il sert à
 *    l'aperçu ;
 * 3. écriture : le plan est recalculé dans une seule transaction (la base a pu changer depuis
 *    l'aperçu) puis tout est écrit d'un coup. Une erreur annule tout.
 */
import { z } from 'zod';
import { db } from '../../data/db';
import { ValidationError } from '../../data/errors';
import {
  exchangeFileSchema,
  type ExchangeFile,
  type ExchangeMovement,
  type ExchangeRoutine,
  type ExchangeWorkout,
} from '../../data/exchangeSchemas';
import {
  formatIssuePath,
  formatZodError,
  type Movement,
  type PlannedSet,
  type Routine,
  type Workout,
  type WorkoutRecord,
} from '../../data/schemas';
import { equipmentOf } from '../../lib/equipment';
import { newId, nowIso } from '../../lib/ids';

export type Checked<T> = { ok: true; value: T } | { ok: false; errors: string[] };

// --- 1. Lecture ---

/**
 * Date et heure ISO 8601 avec fuseau (Z ou ±hh:mm), précision libre. Zod vérifie le calendrier
 * (30 février, 24:00 refusés) : Date.parse, lui, décalerait ces dates sans erreur.
 */
const zonedDateTimeSchema = z.iso.datetime({ offset: true });

function normalizeDate(value: unknown): unknown {
  // Une date sans fuseau, ou impossible, est laissée telle quelle : la validation la refuse.
  if (!zonedDateTimeSchema.safeParse(value).success) return value;
  return new Date(Date.parse(value as string)).toISOString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Écrit les dates au format stocké (toISOString : UTC, millisecondes), avant la validation et avant
 * de comparer les dates de début : …00Z et …00.000+00:00 désignent le même entraînement.
 */
export function normalizeDates(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const copy: Record<string, unknown> = { ...raw };
  if ('exportedAt' in copy) copy.exportedAt = normalizeDate(copy.exportedAt);
  if (Array.isArray(copy.workouts)) {
    copy.workouts = copy.workouts.map((workout: unknown) => {
      if (!isRecord(workout)) return workout;
      const next: Record<string, unknown> = { ...workout };
      if ('startedAt' in next) next.startedAt = normalizeDate(next.startedAt);
      if ('endedAt' in next) next.endedAt = normalizeDate(next.endedAt);
      return next;
    });
  }
  return copy;
}

/**
 * JSON du texte. Claude entoure parfois sa réponse d'un bloc de code ou d'une phrase, malgré la
 * consigne : on retente alors avec le texte du premier « { » au dernier « } ».
 */
function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start === -1 || end <= start) return { ok: false };
    try {
      return { ok: true, value: JSON.parse(text.slice(start, end + 1)) };
    } catch {
      return { ok: false };
    }
  }
}

/** Lit le texte d'un fichier : JSON, puis validation stricte. Chaque erreur cite son chemin. */
export function parseImportText(text: string): Checked<ExchangeFile> {
  const json = parseJson(text);
  if (!json.ok) return { ok: false, errors: ['Fichier illisible : ce n’est pas du JSON'] };
  const result = exchangeFileSchema.safeParse(normalizeDates(json.value));
  if (!result.success) return { ok: false, errors: formatZodError(result.error).split('\n') };
  return { ok: true, value: result.data };
}

// --- 2. Plan de fusion ---

/** Nom comparé sans tenir compte des majuscules ni des espaces autour. */
function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase('fr');
}

/**
 * Empreinte d'une routine : nom (sans suffixe « (2) », sans majuscules) et contenu complet. Deux
 * routines de même empreinte sont identiques : réimporter la même routine ne la duplique pas.
 */
export function routineSignature(routine: ExchangeRoutine): string {
  const baseName = nameKey(routine.name.trim().replace(/ \(\d+\)$/, ''));
  return JSON.stringify([
    baseName,
    routine.exercises.map((exercise) => [
      exercise.movementKey,
      exercise.restSec,
      exercise.plannedSets.map((set) => [set.reps, set.load, set.rpe ?? null]),
    ]),
  ]);
}

/** Ce que la base contient déjà, pour la fusion. */
export interface ExistingData {
  /** Mouvements par clé (archivés compris). */
  movementsByKey: ReadonlyMap<string, Movement>;
  /** Routines, au format d'échange (mouvements cités par leur clé). */
  routines: readonly ExchangeRoutine[];
  /** Dates de début des entraînements, au format stocké. */
  workoutStarts: ReadonlySet<string>;
}

/** Champs d'un mouvement que le fichier peut mettre à jour. */
type MovementChanges = Partial<
  Pick<
    Movement,
    | 'name'
    | 'primaryMuscle'
    | 'secondaryMuscles'
    | 'type'
    | 'equipment'
    | 'setupNotes'
    | 'notes'
    | 'archived'
  >
>;

/**
 * Différences entre un mouvement en base et sa version du fichier. Un champ facultatif absent du
 * fichier (matériel, notes, archivage) n'est pas une différence : il garde sa valeur en base.
 */
export function movementChanges(stored: Movement, source: ExchangeMovement): MovementChanges {
  const changes: MovementChanges = {};
  if (source.name !== stored.name) changes.name = source.name;
  if (source.primaryMuscle !== stored.primaryMuscle) changes.primaryMuscle = source.primaryMuscle;
  if (source.secondaryMuscles.join() !== stored.secondaryMuscles.join()) {
    changes.secondaryMuscles = source.secondaryMuscles;
  }
  if (source.type !== stored.type) changes.type = source.type;
  if (source.equipment !== undefined && source.equipment !== stored.equipment) {
    changes.equipment = source.equipment;
  }
  if (source.setupNotes !== undefined && source.setupNotes !== stored.setupNotes) {
    changes.setupNotes = source.setupNotes;
  }
  if (source.notes !== undefined && source.notes !== stored.notes) changes.notes = source.notes;
  if (source.archived !== undefined && source.archived !== stored.archived) {
    changes.archived = source.archived;
  }
  return changes;
}

export interface ImportPlan {
  /** Mouvements du fichier dont la clé est inconnue : ils seront créés. */
  newMovements: ExchangeMovement[];
  /** Mouvements du fichier déjà en base, avec une autre version : mis à jour seulement sur demande. */
  changedMovements: { stored: Movement; changes: MovementChanges }[];
  /** Mouvements du fichier déjà en base. */
  knownMovementCount: number;
  /** Routines à créer, avec leur nom final (« Push A (2) » si le nom est pris). */
  routines: { name: string; exerciseCount: number; source: ExchangeRoutine }[];
  /** Routines ignorées : identiques à une routine déjà présente (même nom, même contenu). */
  skippedRoutineCount: number;
  /** Entraînements à créer. */
  newWorkouts: ExchangeWorkout[];
  /** Entraînements ignorés : même date de début qu'un entraînement déjà présent. */
  skippedWorkoutCount: number;
  /** Vrai si le fichier contient des entraînements. */
  hasWorkouts: boolean;
}

/** Choix de l'utilisateur dans l'aperçu. */
export interface ImportOptions {
  /** Restauration : les mouvements déjà présents prennent la version du fichier (photo gardée). */
  updateKnownMovements?: boolean;
}

/** « Push A », puis « Push A (2) », « Push A (3) »… selon les noms déjà pris (sans majuscules). */
export function uniqueRoutineName(name: string, taken: Iterable<string>): string {
  const takenKeys = new Set([...taken].map(nameKey));
  if (!takenKeys.has(nameKey(name))) return name;
  for (let rank = 2; ; rank++) {
    const candidate = `${name} (${rank})`;
    if (!takenKeys.has(nameKey(candidate))) return candidate;
  }
}

/**
 * Plan de fusion :
 * - mouvement de clé connue : gardé tel quel, sauf restauration demandée ;
 * - routine identique (même nom, même contenu) : ignorée ; même nom, autre contenu : « (2) » ;
 * - entraînement de même date de début : ignoré ;
 * - mouvement cité ni dans le fichier ni en base : tout le fichier est refusé.
 */
export function planImport(file: ExchangeFile, existing: ExistingData): Checked<ImportPlan> {
  const fileKeys = new Set(file.movements.map((movement) => movement.key));
  const errors: string[] = [];
  const checkKeys = (
    list: 'routines' | 'workouts',
    items: readonly { exercises: readonly { movementKey: string }[] }[],
  ) =>
    items.forEach((item, itemIndex) =>
      item.exercises.forEach(({ movementKey }, exerciseIndex) => {
        if (!fileKeys.has(movementKey) && !existing.movementsByKey.has(movementKey)) {
          const path = formatIssuePath([
            list,
            itemIndex,
            'exercises',
            exerciseIndex,
            'movementKey',
          ]);
          errors.push(`${path} : Mouvement inconnu : ${movementKey}`);
        }
      }),
    );
  checkKeys('routines', file.routines);
  checkKeys('workouts', file.workouts);
  if (errors.length > 0) return { ok: false, errors };

  const newMovements: ExchangeMovement[] = [];
  const changedMovements: ImportPlan['changedMovements'] = [];
  for (const movement of file.movements) {
    const stored = existing.movementsByKey.get(movement.key);
    if (stored === undefined) {
      newMovements.push(movement);
      continue;
    }
    const changes = movementChanges(stored, movement);
    if (Object.keys(changes).length > 0) changedMovements.push({ stored, changes });
  }

  const signatures = new Set(existing.routines.map(routineSignature));
  const takenNames = existing.routines.map((routine) => routine.name);
  const routines: ImportPlan['routines'] = [];
  for (const routine of file.routines) {
    const signature = routineSignature(routine);
    if (signatures.has(signature)) continue;
    signatures.add(signature);
    const name = uniqueRoutineName(routine.name, takenNames);
    takenNames.push(name);
    routines.push({ name, exerciseCount: routine.exercises.length, source: routine });
  }

  const starts = new Set(existing.workoutStarts);
  const newWorkouts: ExchangeWorkout[] = [];
  for (const workout of file.workouts) {
    if (starts.has(workout.startedAt)) continue;
    starts.add(workout.startedAt);
    newWorkouts.push(workout);
  }

  return {
    ok: true,
    value: {
      newMovements,
      changedMovements,
      knownMovementCount: file.movements.length - newMovements.length,
      routines,
      skippedRoutineCount: file.routines.length - routines.length,
      newWorkouts,
      skippedWorkoutCount: file.workouts.length - newWorkouts.length,
      hasWorkouts: file.workouts.length > 0,
    },
  };
}

/** Vrai si l'import n'écrirait rien. */
export function isNothingToImport(plan: ImportPlan, options: ImportOptions = {}): boolean {
  return (
    plan.newMovements.length === 0 &&
    plan.routines.length === 0 &&
    plan.newWorkouts.length === 0 &&
    (!options.updateKnownMovements || plan.changedMovements.length === 0)
  );
}

/** Lecture de ce qui sert à la fusion. Dans une transaction, pour une image cohérente. */
export async function readExistingData(): Promise<ExistingData> {
  const movements = await db.movements.toArray();
  const routines = await db.routines.toArray();
  const starts = await db.workouts.orderBy('startedAt').keys();
  const keyById = new Map(movements.map((movement) => [movement.id, movement.key]));
  return {
    movementsByKey: new Map(movements.map((movement) => [movement.key, movement])),
    routines: routines.map((routine) => ({
      name: routine.name,
      exercises: [...routine.exercises]
        .sort((a, b) => a.order - b.order)
        .map((exercise) => ({
          movementKey: keyById.get(exercise.movementId) ?? exercise.movementId,
          restSec: exercise.restSec,
          plannedSets: exercise.plannedSets,
        })),
    })),
    workoutStarts: new Set(starts.map(String)),
  };
}

/** Un fichier lu et son plan de fusion : ce que montre l'aperçu. */
export interface ImportPreview {
  file: ExchangeFile;
  plan: ImportPlan;
}

/** Lit le fichier et calcule l'aperçu. N'écrit rien. */
export async function previewImport(text: string): Promise<Checked<ImportPreview>> {
  const parsed = parseImportText(text);
  if (!parsed.ok) return parsed;
  const existing = await db.transaction(
    'r',
    [db.movements, db.routines, db.workouts],
    readExistingData,
  );
  const plan = planImport(parsed.value, existing);
  if (!plan.ok) return plan;
  return { ok: true, value: { file: parsed.value, plan: plan.value } };
}

// --- 3. Écriture ---

/** Fichier refusé au moment de l'écriture (la base a changé depuis l'aperçu). */
export class ImportRejectedError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(`Import refusé :\n${errors.join('\n')}`);
    this.name = 'ImportRejectedError';
    this.errors = errors;
  }
}

export interface ImportReport {
  movementsAdded: number;
  movementsUpdated: number;
  routinesAdded: number;
  routinesSkipped: number;
  workoutsAdded: number;
  workoutsSkipped: number;
  hasWorkouts: boolean;
}

/** Instant décalé de quelques millisecondes : garde l'ordre du fichier dans les listes triées. */
function shifted(iso: string, ms: number): string {
  return new Date(Date.parse(iso) + ms).toISOString();
}

const toPlannedSet = (set: PlannedSet): PlannedSet =>
  set.rpe === undefined ? { reps: set.reps, load: set.load } : set;

/** Construit les lignes à écrire depuis le plan. */
export function buildRecords(
  plan: ImportPlan,
  existing: ExistingData,
  now: string,
  options: ImportOptions = {},
): {
  movements: Movement[];
  updatedMovements: Movement[];
  routines: Routine[];
  workouts: Workout[];
} {
  const ids = new Map([...existing.movementsByKey].map(([key, movement]) => [key, movement.id]));
  const movements = plan.newMovements.map((source): Movement => {
    const id = newId();
    ids.set(source.key, id);
    return {
      id,
      key: source.key,
      name: source.name,
      primaryMuscle: source.primaryMuscle,
      secondaryMuscles: source.secondaryMuscles,
      type: source.type,
      // Fichier produit avec l'ancien prompt : matériel déduit du nom (US45).
      equipment: source.equipment ?? equipmentOf(source.name, source.type),
      setupNotes: source.setupNotes ?? '',
      notes: source.notes ?? '',
      archived: source.archived ?? false,
      createdAt: now,
      updatedAt: now,
    };
  });
  // Id, clé, photo et date de création ne changent jamais.
  const updatedMovements = options.updateKnownMovements
    ? plan.changedMovements.map(({ stored, changes }) => ({
        ...stored,
        ...changes,
        updatedAt: now,
      }))
    : [];
  const idOf = (key: string): string => {
    const id = ids.get(key);
    // Impossible après planImport : chaque clé citée est dans le fichier ou en base.
    if (id === undefined) throw new ImportRejectedError([`Mouvement inconnu : ${key}`]);
    return id;
  };

  const routines = plan.routines.map(({ name, source }, index): Routine => {
    const createdAt = shifted(now, index);
    return {
      id: newId(),
      name,
      exercises: source.exercises.map((exercise, order) => ({
        movementId: idOf(exercise.movementKey),
        order,
        restSec: exercise.restSec,
        plannedSets: exercise.plannedSets.map(toPlannedSet),
      })),
      createdAt,
      updatedAt: createdAt,
    };
  });

  const workouts = plan.newWorkouts.map((source): Workout => ({
    id: newId(),
    name: source.name,
    // Toujours terminé : un second entraînement en cours serait refusé (A5).
    status: 'termine',
    startedAt: source.startedAt,
    endedAt: source.endedAt,
    ...(source.bodyweightKg === undefined ? {} : { bodyweightKg: source.bodyweightKg }),
    exercises: source.exercises.map((exercise, order) => ({
      movementId: idOf(exercise.movementKey),
      order,
      restSec: exercise.restSec,
      note: exercise.note,
      sets: exercise.sets.map((set, setOrder) => ({
        order: setOrder,
        reps: set.reps,
        load: set.load,
        ...(set.rpe === undefined ? {} : { rpe: set.rpe }),
        done: true,
      })),
    })),
  }));

  return { movements, updatedMovements, routines, workouts };
}

/**
 * Importe le fichier en une seule transaction : tout ou rien. Le plan est recalculé sur l'état de
 * la base au moment de l'écriture. Lève ImportRejectedError si le fichier n'est plus acceptable.
 */
export function applyImport(
  file: ExchangeFile,
  options: ImportOptions = {},
  now: string = nowIso(),
): Promise<ImportReport> {
  return db.transaction('rw', [db.movements, db.routines, db.workouts], async () => {
    const existing = await readExistingData();
    const plan = planImport(file, existing);
    if (!plan.ok) throw new ImportRejectedError(plan.errors);
    const records = buildRecords(plan.value, existing, now, options);
    await db.movements.bulkAdd(records.movements);
    await db.movements.bulkPut(records.updatedMovements);
    await db.routines.bulkAdd(records.routines);
    await db.workouts.bulkAdd(records.workouts as WorkoutRecord[]);
    return {
      movementsAdded: records.movements.length,
      movementsUpdated: records.updatedMovements.length,
      routinesAdded: records.routines.length,
      routinesSkipped: plan.value.skippedRoutineCount,
      workoutsAdded: records.workouts.length,
      workoutsSkipped: plan.value.skippedWorkoutCount,
      hasWorkouts: plan.value.hasWorkouts,
    };
  });
}

// --- Textes ---

/** « 0 routine ajoutée », « 1 routine ajoutée », « 2 routines ajoutées ». */
export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count > 1 ? plural : singular}`;
}

/** « 2 mouvements ajoutés, 1 routine ajoutée, 0 entraînement ignoré ». */
export function formatImportReport(report: ImportReport): string {
  const parts = [countLabel(report.movementsAdded, 'mouvement ajouté', 'mouvements ajoutés')];
  if (report.movementsUpdated > 0) {
    parts.push(
      countLabel(report.movementsUpdated, 'mouvement mis à jour', 'mouvements mis à jour'),
    );
  }
  parts.push(countLabel(report.routinesAdded, 'routine ajoutée', 'routines ajoutées'));
  if (report.routinesSkipped > 0) {
    parts.push(countLabel(report.routinesSkipped, 'routine ignorée', 'routines ignorées'));
  }
  if (report.hasWorkouts) {
    parts.push(countLabel(report.workoutsAdded, 'entraînement ajouté', 'entraînements ajoutés'));
  }
  parts.push(countLabel(report.workoutsSkipped, 'entraînement ignoré', 'entraînements ignorés'));
  return parts.join(', ');
}

/** Message d'erreur d'écriture, en français : jamais le texte brut d'IndexedDB. */
export function describeImportError(error: unknown): string[] {
  if (error instanceof ImportRejectedError) return error.errors;
  if (error instanceof ValidationError) return [error.message];
  const name = error instanceof Error ? error.name : 'inconnue';
  return [`Erreur de la base locale (${name}). Réessaie ; si elle revient, exporte tes données.`];
}
