# AGENTS.md

## Working here

- `npm run check` runs lint, types, formatting, unused code and unit tests. `npm run test:e2e` tests the built game in a
  browser. While working, `npm run test:changed` runs only the tests that a change affects.
- Commits are atomic: I review them one by one.
- We don't use pull requests: finished work is merged straight into `main`. Don't open one or offer to.
- Saves can be trashed: nobody plays this yet but me. Write no upgrades, warnings or tests for old saves.

## Code

- `src/sim/` has the rules of the game, and is pure: no browser, clock, `Math.random` or imports from outside it. Lint and
  `tsconfig.sim.json` refuse them. Time is counted in steps, and random numbers are drawn from a seed kept in the state.
- `src/session/` runs those rules in fixed steps. `src/draw/` shows them with Pixi. Neither decides what happens.
- Import images, fonts and sounds from `assets/` in code, so that each build has them. Don't write their paths as text.

## Tests

- In `src/sim/`, use strict TDD: a failing test first, then the least code that passes it. Elsewhere, test what is worth it
  while the game is still being found.
- Test what happens, not the numbers it happens at: "the guest reaches the room", not "the guest is at (128, 416) at step 412".
- When a test needs a place or a time, work it out from the game's constants.
- A browser test checks only what needs a browser. Looks get no test: show me a screenshot.

## Working in the cloud

Big pieces of work can go to a cloud VM of their own. Do small jobs, merging and deploying on this computer.

- **Start one** from a pushed branch, as the VM gets it from GitHub. It needs a terminal:
  `tmux new-session -d -s cloud-<job> 'claude --name "vm-<worktree>-<job>" --cloud "$(cat <file with the task>)"; sleep 60'`,
  and read its id with `tmux capture-pane -p -t cloud-<job>`. Don't use the Agent tool's `isolation: "remote"`: that ran locally.
- **The task says all of it:** what to build, what is decided, to follow this file, and to push only its own `claude/<job>`
  branch, early and after each commit. What wasn't pushed is lost when an idle VM is cleared away.
- **Read along** with `mcp__claude-code-remote__list_events`, and talk to it with `SendMessage`.
- **Nobody is told when it is done.** Have it push an empty commit named `Done: ...` last, and wait for that in the background,
  for 75 minutes at most without a push. One can freeze: start another from what it had pushed, and tell the old one to stop.
- **Whoever started it** checks its branch, merges the latest `main` into it, sees the tests at GitHub pass, and merges it.
  A cloud session never pushes to `main` or `deploy`.
- `scripts/cloud-start.sh` gets Node and the packages ready there, and does nothing on this computer.
