# Plan: visual/audio polish (A) then extended story campaign (B)
Chosen by the user on WhatsApp 2026-12-02 21:15:33 ("2 و 3"), relayed by the parent agent. Limits: no deploy without "ننشر", no spend, no new sign-ups, no Firestore rule changes, nothing posted in his name. Story stays non-graphic, with exits.

## A. Polish (first)
A1. Card motion: staggered option reveal, outcome flash by tone (good/bad), count-up on HUD deltas, tension vignette on crisis. Pure CSS/JS, 0 bytes of assets. Respect prefers-reduced-motion.
A2. Adaptive audio: the generative Web Audio score already exists (0 bytes). Add per-act layers (calm, building, crisis, dark) and a short stinger per ending type. Optional: one CC0 ambient loop, only if license is verified from the source page and it stays under 1.5 MB (opus).
A3. Flow clips (dawn, war, investor) with @Founder after credits renew at 02:12 Cairo. 720p webm vp9 plus mp4 fallback. Budget: no net increase of video above 20 MB total.
A4. Weight watch: assets now 87 MB (models 56, video 16). Rule: new assets must be offset or lazy-loaded. Record sizes in the report.
Acceptance: screenshots before/after, no console errors, long-sim unchanged, mobile 320 to 768 still no overflow.

## B. Story campaign (second)
B1. Design doc: 3 chapters, 4 to 5 recurring characters (fictional, or "inspired-by" with sources in SOURCES.md), each with a memory flag set across runs.
B2. Persistence: a client-side legacy record in localStorage (no Firestore, no rules change): choices per character (trusted, betrayed, mentored, left). Max 12 flags, versioned, resettable from the menu.
B3. Events: each chapter 8 to 12 events using the existing E() format, reacting to legacy flags (a character returns, remembers, or does not). Every event has CRISIS_CHOICE_TONES, an exit choice, no method detail.
B4. Tests: forced-choice chain harness (tools/chain-forced.mjs pattern) per chapter, legacy carry-over test across two runs, Arabic text audit, badge coverage check.
B5. Honest limits: needs human playtest and native Arabic review; leaderboard untouched, campaign endings client-side only.
