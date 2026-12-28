# aleggies.github.io: handoff

This public repo is the live web host for two phone apps. It holds finished app files only: no data, accounts or keys.

| Folder | App | Address |
|---|---|---|
| `shroomstead/` | Shroomstead, a mushroom farm game | https://aleggies.github.io/shroomstead/ |
| `brightside/` | Brightside, a Brightspace companion | https://aleggies.github.io/brightside/ |

**Anything pushed to `main` goes live within minutes and updates installed copies.**

- Each app's source, tests and full handoff are in its own private repo. Build and test there, then copy the finished files here.
- `brightside/backend.js` is also downloaded by installed copies of its Google backend. Do not move or rename it.
- The repo has to stay public. On a free GitHub plan, a private repo cannot serve web pages.
- Both apps share this address with Cultivate, so each may only use its own storage names.
- **Run your own copy:** any web host will serve these folders as they are. Brightside also needs its own Google backend.
