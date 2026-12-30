# NerdBallr Play Lab

This directory contains the parallel, buildless tactical frontend on the `play-lab` branch. The existing app remains available in the repository. The Play Lab uses its own scripts, with no backend or build dependencies. Scenario saves are browser-local.

From this directory, run `python3 -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080). Run `node tests/scenarios.cjs` to check the available matchups and analysis rules.

## v18 · Watch the rush

Choose Simulation, Trips right Flood against nickel Cover 3, seed 7, and release at 1.20 s. Turn on Cognition and select DE right. Jump to Read and switch to DT right at that same instant. The end has recognized the pass while the tackle is still fighting through traffic. Use Read again to see when the tackle reacts, then Plant to study his change of direction. Try 2.24 s for a deflection and 2.70 s for a sack. Use Tactical for the sight cone, velocity and body overlays.

Run all suites on Node 22 or newer with `for f in tests/*; do node "$f" || exit 1; done`. Compare outcomes within one engine version. A saved setup replayed with new movement rules can produce a different outcome. See [model limits](engine/README.md) and the [v18–v30 roadmap](https://github.com/eooo-io/nerdballr/issues/93).

## v13 decision practice

Open QB practice. These are separate, repeatable drills with standard formations, independent of edits in the lab. Change the audible, mark a defender if desired and snap. Freeze read stops at 1.20 s for the QB. Step in 0.05 s increments or go live. Tap an eligible receiver or use keys 1–5. Keys 6–8 scramble left, scramble right or throw away. Try half speed or real time for a deadline. A throwaway assumes a legal discard.

After the play, review the release, rush and result. Alternatives use the same defense and seed. Timing comparisons sample a quarter second on either side when possible. The four-second model can end before a play resolves. Retry preserves the look and New rep changes it. Running back and linebacker drills pause at the decision limit to allow a choice.

Run `node tests/drill.cjs` from this directory.

## v12 synchronized comparison

In Simulation or Edit play, open **Compare A / B**. Choose the original setup, current draft or any two local saves for this play. The original uses the current defensive call, disguise and release, with no roster edits. For an untouched Flood play, B offers a timing example. Editing release times here affects only the comparison. **Pin current as A** keeps a snapshot of the lab draft for this play until unpinned or reloaded. Go back to the lab, change an assignment or defense and reopen Compare.

Both runs use the current seed and the same overhead projection. The common integer clock advances at 60 ticks per simulated second. The shorter trace holds its last frame. **Show first change** seeks to the first recorded difference in positions, ball, possession or terminal state. The analysis table highlights different displayed values. Pressure and window estimates use the same heuristics as Simulation. They draw on projected frames and may differ ahead of a visible movement. From start measures straight-line displacement. Track any player to compare their movement and the ball against dashed ghost paths.

On phones choose Both for a paired view or switch between A only and B only without resetting the clock. On a keyboard use the shared slider, arrow keys and Home/End. Run `node tests/comparison.cjs` to validate symmetric inputs, reverse scrubbing, held frames, immutable saved inputs, outcomes and first divergence.

## v11 editor

Choose Simulation, pick the parent matchup and press **Edit play**. Select a player from the roster or drag their figure. **Draw route** takes a drag for a new path or taps for successive waypoints. Arrow keys move by half a yard, Shift plus arrow by two yards. In drawing mode arrows append waypoints. **Adjust** accepts precise coordinates and changes speed, lateral motion and release timing. Use **Assignment** for a new target, a block, man coverage, a zone drop or a blitz. **Run** starts playback. **Labels** switches all 22 tags and jersey abbreviations together across both modes.

Undo, redo and reset apply to the current draft. Each play, defensive call and disguise combination has its own draft during the session. **Saves** stores a named copy in this browser, with seed and release. Reloading drops unsaved drafts. Open the editor and choose Saves to reload a copy. Playbook remains the original teaching library.

Run `node tests/variation.mjs` for editor round trips, validation, parent isolation and assignment behavior. See [engine notes](engine/README.md) for modeling limits.

## v10 simulation

Use **Snap** for a planned release, or choose **Live snap** and tap **Throw now** to take control. Change playback speed before snapping for a slower read. Keep seed 7 and Cover 3, then compare the four presets. Expand Play breakdown for the actual event times and replay checksum. Open **Playbook** for all authored scenarios. Run `node tests/pilot.mjs` as well as the scenario suite. See [engine notes](engine/README.md).

## Try a Playbook experiment

1. Start with Trips right, Flood, Nickel 4-2-5 and Cover 3.
2. Enable Separation and Passing windows. Scrub to 2.00 seconds and tap Y.
3. Predict what happens if the defender stays closer to Y. Switch only the defense to Cover 2.
4. Compare the nearest defender now with the defender at the projected catch. Rewind and watch the nickelback. Use **How to read** for definitions.

## How v9 works

- `playbook.js` authors the paths, exchange timing and assignments. `scenarios.js` owns the setup and local scenario library.
- `analysis.js` reads positions in yards on the replay clock. `overlays.js` projects the results with the field camera. Each layer starts off and can be changed without moving the clock.
- Heat is a six-yard proximity gradient around every defender. Separation measures the shortest current distance to a defender. Pressure measures distance to a designated rusher while the quarterback has the ball, including a preview before the snap.
- Passing windows estimate clearance at arrival and along the parts of the illustrated arc within three yards of the ground, sampled in 24 steps. The primary target uses the play's flight time. Alternate targets use an approximate 26 yards per second with bounded time. The estimate freezes at release.
- These are illustrative heuristics. The authored catch, handoff and pursuit paths remain fixed. There are no calibrated probabilities or live defender reactions.

## Delivery

Track [cycles v9–v17](https://github.com/eooo-io/nerdballr/issues/83) and record changes, test results and limitations in each issue. Deploy the contents of `dist` to the [private prototype](https://nerdballr-lab.eoooio.chatgpt.site) using the existing Sites project. The GitHub branch and hosting repository are separate. Verify file parity after publishing. Promotion to the default branch is a separate decision.

## v14 field cameras

Select a camera in Simulation or QB practice. Tracking and Helmet follow the selected player in Simulation or your practice position. Helmet looks downfield for offense and upfield for defense. Tactical is the default and handles editing and overlays. All cameras sample the same tick. The Canvas perspective prototype uses projected joints and depth sorting. Occlusion is approximate. See How to practice for drawing time and estimated RGBA buffer size. Run `node tests/cameras.cjs`.

## v15 skill drills

Skill drills use the same simulator and tactical renderer as practice. Choose one of eight topics. Rookie is untimed. The next four levels allow 20, 12, 8 and 5 seconds. Veteran adds disguises, Pro varies timing and Coordinator gives the shortest read. Three consecutive correct answers at your earned level advance that skill. Optional hints and retries are practice only. Guest scores live on this device. Reset them under My progress. The two-minute exercise is a clock-management situation with stated assumptions, separate from the field clock. Run `node tests/skills.cjs`.

## v16 replay coach

After a practice decision use Show cue, Coverage, Pressure or Separation. Each answer seeks to an observed frame. Compare alternative opens a different result for the same target when available, otherwise another branch. Behind QB toggles perspective. The local rule matcher covers a limited set of English questions. It stores no prompt history and does not contact an AI service. Run `node tests/evidence.cjs`.

## v17 paired experiments

Open Experiments, set a baseline and vary one input. Run up to 250 matched pairs in a dedicated worker. Cancel discards partial runs. Export JSON includes the exact plan, seeds, rows and uncertainty estimates. Recreate a result using the same settings, seed, count and engine version. Each run uses four-second clips and simplified player profiles. The results describe this uncalibrated model only. The table’s help explains denominators, Wilson intervals, approximate normal intervals, missing outcomes and conditional paired differences. Run `node tests/batches.cjs` for fixtures and sensitivity or `for f in tests/*; do node "$f" || exit 1; done` for all suites.
