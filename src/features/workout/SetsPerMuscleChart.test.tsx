import { render, screen } from '@testing-library/react';
import type { MuscleSetCount } from './finish';
import { SetsPerMuscleChart } from './SetsPerMuscleChart';

describe('SetsPerMuscleChart (US48)', () => {
  it('rien sans donnée : la carte n’apparaît pas', () => {
    const { container } = render(<SetsPerMuscleChart data={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('largeur proportionnelle au plus grand total, valeur « 4 +9 »', () => {
    const data: MuscleSetCount[] = [
      { muscle: 'triceps', direct: 4, indirect: 9 }, // total 13, max
      { muscle: 'pectoraux', direct: 3, indirect: 0 }, // total 3
    ];
    render(<SetsPerMuscleChart data={data} />);
    expect(screen.getByText('Séries par muscle')).toBeInTheDocument();
    expect(screen.getByText('+9')).toBeInTheDocument();

    const triceps = screen.getByText('Triceps').closest('div')!;
    const spans = triceps.querySelectorAll('span[style]');
    expect(spans[0]).toHaveStyle({ width: `${(4 / 13) * 100}%` });
    expect(spans[1]).toHaveStyle({ width: `${(9 / 13) * 100}%` });

    const pecs = screen.getByText('Pectoraux').closest('div')!;
    const pecsSpans = pecs.querySelectorAll('span[style]');
    expect(pecsSpans[0]).toHaveStyle({ width: `${(3 / 13) * 100}%` });
  });

  it('texte accessible : phrases lisibles par le lecteur d’écran, barres décoratives', () => {
    const data: MuscleSetCount[] = [
      { muscle: 'epaules', direct: 0, indirect: 3 },
      { muscle: 'pectoraux', direct: 3, indirect: 0 },
    ];
    render(<SetsPerMuscleChart data={data} />);
    expect(screen.getByText('Épaules : 3 séries indirectes')).toBeInTheDocument();
    expect(screen.getByText('Pectoraux : 3 séries directes')).toBeInTheDocument();
  });
});
