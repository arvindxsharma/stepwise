import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Step } from '../../data/types';
import { SortableStepList } from './SortableStepList';
import { axeViolations } from '../../test/axe';

const steps: Step[] = ['Bread', 'Toaster', 'Lever'].map((title, position) => ({
  id: `s${position}`, activityId: 'a', position, title, instruction: '', imageId: null, altText: title, audioId: null, timerSeconds: null, safetyNote: null,
}));

describe('SortableStepList (US-7)', () => {
  it('moves steps with the up and down buttons', async () => {
    const onReorder = vi.fn();
    render(<SortableStepList steps={steps} selectedId={null} onSelect={() => {}} onReorder={onReorder} renderEditor={() => null} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Move step 1 down' }));
    expect(onReorder).toHaveBeenLastCalledWith(['s1', 's0', 's2'], 's0', 1);
    await user.click(screen.getByRole('button', { name: 'Move step 3 up' }));
    expect(onReorder).toHaveBeenLastCalledWith(['s0', 's2', 's1'], 's2', 1);
    expect(screen.getByRole('button', { name: 'Move step 1 up' })).toBeDisabled();
  });

  it('gives every drag handle a name and keyboard instructions', async () => {
    const { container } = render(<SortableStepList steps={steps} selectedId={null} onSelect={() => {}} onReorder={() => {}} renderEditor={() => null} />);
    const handle = screen.getByRole('button', { name: 'Drag to reorder step 2, Toaster' });
    expect(handle).toHaveAttribute('aria-describedby');
    expect(await axeViolations(container)).toEqual([]);
  });
});
