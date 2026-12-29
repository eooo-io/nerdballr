# NerdBallr Play Lab

This directory contains the parallel, buildless tactical frontend on the `play-lab` branch. The existing app remains available in the repository. The Play Lab uses its own scripts, with no backend or build dependencies. Scenario saves are browser-local.

From this directory, run `python3 -m http.server 8080 --directory dist` and open [localhost](http://localhost:8080). Run `node tests/scenarios.cjs` to check the available matchups and analysis rules.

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
