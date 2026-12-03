/** « 0 exercice », « 1 exercice », « 3 exercices ». */
export function exerciseCountLabel(count: number): string {
  return `${count} exercice${count > 1 ? 's' : ''}`;
}
