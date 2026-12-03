# Sid

Sid lives in the existing Finds panel at `cabinet.html#sid`. He can be petted by clicking, stroking, or using Enter or Space. The tail is a separate click target within the sprite. A treat can be clicked, activated with the keyboard, or dragged to his mouth. The tenth accepted treat leaves a mess that can be clicked directly or cleared with the cleanup button. The hidden link still appears after three pets.

## Behavior

`sid-behavior.js` owns the state and returns named poses with short reactions. `ready` accepts gestures, `eating` guards the chew sequence, and `mess` waits for cleanup. Petting tracks a streak and a decaying intensity to distinguish steady attention from rapid bursts. Idle behavior chooses from blinks, ear and tail movement, stretching, and rarer poses. After roughly 30 seconds of inactivity Sid falls asleep and a pet stretches him awake.

`sid.js` handles input, the status announcement, animation timing, and storage. Add a behavior by returning its pose from the model and registering a sequence and reduced-motion frame in the controller. Keep completion callbacks for actions that change state, such as feeding. The shared router mounts and unmounts Sid with the Finds content, including during in-place navigation. Unmounting clears listeners and timers.

The browser saves pet and treat totals, the number of treats since cleanup, and whether the hidden link was discovered under `jasmin-online:sid-v1`. A pending mess survives a reload. Temporary moods and animation progress stay in memory. This works without storage, and all reactions are silent.

## Sprites

Edit the 16 × 16 pixel rows and named variants in `_tools/build-sid-sprites.mjs`, then run `node _tools/build-sid-sprites.mjs` from the website root. Commit both generated files, `sid-sprites.png` and `sid-frames.js`. Use the original transparent, ink, gold, and pink palette for Sid. Keep `sid-idle.png` as the original frame and no-JavaScript fallback. The stylesheet scales the atlas by whole pixels with nearest-neighbor rendering.
