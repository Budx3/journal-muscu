import { doneLabel } from './exercisePickerLabels';

describe('bouton du bas du sélecteur (US20)', () => {
  it.each([
    [0, 'Fermer'],
    [1, 'Terminé · 1 ajouté'],
    [2, 'Terminé · 2 ajoutés'],
  ])('%i ajout(s) : « %s »', (count, label) => {
    expect(doneLabel(count)).toBe(label);
  });
});
