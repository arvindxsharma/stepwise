# Sprint 1: Foundations and the step player

**Goal:** Maya can open her day and finish an activity one step at a time, fully offline.

| Story | Points | Status |
|---|---|---|
| Data model, repository layer, `schema.sql`, demo seed with original illustrations | 5 | Done |
| US-1 one step at a time | 3 | Done |
| US-2 read aloud (voice note, then device speech) | 3 | Done |
| US-3 back, repeat, resume "Continue from step 3?" | 3 | Done |
| US-5 progress in words plus a segmented bar | 2 | Done |

**Demo:** make toast end to end on a tablet in light, dark and high contrast.

**Retro:**
- Went well: shared tokens made the three themes cheap.
- To improve: the player re-ran its loader after every database write (the client object changed identity). Fixed by keying effects on ids. Added an e2e test so this kind of loop is caught.
