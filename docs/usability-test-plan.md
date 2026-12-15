# Usability test plan

**Goal:** check that a support worker can build and schedule a guide quickly, and that a person with memory challenges can follow it alone, calmly, and without getting lost.

**Participants:** 5 support workers and 5 activity users (people living with acquired brain injury, intellectual disability, or early dementia), recruited with consent through a partner service. Each user may bring a trusted person. Sessions take place in the user's own kitchen when possible.

**Setup:** a 10–11 inch tablet on a stand, StepWise installed as an app, demo data reset. Wi-Fi is switched **off** for task U5. Sessions are recorded only with consent. One facilitator and one note-taker attend.

**Ethics:** plain-language consent with pictures. Participants may stop at any time, and stopping is never framed as failing. Think-aloud is encouraged but not required.

## Support worker tasks (Sam)

| # | Task script ("Please…") | Success means | Metrics |
|---|---|---|---|
| W1 | "Make a new activity for Maya called *Make a cup of tea*, with 4 steps and a photo for each." | 4 steps, each with a photo, a title and alt text | Time (target **under 5 minutes**, US-6), errors, SEQ (1–7) |
| W2 | "Record your voice for step 2, listen to it, then record it again." | A voice note is saved and plays | Completed without help (yes/no) |
| W3 | "Steps 3 and 4 are in the wrong order. Fix it. Then do it again without the mouse." | The order is correct both times | Time, whether the keyboard method is discovered unaided (US-7) |
| W4 | "Schedule the tea every weekday at 3 pm with a reminder 10 minutes before." | The rule is correct and shows in the weekly view | Time, errors (US-8) |
| W5 | "Which step does Maya find hardest in *Get ready for the bus*? What would you change?" | Names step 5 "Take your keys" and/or step 2 | Correct answer, time to answer (US-9) |

## Activity user tasks (Maya)

| # | Task script | Success means | Metrics |
|---|---|---|---|
| U1 | "Show me what you have to do today." | Points to or reads the next activity | Unaided (yes/no), time |
| U2 | "Make toast with the tablet helping you." | Reaches "You did it!" | Steps completed, help presses, facilitator prompts (US-1, US-2) |
| U3 | (At step 3) "Can you hear that step again?" then "Go back one step." | Uses Hear it again and Back | Unaided (yes/no) (US-2, US-3) |
| U4 | (The facilitator closes the app at step 3, then reopens it.) "Carry on with the toast." | Chooses "Yes, continue from step 3" | Unaided (yes/no) (US-3) |
| U5 | (A reminder appears, Wi-Fi is off.) "What is the tablet telling you?" | Understands what is due and starts or snoozes it | Comprehension (yes/no) (US-4, US-10) |

## Success metrics

- **Effectiveness:** task completion of at least 80% for each task. Any task under 60% is a release blocker.
- **Efficiency:** median time for W1 under 5 minutes. Facilitator prompts per user task at most 1.
- **Satisfaction:** SUS of at least 75 for workers. For users, a 3-face picture scale (happy / OK / unhappy) after each task, with at least 4 of 5 participants choosing happy or OK.
- **Calm:** the note-taker records signs of stress (hesitation of more than 10 seconds, repeated tapping, asking "did I break it?"). Target: no task produces stress in more than 1 of 5 users.
- **Accessibility:** at least one participant uses a switch or keyboard, and at least one uses XXL text or high contrast. Every task can be completed in those setups.

## Analysis

Issues are logged with severity (blocking / major / minor) and mapped to the user story they affect. Fixes go into the next sprint backlog, and tasks U2 and W1 are re-tested after changes.
