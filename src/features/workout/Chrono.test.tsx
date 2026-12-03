import { act, fireEvent, render, screen } from '@testing-library/react';
import { Chrono } from './Chrono';

const NOW = new Date('2026-12-03T18:00:00.000Z');
const ago = (minutes: number, seconds = 0) =>
  new Date(NOW.getTime() - (minutes * 60 + seconds) * 1000).toISOString();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const chrono = () => screen.getByRole('timer', { name: 'Durée de l’entraînement' });
const pass = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds));

describe('Chrono (US30)', () => {
  it('démarré il y a 65 min : affiche 1:05:xx', () => {
    render(<Chrono startedAt={ago(65, 12)} />);
    expect(chrono()).toHaveTextContent('1:05:12');
  });

  it('démarré il y a 4 min 07 s : affiche 04:07, puis avance chaque seconde', () => {
    render(<Chrono startedAt={ago(4, 7)} />);
    expect(chrono()).toHaveTextContent('04:07');
    pass(1000);
    expect(chrono()).toHaveTextContent('04:08');
    pass(60_000);
    expect(chrono()).toHaveTextContent('05:08');
  });

  it('change au passage de la seconde comptée depuis le début', () => {
    render(<Chrono startedAt={new Date(NOW.getTime() - 4300).toISOString()} />);
    pass(699);
    expect(chrono()).toHaveTextContent('00:04');
    pass(1);
    expect(chrono()).toHaveTextContent('00:05');
  });

  it('reste juste après fermeture et réouverture de l’app', () => {
    const startedAt = ago(10);
    const first = render(<Chrono startedAt={startedAt} />);
    first.unmount();
    vi.setSystemTime(new Date(NOW.getTime() + 30 * 60_000));
    render(<Chrono startedAt={startedAt} />);
    expect(chrono()).toHaveTextContent('40:00');
  });

  it('est juste dès le retour au premier plan', () => {
    render(<Chrono startedAt={ago(1)} />);
    // En arrière-plan, les minuteries sont gelées mais l'heure avance.
    vi.setSystemTime(new Date(NOW.getTime() + 5 * 60_000));
    act(() => {
      fireEvent(document, new Event('visibilitychange'));
    });
    expect(chrono()).toHaveTextContent('06:00');
  });

  it('a des chiffres à chasse fixe', () => {
    render(<Chrono startedAt={ago(1)} />);
    expect(chrono()).toHaveClass('tabular-nums');
  });
});
