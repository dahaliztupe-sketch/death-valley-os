# Campaign design: «الوادي يتذكر» (The Valley Remembers)
Status: design only (B1). Chosen by the user 2026-12-02 (option 2). Fictional characters only. Non-graphic. Every card has an exit (a safe, humane choice).

## Core idea
Four recurring people cross the founder's life across runs. What you did to them in one run is remembered in the next run, as a small "legacy" record stored on the device. Nothing changes the leaderboard or Firestore.

## Cast (portraits reuse assets already in assets/portraits)
1. سلمى (salma): the first employee. Axis: loyalty. Returns as a rival founder, a mentor, or a stranger.
2. طارق (tariq): the investor. Axis: control. Returns offering a cleaner or a harsher deal.
3. رانيا (rania): the journalist. Axis: truth. Returns with a story that matches how you treated people.
4. أمين (amin): the old friend and co-founder candidate. Axis: friendship vs money. Returns as a partner, a lawsuit, or a quiet apology.

## Legacy record (B2)
localStorage key dvos_legacy_v1, JSON, max 12 flags, versioned, with a reset button in the menu.
Per character one state: trusted, used, betrayed, saved, unmet. Plus one global: runs_completed (cap 99) and last_ending_type.
No names of the user, no free text, nothing sent anywhere. Not part of cloud sync unless the user later approves (that needs rules review).

## Chapters (B3, each 8 to 12 events, existing E() format)
1. المرآب (months 1 to 12): meet each person; one decision each sets their first state.
2. الوادي (13 to 24): they return changed by the first state; first cross-run callbacks appear ("لم ننسَ ما فعلته في المرة الماضية").
3. الصحراء (25 to 42): converging crisis where two characters' states collide (for example Tariq's deal needs Salma's silence).
4. الإرث (43 to 60): epilogue cards per character, a closing card that names what the valley remembers.
Pacing: at most 1 campaign event per 3 months, so the sim economy and the dark chains are not crowded out. Campaign events use chain:true priority only for due follow-ups.

## Safety and tone rules
No method detail, no graphic content, no real people. Tragic outcomes for these characters are off-screen and mild (leaving, losing a job, a lawsuit, a broken friendship). Each event offers an exit choice and foreshadowing before any hard consequence.

## Tests (B4)
Forced-choice chain harness per character path. Two-run carry-over test (run 1 sets state, run 2 must show the callback). Arabic text audit. Badge coverage check. Long-sim must keep survival within 2 points. Honest limits: human playtest and native Arabic review needed.
