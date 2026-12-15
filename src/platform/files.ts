/** Enregistrement d'un fichier exporté (US37, US38, US52) : contrat commun au web et à l'app native. */

/**
 * Ce qu'est devenu le fichier :
 * - `partage` : envoyé par la feuille de partage ;
 * - `telecharge` : téléchargé par le navigateur ;
 * - `enregistre` : écrit dans le dossier Documents du téléphone (app native) ;
 * - `annule` : l'utilisateur a fermé la feuille de partage, rien n'a été gardé.
 */
export type Delivery = 'partage' | 'telecharge' | 'enregistre' | 'annule';

/**
 * Livre un fichier texte sous ce nom. La plateforme écrit `content` tel quel, en UTF-8 : le
 * fichier obtenu est le même octet pour octet sur le web et dans l'app native.
 */
export type SaveFile = (name: string, content: string, type: string) => Promise<Delivery>;
