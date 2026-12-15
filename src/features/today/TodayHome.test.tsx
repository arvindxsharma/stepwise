import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { repo } from '../../data';
import { seedDemo } from '../../data/seed/seed';
import { TodayHome } from './TodayHome';
import { axeViolations } from '../../test/axe';

describe('TodayHome', () => {
  it('greets the client and shows each activity with a status in words (US-5)', async () => {
    await seedDemo(repo);
    const router = createMemoryRouter([{ path: '/', element: <TodayHome /> }]);
    const { container } = render(<RouterProvider router={router} />);
    expect(await screen.findByRole('heading', { level: 1, name: /Maya\./ })).toBeInTheDocument();
    const day = await screen.findByRole('list');
    const links = await within(day).findAllByRole('link');
    const labels = links.map((l) => l.getAttribute('aria-label') ?? '');
    // The bus only runs on weekdays, so the list differs by day; every card must state its status in words.
    expect(labels[0]).toMatch(/^Make toast, at .*\. Done\. Do it again\.$/);
    labels.forEach((l) => expect(l).toMatch(/\. (Done|In progress, step \d of \d|Not started)\. /));
    expect(labels.some((l) => /^Take out the recycling, .*Not started\. Start\.$/.test(l))).toBe(true);
    expect(await axeViolations(container)).toEqual([]);
  });
});
