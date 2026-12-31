# Testing Mednoyar

## Build and simulation

```sh
npm ci
npm run release
npm run check:release
npm test
npm run test:balance -- --extended
npm run test:expeditions -- --extended
npm run test:schools -- --extended
npm run test:ascent -- --extended
npm run test:samples
```

The release check compares the web archive with the contents of `dist/`, verifies license texts and checks the six local tracks, eight font subsets and game code in the offline file. To verify downloaded assets on macOS, place the files in the same folder as `SHA256SUMS.txt` and run `shasum -a 256 -c SHA256SUMS.txt` before rebuilding. The packager fixes ZIP entry timestamps and permissions on temporary copies. With the same source tree, installed dependencies and ZIP tool, a clean build should reproduce the downloaded HTML and both ZIP files. Run `npm run package` after `npm run release`, then compare the new checksum file with the original. Different toolchains may produce different compression.

The Node tests cover world generation, reachability, combat, equipment, saving, resurrection and complete runs. The balance script exercises a range of starting conditions and difficulty settings. It separately reports summons, star damage events and supernovas for each element. The default suite simulates 90 journeys to the third bell and 45 attempts at the fourth district. Two river profiles differ only in whether they use rolls after the third gate. The other three bring companions and stamps, with one taking every smith's trial and two entering Fracture V and X. Add `-- --extended` for 75 more journeys. All fifteen class and element combinations attempt the spire without an echo, with an echo, on Fracture V, on Fracture X, and on Fracture X with the Midnight Key. Compare the last two to measure the effect of the Key. The driver reacts every simulation tick, so the results do not estimate human completion rates.

### Mixed campaigns

`npm run test:expeditions` plays 24 complete campaigns. Add `-- --extended` for 240. The driver varies the world, class, element, route, companions, training, stamps, memory, dodging, echo usage and Fracture. A defeat counts as a completed game. A timeout, a missing guardian or a non-finite hero state fails the check. The default sequence is 314159. Replay any one case with `SWEEP_SEED=314159 CASE_NO=12 npm run test:expeditions`. Change the sequence to try a different set of worlds.

### The Midnight Spire

`npm run test:ascent` visits all eight paths across the roof. Add `-- --extended` to run every path as every hero. The driver alternates the four new memories, a run without a gift, each element and several difficulties. One fifth of the runs deliberately ignore U and rely on the sun. The script round-trips the active recording, contact cursor, clocks, twins and both stops through the save reader.

### Schools

`npm run test:schools` plays 20 complete runs. Every starting class can specialize in each of the three masks or take one rank in each. Add `-- --extended` for 60 seeded runs. It imports snapshots during training and after using the techniques. The same driver checks every round of the three masters, their highest ranks and the mixed build on the river. The driver can time its dodges every tick.

## Language checks

`npm test` covers both language defaults, the English phrase catalogs, numeric effects and key bindings in both languages, all 356 possible equipment names, class and equipment panels, route maps, named gifts and all ending variants. The tests also compare generated gear and the serialized run before and after a language change.

