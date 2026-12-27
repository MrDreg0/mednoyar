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

The Node tests cover world generation, reachability, combat, equipment, saving, resurrection and complete runs. The balance script exercises a range of starting conditions and difficulty settings. It separately reports summons, star damage events and supernovas for each element. Its driver reacts every simulation tick, so the results do not estimate human completion rates.

## Browser checks

Install the matching Playwright Chromium shell and run from the repository root.

```sh
npx playwright install chromium --only-shell
npm run test:smoke -- --standalone
npm run test:layouts -- --standalone --mage
npm run test:controls -- --standalone
npm run test:defeat -- --standalone
npm run test:perf -- --standalone
npm run test:mage -- --standalone
npm run test:workshop
npm run test:edges -- --standalone
npm run test:transfer -- --standalone --fresh
npm run test:journey -- --proof --relay
npm run test:journey -- --proof --mage
npm run test:journey -- --proof --rescue
npm run test:journey -- --proof --relay --inscribe
```

| Script | Coverage |
| --- | --- |
| `test:smoke` | Start from the offline HTML, attack, evade, save, reload, inspect gear, choose an element and advance |
| `test:layouts` | Fonts, settings, menu and HUD geometry at five desktop sizes |
| `test:controls` | Mouse targeting, both buttons, world seed, zoom, mute, pickup path, equipment and reload |
| `test:defeat` | Fall, reload at the last-chance prompt, revive, lose, retry the same seed and surrender |
| `test:perf` | Frame intervals on both quality settings |
| `test:mage` | Select the Stargazer, summon, resume with the star still active, use the keyboard and target a vortex by mouse |
| `test:workshop` | Obtain the starting gear, preview and apply stamps at three viewport sizes, opt into a trial and resume mid-fight |
| `test:edges` | Walk to all four corners at maximum zoom, sample visible pixels at three aspect ratios and return to the bell |
| `test:transfer` | Export a save, reject malformed data, cancel or confirm an import and resume after reload |
| `test:journey` | Fight through the campaign, choose routes, temper gear, defeat the guardians and check post-game progression |

Add `--from /path/to/earlier/Mednoyar.html` to the standalone transfer command to check migration. It uses a temporary copy of the old game and an isolated browser profile. With `--fresh`, a second browser profile imports the exported file and continues that exact run. If the earlier build is 1.1 or newer, this also checks the earlier build’s portable export. To run with a locally installed Chrome in its own temporary profile on macOS or Linux, use `CURRENT=chrome npm run test:transfer -- --standalone --fresh --from /path/to/earlier/Mednoyar.html`. The journey option `--relay` also checks the reserve inventory slot and a linked strike.

For the web build, run `npm start` and execute `npm run test:smoke -- --web` or `npm run test:journey -- --web` in another terminal. Stop the server with Control+C.

Use `--compact` on a full journey to keep just the key screenshots. The optional `--software` flag selects SwiftShader for diagnostics on machines without a usable GPU.

The browser runs with `--mute-audio`. Offline file tests use a context without network access. The smoke, layout and defeat tests use the standard player entry point. Automated navigation and frame measurements use `?inspect=1` for read-only snapshots. The driver sends actual keyboard and mouse events. The proof route starts from seed 848131773 and favors lightning with the guard or frost with the Stargazer. With `--rescue`, the guard favors fire and tries all three timed rescues, collecting both keys each time and switching companions between fights. Run with `--inscribe` to try different pair effects, challenge the two masters in all nine eligible rooms and check their rewards. Timing, drops and the final build vary between runs.

Local captures go to `output/playwright/`. The test output is excluded from the repository.
