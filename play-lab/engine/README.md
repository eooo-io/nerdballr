# Reactive simulation · v10

Run `node tests/pilot.mjs` from the play-lab directory with Node 22 or newer. This exercises an isolated engine using the existing playbook. The browser and test entry point share dist/engine.js. The simulation panel uses dist/experiment.js. Playbook preserves the v9 illustrations.

`simulate` takes a version 1 input with a seed, play, defense, and all 22 paths from the corresponding authored setup. Keep the existing roster order for stable IDs. Release is in seconds and aimOffset is lateral yards. Frames are sampled at 60 ticks per second. Events use integer ticks. The nearest tick breaks ties forward. Each trace stops on the first terminal event or four seconds.

The pilot covers Trips right Flood and Singleback Inside zone against nickel Cover 3, Man free or Cover 0. Protection uses simple individual engagement timers. Coverage defenders pursue assignments and then react to the thrown ball or carrier. Zone pickup and release are local proximity decisions. The throw leads Y using velocity at release, so a break in the route can leave the pass off target. Reaches and reaction delays are teaching assumptions. Interceptions stop the play immediately. This is not a statistical prediction system.

The seed 7 Cover 3 release experiment is locked down by tests, including a catch, a miss, an interception and a sack. Tests also cover a wide throw, run exchange, repeatability and sampling at 30, 60 and 120 Hz. Disguise starts both safeties deep. Trails render 48 ticks of history. Compare the Play breakdown checksums across layouts for matching runs. These include ball and player coordinates rounded to 0.001 yard and possession at every tick. Window estimates sample recorded defender positions, clamped to the last frame when necessary. Flood defaults to Y. The v11 editor can retarget X, Z, H or RB.

## Variation input

The editor stores a version 1 record containing the parent play, defense, seed, disguise, release in hundredths of a second and a sparse document of per-player changes. The engine receives a newly compiled roster each time. Starting spots and path points are absolute field coordinates in yards. The center remains on the line and the snap originates from the center. Motion is lateral velocity at the snap. The run exchange still uses a fixed mesh point. A changed alignment or QB path can miss the exchange. A drawn RB path begins after exchange.

The model is for experimentation. It enforces side of the line, spacing, coordinate bounds, eligible targets and a single motion player. It does not officiate every formation, penalty or contact rule. Assignments model individual matchups. Defenders can react to the ball after following a drawn path.
