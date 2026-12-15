import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PlainLanguageHint } from './PlainLanguageHint';

describe('PlainLanguageHint (US-6)', () => {
  it('praises short instructions', () => {
    render(<PlainLanguageHint id="h" text="Push the lever down." onSplit={() => {}} />);
    expect(screen.getByText(/4 words. Short and clear./)).toBeInTheDocument();
  });

  it('warns about long instructions and offers a one-click split', async () => {
    const onSplit = vi.fn();
    render(<PlainLanguageHint id="h" text="Take the jacket off the hook by the front door. Put both arms in and zip it all the way up." onSplit={onSplit} />);
    expect(screen.getByText(/Try 15 or fewer/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Split into 2 steps' }));
    expect(onSplit).toHaveBeenCalledWith(['Take the jacket off the hook by the front door.', 'Put both arms in and zip it all the way up.']);
  });
});
