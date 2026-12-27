# Testing Mednoyar

## Build and simulation

```sh
npm ci
npm run release
npm run check:release
npm test
npm run test:balance
```

The release check compares the web archive with the contents of `dist/`, verifies license texts and checks the four local tracks, eight font subsets and game code in the offline file. To verify downloaded assets on macOS, place the files in the same folder as `SHA256SUMS.txt` and run `shasum -a 256 -c SHA256SUMS.txt` before rebuilding. ZIP timestamps may differ across builds.

The Node tests cover world generation, reachability, combat, equipment, saving, resurrection and complete runs. The balance script exercises a range of starting conditions and difficulty settings. Its driver reacts every simulation tick, so the results do not estimate human completion rates.

## Browser checks

Install the matching Playwright Chromium shell and run from the repository root.

```sh
npx playwright install chromium --only-shell
npm run test:smoke -- --standalone
npm run test:layouts -- --standalone
npm run test:controls -- --standalone
npm run test:defeat -- --standalone
npm run test:perf -- --standalone
npm run test:journey -- --proof
```

| Script | Coverage |
| --- | --- |
| `test:smoke` | Start from the offline HTML, attack, evade, save, reload, inspect gear, choose an element and advance |
| `test:layouts` | Fonts, settings, menu and HUD geometry at five desktop sizes |
| `test:controls` | Mouse targeting, both buttons, world seed, zoom, mute, pickup path, equipment and reload |
| `test:defeat` | Fall, reload at the last-chance prompt, revive, lose, retry the same seed and surrender |
| `test:perf` | Frame intervals on both quality settings |
| `test:journey` | Fight through the campaign, choose routes, temper gear, defeat the guardians and check post-game progression |

For the web build, run `npm start` and execute `npm run test:smoke -- --web` or `npm run test:journey -- --web` in another terminal. Stop the server with Control+C.

The browser runs with `--mute-audio`. Offline file tests use a context without network access. The smoke, layout and defeat tests use the standard player entry point. Automated navigation and frame measurements use `?inspect=1` for read-only snapshots. The driver sends actual keyboard and mouse events. The proof route starts from seed 848131773 and favors lightning. Timing, drops and the final build vary between runs.

Local captures go to `output/playwright/`. The test output is excluded from the repository.
