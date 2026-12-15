import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Step } from '../../data/types';
import { StepScreen } from './StepScreen';
import { axeViolations } from '../../test/axe';

const step: Step = {
  id: 's2', activityId: 'a', position: 1, title: 'Put the bread in the toaster', instruction: 'Drop the slice into the slot at the top.',
  imageId: null, altText: 'A slice of bread going into a toaster', audioId: null, timerSeconds: null, safetyNote: 'The toaster is hot.',
};

describe('StepScreen (US-1, US-3, US-5)', () => {
  it('shows one step with progress in words, a segmented bar, and a screen-reader label', () => {
    render(<StepScreen activityTitle="Make toast" step={step} index={1} total={5} settings={DEFAULT_SETTINGS} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Step 2 of 5: Put the bread in the toaster');
    expect(screen.getByText('1 completed, 4 remaining')).toBeInTheDocument();
    expect(screen.getByText('The toaster is hot.')).toBeInTheDocument();
  });

  it('keeps Back first and Done last, and wires every control', async () => {
    const onBack = vi.fn();
    const onNext = vi.fn();
    const onRepeat = vi.fn();
    const onHelp = vi.fn();
    render(<StepScreen activityTitle="Make toast" step={step} index={1} total={5} settings={DEFAULT_SETTINGS} onBack={onBack} onNext={onNext} onRepeat={onRepeat} onHelp={onHelp} />);
    const controls = screen.getByRole('navigation', { name: 'Step controls' });
    const buttons = controls.querySelectorAll('button');
    expect(buttons[0]).toHaveTextContent('Back');
    expect(buttons[buttons.length - 1]).toHaveTextContent('Done, next step');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(screen.getByRole('button', { name: 'Hear it again' }));
    await user.click(screen.getByRole('button', { name: /Done, next step/ }));
    await user.click(screen.getByRole('button', { name: 'I need help' }));
    expect([onBack, onRepeat, onNext, onHelp].map((f) => f.mock.calls.length)).toEqual([1, 1, 1, 1]);
  });

  it('disables Back on the first step, and simple mode hides it', () => {
    const { rerender } = render(<StepScreen activityTitle="T" step={step} index={0} total={5} settings={DEFAULT_SETTINGS} />);
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    rerender(<StepScreen activityTitle="T" step={step} index={2} total={5} settings={{ ...DEFAULT_SETTINGS, simpleMode: true }} />);
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it('says "Done, all finished" on the last step', () => {
    render(<StepScreen activityTitle="T" step={step} index={4} total={5} settings={DEFAULT_SETTINGS} />);
    expect(screen.getByRole('button', { name: 'Done, all finished' })).toBeInTheDocument();
  });

  it('shows a timer only when the step has one and the client allows timers', () => {
    const timed = { ...step, timerSeconds: 120 };
    const { rerender } = render(<StepScreen activityTitle="T" step={timed} index={1} total={5} settings={DEFAULT_SETTINGS} />);
    expect(screen.getByRole('button', { name: 'Start timer' })).toBeInTheDocument();
    expect(screen.getByText('2:00')).toBeInTheDocument();
    rerender(<StepScreen activityTitle="T" step={timed} index={1} total={5} settings={{ ...DEFAULT_SETTINGS, showTimer: false }} />);
    expect(screen.queryByRole('button', { name: 'Start timer' })).toBeNull();
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <main>
        <StepScreen activityTitle="Make toast" step={{ ...step, timerSeconds: 60 }} index={1} total={5} settings={DEFAULT_SETTINGS} />
      </main>,
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});
