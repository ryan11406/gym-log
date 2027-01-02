# Gym log

A Home Screen web app, hosted on GitHub Pages. It remembers last time's weights, suggests what to try next, saves a whole workout from one sheet, and charts each lift. It also has an animated form guide with bench angles, a rest timer that follows the workout, editable history, weekly sets per muscle, and backup and restore.

- `exercises.js`: the exercise list. `form3d.js`: the 3D form guide, with its files in `3d/`. `form.js`: the form tips, plus the drawing used for forearm curls and whenever the 3D files can't load. `data.js`: saved data, suggestions, backup. `workout.js`: the Workout screen and every sheet. `stats.js`: Trends and History. `timer.js`: the rest timer. `app.js`: startup, loads last.
- Most lifts work between 5 and 8 reps. Lifts with their own range, like lateral raises at 10 to 15, are in `RANGE` in `data.js`.
- Big jumps between weights (15 lb or more, over 10%) mean building to 12 reps first. At a machine's heaviest setting, reps build to 20. Both are set under ⋯.
- `STACK` in `data.js` holds the real plates on the gym's machines, so − and + go plate to plate. A step picked under ⋯ overrides it.
- Rest days are worked out from the saved workouts, never stored: 3 on, 1 off, 2 on, 1 off. An unscheduled day off uses up the next rest day (2 at most), and a week off starts the schedule fresh. On the calendar, scheduled past rest is green and other empty days are dashed. See `step`, `daysOff` and `ahead` in `data.js`.
- Tap a set to give it its own weight. The heaviest set is what trends and next time's suggestion use.
- Tap the lift's name in the timer to put it on another set or lift, or to stop a rest without counting the set. With no rest running, picking the next set starts the rest after the set before it. For the first 10 seconds of a rest you started with the button, Skip says Undo. See `openSets` in `timer.js`.
- The headphones button runs an iPhone Shortcut named "Gym rest" (Wait for the Shortcut Input, then Speak Text), because web apps are paused in the background.
- After changing any file, raise the number in `sw.js`, or phones keep the old copy. If anything in `3d/` changes, also raise the number in `gym-log-3d-1`, in both `sw.js` and `form3d.js`, and keep `3d/files.json` in step.
- The 3D bodies come from [talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises) (MIT, see `3d/LICENSE.txt`). `3d/player.js` is its web player bundled with three.js r188 by esbuild.
- Weights are saved only in the browser on your phone. No personal data belongs in this repo.
