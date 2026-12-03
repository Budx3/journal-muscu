import { act, fireEvent, render, screen } from '@testing-library/react';
import { SAVED_FEEDBACK_MS, SavedFeedback } from './SavedFeedback';
import { TOAST_DURATION_MS, useToast } from './toast';
import { ToastProvider } from './ToastProvider';

function ToastTrigger({ message }: { message: string }) {
  const show = useToast();
  return (
    <button type="button" onClick={() => show(message)}>
      Montrer
    </button>
  );
}

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('affiche le message dans une zone lue par les lecteurs d’écran', () => {
    render(
      <ToastProvider>
        <ToastTrigger message="Enregistré" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Montrer' }));
    expect(screen.getByRole('status')).toHaveTextContent('Enregistré');
  });

  it('disparaît seul après 2,2 s', () => {
    expect(TOAST_DURATION_MS).toBe(2200);
    render(
      <ToastProvider>
        <ToastTrigger message="Enregistré" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Montrer' }));
    act(() => vi.advanceTimersByTime(2199));
    expect(screen.getByRole('status')).toHaveTextContent('Enregistré');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('un nouveau message relance les 2,2 s', () => {
    render(
      <ToastProvider>
        <ToastTrigger message="Encore" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Montrer' }));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(screen.getByRole('button', { name: 'Montrer' }));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('status')).toHaveTextContent('Encore');
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('useToast hors ToastProvider lève une erreur explicite', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ToastTrigger message="x" />)).toThrow(/ToastProvider/);
  });
});

describe('SavedFeedback', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const liseré = () => screen.queryByTestId('liseré-enregistré');

  it('au repos : ni liseré ni message', () => {
    render(<SavedFeedback savedAt={null}>Note</SavedFeedback>);
    expect(liseré()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('après un enregistrement : liseré vert qui s’estompe et message, retirés après 1,5 s', () => {
    expect(SAVED_FEEDBACK_MS).toBe(1500);
    const { rerender } = render(<SavedFeedback savedAt={null}>Note</SavedFeedback>);
    rerender(<SavedFeedback savedAt={1000}>Note</SavedFeedback>);
    expect(liseré()).toHaveClass('border-success', 'animate-saved');
    expect(screen.getByRole('status')).toHaveTextContent('Enregistré');

    act(() => vi.advanceTimersByTime(1500));
    expect(liseré()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('un nouvel enregistrement relance le retour visuel, sans recréer le contenu', () => {
    const { rerender } = render(
      <SavedFeedback savedAt={1000} message="Note enregistrée">
        <input aria-label="Note" />
      </SavedFeedback>,
    );
    const input = screen.getByRole('textbox', { name: 'Note' });
    act(() => vi.advanceTimersByTime(1500));
    rerender(
      <SavedFeedback savedAt={2000} message="Note enregistrée">
        <input aria-label="Note" />
      </SavedFeedback>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Note enregistrée');
    expect(screen.getByRole('textbox', { name: 'Note' })).toBe(input);
  });
});
