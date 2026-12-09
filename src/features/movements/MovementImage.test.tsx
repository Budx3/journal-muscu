import { render } from '@testing-library/react';
import { movementFixture } from '../../test/dataFixtures';
import { MovementImage } from './MovementImage';
import { MovementPictogram, MovementThumbnail } from './MovementPictogram';

describe('MovementImage : repli sans photo (US45)', () => {
  it('sans photo : le repli fourni', () => {
    const { container } = render(
      <MovementImage
        image={undefined}
        className="size-12"
        fallback={<span data-testid="repli" />}
      />,
    );
    expect(container.querySelector('[data-testid="repli"]')).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
  });

  it('avec photo : la photo reste prioritaire sur le repli', () => {
    const { container } = render(
      <MovementImage
        image={new Blob(['webp'], { type: 'image/webp' })}
        className="size-12"
        fallback={<span data-testid="repli" />}
      />,
    );
    expect(container.querySelector('img')).toBeInTheDocument();
    expect(container.querySelector('[data-testid="repli"]')).not.toBeInTheDocument();
  });

  it('sans photo ni repli : l’emplacement vide d’avant', () => {
    const { container } = render(<MovementImage image={undefined} className="size-12" />);
    expect(container.querySelector('span')).toHaveClass('bg-surface-muted');
  });
});

describe('MovementPictogram (US45)', () => {
  it.each([
    'barre',
    'halteres',
    'kettlebell',
    'poulie',
    'machine',
    'poids_du_corps',
    'autre',
  ] as const)('%s : un dessin en trait', (equipment) => {
    const { container } = render(
      <MovementPictogram movement={movementFixture({ equipment })} className="size-12" />,
    );
    const svg = container.querySelector('svg');
    expect(svg?.children.length).toBeGreaterThan(0);
    expect(svg).toHaveAttribute('stroke', 'currentColor');
  });

  it('change de dessin et de couleur avec le mouvement', () => {
    const { container, rerender } = render(
      <MovementThumbnail movement={movementFixture({ equipment: 'barre' })} />,
    );
    const before = container.innerHTML;
    rerender(
      <MovementThumbnail
        movement={movementFixture({
          equipment: 'poulie',
          primaryMuscle: 'dos',
          secondaryMuscles: [],
        })}
      />,
    );
    const pictogram = container.querySelector('[data-pictogram]');
    expect(pictogram).toHaveAttribute('data-pictogram', 'poulie');
    expect(pictogram).toHaveClass('text-muscle-dos');
    expect(container.innerHTML).not.toBe(before);
  });
});
