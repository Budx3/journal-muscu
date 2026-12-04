/**
 * Import d'un fichier d'échange JSON v1 produit par Claude (US40, décision B4).
 *
 * Trois temps, pour ne jamais écrire un fichier douteux :
 * 1. lecture : JSON, dates normalisées, validation stricte par le schéma d'échange ;
 * 2. plan de fusion (fonction pure) : ce qui sera ajouté, renommé ou ignoré. Il sert à l'aperçu ;
 * 3. écriture : le plan est recalculé dans une seule transaction (la base a pu changer depuis
 *    l'aperçu) puis tout est écrit d'un coup. Une erreur annule tout.
 */
import { db } from '../../data/db';
import {
  exchangeFileSchema,
  type ExchangeFile,
  type ExchangeMovement,
  type ExchangeWorkout,
} from '../../data/exchangeSchemas';
import {
  formatIssuePath,
  formatZodError,
  type Movement,
  type Routine,
  type Workout,
  type WorkoutRecord,
} from '../../data/schemas';
import { newId, nowIso } from '../../lib/ids';

export type Checked<T> = { ok: true; value: T } | { ok: false; errors: string[] };

// --- 1. Lecture ---

/**
 * Date et heure avec fuseau explicite (Z ou ±hh:mm), secondes et millisecondes facultatives.
 * Sans fuseau, l'heure dépendrait du téléphone : la date est laissée telle quelle, et refusée.
 */
const DATE_TIME_WITH_ZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

function normalizeDate(value: unknown): unknown {
  if (typeof value !== 'string' || !DATE_TIME_WITH_ZONE.test(value)) return value;
  const time = Date.parse(value);
  return Number.isNaN(time) ? value : new Date(time).toISOString();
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

/** Lit le texte d'un fichier : JSON, puis validation stricte. Chaque erreur cite son chemin. */
export function parseImportText(text: string): Checked<ExchangeFile> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['Fichier illisible : ce n’est pas du JSON'] };
  }
  const result = exchangeFileSchema.safeParse(normalizeDates(raw));
  if (!result.success) return { ok: false, errors: formatZodError(result.error).split('\n') };
  return { ok: true, value: result.data };
}

// --- 2. Plan de fusion ---

/** Ce que la base contient déjà, pour la fusion. */
export interface ExistingData {
  /** Identifiant de chaque mouvement, par clé (archivés compris). */
  movementIdsByKey: ReadonlyMap<string, string>;
  routineNames: ReadonlySet<string>;
  /** Dates de début des entraînements, au format stocké. */
  workoutStarts: ReadonlySet<string>;
}

export interface ImportPlan {
  /** Mouvements du fichier dont la clé est inconnue : ils seront créés. */
  newMovements: ExchangeMovement[];
  /** Mouvements du fichier déjà en base : gardés tels quels. */
  knownMovementCount: number;
  /** Routines à créer, avec leur nom final (« Push A (2) » si le nom est pris). */
  routines: { name: string; exerciseCount: number; source: ExchangeFile['routines'][number] }[];
  /** Entraînements à créer. */
  newWorkouts: ExchangeWorkout[];
  /** Entraînements ignorés : même date de début qu'un entraînement déjà présent. */
  skippedWorkoutCount: number;
  /** Vrai si le fichier contient des entraînements. */
  hasWorkouts: boolean;
}

