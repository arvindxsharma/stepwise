/** Single source for the user stories shown on the About page (the README carries the same list). */
export interface Story {
  id: string;
  persona: 'Maya' | 'Sam';
  as: string;
  want: string;
  soThat: string;
  criteria: Array<{ given: string; when: string; then: string }>;
  where: string;
}

export const STORIES: Story[] = [
  {
    id: 'US-1', persona: 'Maya', as: 'a person with memory challenges', want: 'to see one step at a time', soThat: 'I am never overwhelmed by a long list',
    criteria: [{ given: 'I start an activity', when: 'the player opens', then: 'I see one photo, one short title and one or two sentences, and nothing else to read' }],
    where: 'Today, step player',
  },
  {
    id: 'US-2', persona: 'Maya', as: 'someone who finds reading tiring', want: 'each step read aloud', soThat: 'I can listen instead of read',
    criteria: [
      { given: 'auto-play is on', when: 'a step appears', then: "my support worker's recording plays, or the words are spoken by the device" },
      { given: 'any step', when: 'I press "Hear it again"', then: 'the step is read again and a "repeated" event is saved' },
    ],
    where: 'Step player',
  },
  {
    id: 'US-3', persona: 'Maya', as: 'someone who sometimes loses my place', want: 'to go back or repeat a step without starting over', soThat: 'a mistake never costs me the whole activity',
    criteria: [
      { given: 'I am on step 3', when: 'I press Back', then: 'step 2 shows and my progress is kept' },
      { given: 'I left during step 3', when: 'I open the activity again', then: 'I am asked "Continue from step 3?"' },
    ],
    where: 'Step player, resume screen',
  },
  {
    id: 'US-4', persona: 'Maya', as: 'someone who forgets the time', want: 'a reminder when an activity is due', soThat: 'I do it at the right time without being nagged',
    criteria: [
      { given: 'an activity is scheduled at 9:15 with a 10 minute lead', when: 'it is 9:05', then: 'a banner says it is almost time, with Start now and Remind me in 10 minutes' },
      { given: 'notifications are allowed', when: 'the reminder opens', then: 'one browser notification is shown, once per day' },
    ],
    where: 'Today',
  },
  {
    id: 'US-5', persona: 'Maya', as: 'someone who likes to know how far I am', want: 'to see my progress', soThat: 'I feel calm and in control',
    criteria: [{ given: 'I am on step 2 of 5', when: 'I look at the top of the screen', then: 'I see "Step 2 of 5", a segmented bar and "1 completed, 4 remaining"' }],
    where: 'Step player',
  },
  {
    id: 'US-6', persona: 'Sam', as: 'a support worker with six clients', want: 'to build an activity from photos and voice notes in under 5 minutes', soThat: 'each guide fits the person and their home',
    criteria: [
      { given: 'I am in the editor', when: 'I add a step', then: 'I can take or upload a photo, type a short instruction and record, play and re-record a voice note' },
      { given: 'an instruction is longer than 15 words', when: 'I type it', then: 'I am warned and offered a split into shorter steps' },
    ],
    where: 'Studio, activity editor',
  },
  {
    id: 'US-7', persona: 'Sam', as: 'a support worker', want: 'to reorder steps by drag-and-drop and by keyboard', soThat: 'I can fix the order fast, with any input',
    criteria: [
      { given: 'a list of steps', when: 'I drag a step, or use Move up / Move down, or Space and the arrow keys on the handle', then: 'the order is saved and a screen reader hears "Moved to position 2 of 5"' },
    ],
    where: 'Studio, activity editor',
  },
  {
    id: 'US-8', persona: 'Sam', as: 'a support worker', want: 'to schedule activities with repeat rules', soThat: 'reminders match each client’s week',
    criteria: [{ given: 'an activity', when: 'I choose a time, a start date and Daily, Weekdays or custom days', then: 'it appears on the right days in the weekly calendar and in Today' }],
    where: 'Studio, schedule',
  },
  {
    id: 'US-9', persona: 'Sam', as: 'a support worker', want: 'completion history and the step where a client stopped or repeated most', soThat: 'I can improve the hardest step',
    criteria: [{ given: 'two weeks of sessions', when: 'I open Insights', then: 'I see completion rate, time per step, the most repeated step, where people stopped and help presses, each chart with a written summary' }],
    where: 'Studio, insights',
  },
  {
    id: 'US-10', persona: 'Maya', as: 'someone whose internet is unreliable', want: 'the app to work with no internet', soThat: 'my routine never depends on Wi-Fi',
    criteria: [{ given: 'the app was opened once', when: 'the device is offline', then: 'Today, the player, Studio, photos and voice notes all still work' }],
    where: 'Everywhere (PWA, IndexedDB)',
  },
];