For a direct comparison with 2.0, unpack the [original source release](https://github.com/MrDreg0/mednoyar/releases/download/v2.0/Mednoyar-2.0-source.zip) into a separate directory and run `npm run test:locale-replay -- ../source-2.0`. This optional check imports the combat driver from that directory, so use only trusted source. Each of the five heroes plays all three paths at a fixed simulation rate. The check compares state digests at regular intervals and menu choices, end states and all Russian notifications, then scans the corresponding English notifications. It reads no player saves.

Use Playwright to check the normal offline entry point in a clean profile. The test starts with no preference, switches languages by mouse and keyboard, inspects a Stargazer, fights at the belfry and verifies that a changed language survives a reload. It also checks the Russian default for returning players by removing only the language key in its own temporary profile.

```sh
npx playwright install webkit
export CURRENT=webkit
npm run test:languages
AUDIT_LANGUAGE=1 npm run test:smoke -- --standalone
GAME_LANGUAGE=ru npm run test:smoke -- --standalone
npm run test:transfer -- --standalone --fresh --switch-language
```

For the same bilingual check over HTTP, start `npm start` and run `npm run test:languages -- --web` in another terminal. The test works without a diagnostic query string. The WebKit harness blocks audio playback and Web Audio before navigation, including on the empty first visit.

The shared browser runner starts in English unless `GAME_LANGUAGE=ru` is set. Use `AUDIT_LANGUAGE=1` to flag Cyrillic text, missing values and invalid numbers in the English DOM, tooltips, accessible names and canvas text throughout the run. The observer lives only in the test harness. The language test enables it automatically and simulates a failed preference write at the end. In the transfer test, `--fresh --switch-language` imports the generated run into a separate profile using the other language and checks that the destination keeps its own choice.

For more coverage, use these two campaigns. Each starts at hero selection, plays 17 encounters through real inputs and checks the gift in the next run.

```sh
AUDIT_LANGUAGE=1 CASE=spire-en npm run test:journey -- --proof --mage --rescue --court --inscribe --spire --compact
GAME_LANGUAGE=ru CASE=river-ru npm run test:journey -- --proof --relay --answer --river --compact
```

## Touch checks

Run these checks after `npm run release`. Use the engines installed with Playwright. Each test uses a temporary profile, blocks audio before startup and reads only its own run. To use an existing standalone Chromium Headless Shell, set `CHROMIUM_SHELL` to the binary path.

```sh
npx playwright install webkit chromium
CURRENT=webkit npm run test:touch
CURRENT=chromium GAME_LANGUAGE=ru DPR=2 npm run test:touch -- --standalone
CURRENT=webkit GAME_LANGUAGE=ru npm run test:touch -- --spire
CURRENT=chromium npm run test:touch -- --spire
CURRENT=webkit GAME_LANGUAGE=ru npm run test:touch -- --finale --portrait --standalone
CURRENT=chromium npm run test:touch -- --finale
```

The default entry is `dist/index.html`. With `npm start` running, set `URL=http://127.0.0.1:4178/` for the served game. The mobile check starts at Choose Hero and plays two battles with the Stargazer. It covers native taps, moving while attacking, a third contact for dash, cancellation, lost focus, pause and photo mode, loot, talents, the forge, rotation, save and resume, and switching back to a keyboard and mouse.

The separate `--spire` case imports a campaign played by the simulation through the Chronicle. It exercises all nine buttons on screen, weapon switching with other fingers held down, Path Echo and fourteen layouts from a 320×180 inline preview to tablet sizes. The `--finale` case starts from the same import, then plays the Keeper fight with touch controls, recovers both minutes and checks the victory in the Chronicle. Use `--portrait` for the upright version. The test supplies representative safe-area insets because emulated devices can report zero. Captures appear under `output/playwright/touch-*`.

For an inline player, start `npm start` and run `CURRENT=webkit npm run test:touch:frame` or `CURRENT=chromium GAME_LANGUAGE=ru npm run test:touch:frame`. A local parent embeds the regular game page without diagnostic flags. The test checks the hit targets in twelve embedded sizes, including a 320×180 preview, and plays through class selection, casting a star, pause, settings and attack. Chromium also swipes through hero cards while the host page stays in place. This fixture does not reproduce restrictions imposed by any particular site.

Both engines use mobile viewport handling and touch-enabled profiles. Chromium sends simultaneous contacts through the browser input protocol. Playwright WebKit exposes native taps only, so the test combines these with DOM pointer events for holds and drags. Real-device checks are still useful for Safari browser bars, hardware cutouts, OS edge gestures and embedded hosts.

## Browser checks

On macOS the test runner defaults to the bundled Playwright WebKit engine in a disposable profile. It disables game audio before startup and blocks remote requests from offline pages. Set `CURRENT=webkit` to select the same engine on another platform. The remaining browser defaults use Playwright's headless Chromium shell with audio muted. Install only the engine you plan to use and run the commands from the repository root.

```sh
npx playwright install webkit
export CURRENT=webkit
npm run test:midnight
npm run test:spire
npm run test:journey -- --proof --mage --rescue --court --inscribe --spire --compact
npm run test:court -- --standalone
npm run test:journey -- --proof --mage --court --rescue --inscribe --compact
npm run test:answer
npm run test:night
npm run test:gallery
npm run test:smoke -- --standalone
npm run test:layouts -- --standalone --mage
npm run test:controls -- --standalone
npm run test:defeat -- --standalone
npm run test:perf -- --standalone
npm run test:mage -- --standalone
npm run test:workshop
npm run test:resize
npm run test:edges -- --standalone
npm run test:edges -- --standalone --tour --all-sizes
npm run test:edges -- --standalone --tour --all-sizes --spire
npm run test:tide
npm run test:endings
npm run test:quota
npm run test:recovery
npm run test:transfer -- --standalone --fresh
npm run test:journey -- --proof --relay
npm run test:journey -- --proof --relay --rescue --inscribe --answer --river --compact
npm run test:journey -- --proof --mage
npm run test:journey -- --proof --rescue
npm run test:journey -- --proof --relay --inscribe
npm run test:journey -- --proof --mage --rescue --inscribe --river --compact
```

| Script | Coverage |
| --- | --- |
| `test:midnight` | Import checkpoints through the Chronicle with diagnostics disabled. Check the third path, clickable U, HUD, rejected files, seven save round trips, a moon imprint that resolves after a reload, all 20 gifts and 15 class records. |
| `test:spire` | Import a simulated journey at the third bell. Fight through the dial, twins, stars and all three phases of the keeper. Return both minutes, choose the Key and call an echo in the first battle of a new run. |
| `test:court` | Import a cleared belfry through the Chronicle. Check the route map and Court on four viewports, fight each master and activate all three techniques in the next encounter. Export and reimport a guarded duel in progress. |
| `test:answer` | Dodge the opening hammer by timing a real Space press with each of the five classes. Reload one pending seal, use all four weapon replies and cast each elemental skill in a fight. Add `-- --spells` for the three elemental scenes alone. |
| `test:night` | Sample the final image at the belfry, gate, garden, forge, river, flood and dawn. Check the two weather and brightness options, menu bounds at three sizes and settings after reload. Add `-- --compare /path/to/1.6/Mednoyar.html` to compare the opening against 1.6. |
| `test:gallery` | Inspect locked and unlocked rosters, fight and reload with every class, rotate each hero, check retained equipment and examine a late river save |
| `test:smoke` | Start from the offline HTML, attack, evade, save, reload, inspect gear, choose an element and advance |
| `test:layouts` | Fonts, settings, menus, combat HUD and rendered pixels at seven desktop sizes from 1024×640 to 1920×1080, including 1280×800 and 1366×768 |
| `test:controls` | Mouse targeting, both buttons, world seed, zoom, mute, pickup path, equipment and reload |
| `test:defeat` | Fall, reload at the last-chance prompt, revive, lose, retry the same seed and surrender |
| `test:perf` | Frame intervals on both quality settings |
| `test:mage` | Select the Stargazer, summon, resume with the star still active, use the keyboard and target a vortex by mouse |
| `test:workshop` | Obtain the starting gear, preview and apply stamps at three viewport sizes, opt into a trial and resume mid-fight |
| `test:resize` | Check 36 frames immediately after a viewport change on the title screen, in photo mode and in combat |
| `test:edges` | Walk to all four corners at maximum zoom, sample visible pixels at three aspect ratios and return to the bell |
| `test:tide` | Import six late checkpoints in a fresh browser, continue each, export a file, reject a corrupt copy and resume. Check the fork, map and full Chronicle at four sizes. |
| `test:endings` | Play the same flood three ways. Save both boats, miss the second or fall at the pier. Check the epilogue, the original city win and the river records after reload. |
| `test:transfer` | Export a save, reject malformed data, cancel or confirm an import and resume after reload |
| `test:journey` | Fight through the campaign, choose routes, temper gear, defeat the guardians and check post-game progression |

Add `--from /path/to/earlier/Mednoyar.html` to the standalone transfer command to check migration. It uses a temporary copy of the old game and an isolated browser profile. With `--fresh`, a second browser profile imports the exported file and continues that exact run. If the earlier build is 1.1 or newer, this also checks the earlier build’s portable export. The journey option `--relay` also checks the reserve inventory slot and a linked strike.

### Earlier saves

The optional `test:samples` arguments are local source directories. The script imports the combat driver in each directory, so use only trusted source archives. It samples the run whenever a panel changes and at intervals during combat, checks migration with the current loader and attempts a tick. The result includes one generated save per version just before the third gate. Only these synthetic fixtures and temporary profiles are needed. Add `--extended` to test four seeds per starting weapon, including assisted play and Fractures IV and X. This also covers a ten-digit world seed, alternate routes and elemental builds.

```sh
npm run test:samples -- ../source-1.0 ../source-1.1 ../source-1.2 ../source-1.3 ../source-1.4 ../source-1.5 ../source-1.6 ../source-1.7 ../source-1.8 ../source-1.9 .
npm run test:transfer -- --standalone --fresh --from ../1.0/Mednoyar.html --at-gate output/checkpoints/v1.0.json
```

With `--at-gate` the older build first loads and saves its own fixture in the temporary profile. After checking the migration, the test uses the keyboard to choose the river at the old final gate and verifies that the Chronicle recorded one city win. Add `--spire` to try the tower from the same gate. Match the fixture version to the older HTML.

### Campaign and camera coverage

The usual `--proof` route starts from a new character. Use `--river` for the full 17-encounter campaign, all 12 guardian phases, the separate city and river records, and a fresh run using the Pilot’s Wheel. Set `RIVER=111` to choose all three cursed crossings. The default is `000`. For a shorter river check, `--from-gate` imports a simulated run at the third bell and plays the last four encounters in the browser.

Use `--spire` in place of `--river` to ascend. Set `SPIRE=111` for the three cursed doors or `000` for the other set. `MINUTES=0` skips the echo and steps into the sun twice. `MINUTES=1` uses both plates on the first stop. `MINUTES=2` tries both stops. Each checks the corresponding epilogue. Combine `--court --rescue --inscribe` to include duels, companions and the smiths. `test:spire` starts from an imported gate. The longer `test:journey` command above begins at character selection.

A full spire proof run also checks that the sunrise is visible after a resize and the epilogue buttons fit at four resolutions from 1024×576 to 1440×900. To check the camera during a single uninterrupted campaign, add `--corners` to the journey command. The driver walks to all four corners after each victory and leaves the zoom at its maximum for the following fights. Use `FIRST_ROOM=13` for just the last chapter.

```sh
SPIRE=111 MINUTES=0 npm run test:journey -- --proof --spire --compact --corners
MINUTES=2 npm run test:journey -- --proof --mage --rescue --court --inscribe --spire --compact
```

To test one recovered minute on the static build, start `npm start` in another terminal. This route uses a reserve weapon and fights the same master in each district. The driver checks that rank III is recorded and the Midnight Key works in the next run. Set `URL` if your preview uses a different address.

```sh
DPR=1 W=1280 H=720 MINUTES=1 GEAR=sword ELEMENT=ember SCHOOLS=kite,kite,kite SPIRE=010 \
  npm run test:journey -- --web --proof --relay --court --spire --compact
```

The regular `test:edges` plays the opening battle in the browser. With `--tour`, the script imports 17 cleared-room checkpoints from one legal simulation through the Chronicle. Each route uses keyboard input at maximum zoom. It inspects the final frame with the HUD hidden. `--all-sizes` tests every corner at all three aspect ratios, plus a return to the interior, for 221 samples. A separate `--spire` tour covers the four tower rooms and adds 52 samples. `FIRST_ROOM` and `LAST_ROOM` are inclusive and zero-based.

### Recovery and WebKit

`npm run test:quota` simulates a failed browser write to each save slot in turn, then loads a damaged record. It verifies that the old slots survive and the current journey can still be exported, imported and played when storage becomes available. The test changes the storage implementation only for one page in its disposable browser profile.

`npm run test:recovery` simulates two evictions of the current game canvas through the optional WebGL context loss extension. It checks that the game pauses, restores its scene, renders across five viewport changes, resumes and saves. It never resets the system graphics device. Pass `-- --fresh` to run the same check at the first bell without a checkpoint.

For an independent WebKit smoke check, run `npm run test:webkit`. The script uses a temporary Playwright WebKit profile. It disables the game's sound, music and effects before launch, blocks HTTP and HTTPS requests, checks a fresh Stargazer run, exports it, resumes two imported river encounters and restores the original download. This check is independent of the user's Safari profile.

### Static build

For the web build, run `npm start` and execute `npm run test:smoke -- --web` or `npm run test:journey -- --web` in another terminal. Stop the server with Control+C.

Use `--compact` on a full journey to keep just the key screenshots. The optional `--software` flag selects SwiftShader for diagnostics on machines without a usable GPU.

The WebKit tests verify silent playback state. Music clock and mute-toggle checks use Chromium's `--mute-audio` mode. Offline file tests block network access. The language, smoke, layout, transfer, midnight, tide and defeat tests use the standard player entry point. Automated navigation and frame measurements use `?inspect=1` for read-only snapshots. The driver sends actual keyboard and mouse events. The proof route starts from seed 848131773 and favors lightning with the guard or frost with the Stargazer. With `--rescue`, the guard favors fire and tries all three timed rescues, collecting both keys each time and switching companions between fights. Run with `--inscribe` to try different pair effects, challenge the two masters in all nine eligible rooms and check their rewards. Add `--court` to fight a different master at the start of each district. Set `SCHOOLS=kite,kite,kite` for a specialist run. Timing, drops and the final build vary between runs.

Local captures go to `output/playwright/`. The test output is excluded from the repository.
