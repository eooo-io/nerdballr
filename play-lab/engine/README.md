# Reactive pilot · v10 work in progress

Run `node tests/pilot.mjs` from the play-lab directory with Node 22 or newer. This exercises an isolated engine using the existing playbook. The published frontend still plays v9.

`simulate` takes a version 1 input with a seed, play, defense, and all 22 paths from the corresponding authored setup. Keep the existing roster order for stable IDs. Release is in seconds and aimOffset is lateral yards. Frames are sampled at 60 ticks per second. Events use integer ticks. The nearest tick breaks ties forward. Each trace stops on the first terminal event or four seconds.

The pilot covers Trips right Flood and Singleback Inside zone against nickel Cover 3, Man free or Cover 0. Protection uses simple individual engagement timers. Coverage defenders pursue assignments and then react to the thrown ball or carrier. Zone pickup and release are local proximity decisions. The throw leads Y using velocity at release, so a break in the route can leave the pass off target. Reaches and reaction delays are teaching assumptions. Interceptions stop the play immediately. This is not a statistical prediction system.

The seed 7 Cover 3 release experiment is locked down by tests, including a catch, a miss, an interception and a sack. Tests also cover a wide throw, run exchange, repeatability and sampling at 30, 60 and 120 Hz. Actual device comparison, disguises, trails, UI integration and coaching feedback remain open under #85.