/** « Push A », puis « Push A (2) », « Push A (3) »… selon les noms déjà pris. */
export function uniqueRoutineName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(name)) return name;
  for (let rank = 2; ; rank++) {
    const candidate = `${name} (${rank})`;
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Plan de fusion :
 * - mouvement de clé connue : gardé tel quel, jamais écrasé ;
 * - routine de même nom : importée avec « (2) » ;
 * - entraînement de même date de début : ignoré ;
 * - mouvement cité ni dans le fichier ni en base : tout le fichier est refusé.
 */
export function planImport(file: ExchangeFile, existing: ExistingData): Checked<ImportPlan> {
  const fileKeys = new Set(file.movements.map((movement) => movement.key));
  const errors: string[] = [];
  const checkKey = (key: string, path: (string | number)[]) => {
    if (!fileKeys.has(key) && !existing.movementIdsByKey.has(key)) {
      errors.push(`${formatIssuePath(path)} : Mouvement inconnu : ${key}`);
    }
  };
  file.routines.forEach((routine, routineIndex) =>
    routine.exercises.forEach((exercise, exerciseIndex) =>
      checkKey(exercise.movementKey, [
        'routines',
        routineIndex,
        'exercises',
        exerciseIndex,
        'movementKey',
      ]),
    ),
  );
  file.workouts.forEach((workout, workoutIndex) =>
    workout.exercises.forEach((exercise, exerciseIndex) =>
      checkKey(exercise.movementKey, [
        'workouts',
        workoutIndex,
        'exercises',
        exerciseIndex,
        'movementKey',
      ]),
    ),
  );
  if (errors.length > 0) return { ok: false, errors };

  const newMovements = file.movements.filter(
    (movement) => !existing.movementIdsByKey.has(movement.key),
  );

  const takenNames = new Set(existing.routineNames);
  const routines = file.routines.map((routine) => {
    const name = uniqueRoutineName(routine.name, takenNames);
    takenNames.add(name);
    return { name, exerciseCount: routine.exercises.length, source: routine };
  });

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
      knownMovementCount: file.movements.length - newMovements.length,
      routines,
      newWorkouts,
      skippedWorkoutCount: file.workouts.length - newWorkouts.length,
      hasWorkouts: file.workouts.length > 0,
    },
  };
}

/** Lecture de ce qui sert à la fusion. Dans une transaction, pour une image cohérente. */
export async function readExistingData(): Promise<ExistingData> {
  const movements = await db.movements.toArray();
  const routines = await db.routines.toArray();
  const starts = await db.workouts.orderBy('startedAt').keys();
  return {
    movementIdsByKey: new Map(movements.map((movement) => [movement.key, movement.id])),
    routineNames: new Set(routines.map((routine) => routine.name)),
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
  routinesAdded: number;
  workoutsAdded: number;
  workoutsSkipped: number;
  hasWorkouts: boolean;
}

/** Instant décalé de quelques millisecondes : garde l'ordre du fichier dans les listes triées. */
function shifted(iso: string, ms: number): string {
  return new Date(Date.parse(iso) + ms).toISOString();
}

/** Construit les lignes à écrire depuis le plan. */
export function buildRecords(
  plan: ImportPlan,
  existing: ExistingData,
  now: string,
): { movements: Movement[]; routines: Routine[]; workouts: Workout[] } {
  const ids = new Map(existing.movementIdsByKey);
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
      setupNotes: source.setupNotes ?? '',
      notes: source.notes ?? '',
      archived: source.archived ?? false,
      createdAt: now,
      updatedAt: now,
    };
  });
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
        plannedSets: exercise.plannedSets,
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

  return { movements, routines, workouts };
}

/**
 * Importe le fichier en une seule transaction : tout ou rien. Le plan est recalculé sur l'état de
 * la base au moment de l'écriture. Lève ImportRejectedError si le fichier n'est plus acceptable.
 */
export function applyImport(file: ExchangeFile, now: string = nowIso()): Promise<ImportReport> {
  return db.transaction('rw', [db.movements, db.routines, db.workouts], async () => {
    const existing = await readExistingData();
    const plan = planImport(file, existing);
    if (!plan.ok) throw new ImportRejectedError(plan.errors);
    const records = buildRecords(plan.value, existing, now);
    await db.movements.bulkAdd(records.movements);
    await db.routines.bulkAdd(records.routines);
    await db.workouts.bulkAdd(records.workouts as WorkoutRecord[]);
    return {
      movementsAdded: records.movements.length,
      routinesAdded: records.routines.length,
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
  const parts = [
    countLabel(report.movementsAdded, 'mouvement ajouté', 'mouvements ajoutés'),
    countLabel(report.routinesAdded, 'routine ajoutée', 'routines ajoutées'),
  ];
  if (report.hasWorkouts) {
    parts.push(countLabel(report.workoutsAdded, 'entraînement ajouté', 'entraînements ajoutés'));
  }
  parts.push(countLabel(report.workoutsSkipped, 'entraînement ignoré', 'entraînements ignorés'));
  return parts.join(', ');
}
