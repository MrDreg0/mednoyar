# Mednoyar · The Last Bell Ringer

**[Download Mednoyar 2.2 for offline play](https://github.com/MrDreg0/mednoyar/releases/download/v2.2/Mednoyar.html)** · [Release notes](https://github.com/MrDreg0/mednoyar/releases/tag/v2.2) · [Source](https://github.com/MrDreg0/mednoyar/releases/download/v2.2/Mednoyar-2.2-source.zip) · [Static site ZIP](https://github.com/MrDreg0/mednoyar/releases/download/v2.2/Mednoyar-2.2-web.zip)

A city hangs from copper chains above the flood. The Blind Founder is casting its bells into anchors. Restore three voices before his last hammer blow, then decide where the final peal should sound.

![Mednoyar at the Watch Belfry with the English title screen and language switch](docs/screenshots/belfry.png)

**Mednoyar** is an Astra-based, single-player isometric action RPG by **MrDreg0**, created with **Astra Persistent**. Play in English or Russian in a WebGL 2 browser. Use [touch controls](#play-on-a-phone) on a phone or tablet, or play with a keyboard and mouse.

## Play in English or Russian

1. On a phone, open the hosted game in a browser. For offline desktop play, save [Mednoyar.html](https://github.com/MrDreg0/mednoyar/releases/download/v2.2/Mednoyar.html) and open the downloaded file in your browser. It includes the whole game, music, effects and fonts. After download you can play offline.
2. Find **EN / RU** at the top of the title screen, **Choose Hero** and **Settings**. New players start in English. A browser that already has Mednoyar progress or preferences keeps Russian until you choose another language. Change it during a run with **Pause → Settings** or **Esc → Settings**. Your choice is remembered in this browser when local storage is available.
3. Tap **Start Run** or **Continue**. On a keyboard, press **Enter**. Move with **WASD**, hold **J** to attack the nearest enemy and use **K** for a weapon technique. With a mouse, aim at a foe and use the left and right buttons instead.
4. Defeat the Horned Guard and the reinforcements. Tap a drop after the battle or press **F** nearby to compare gear. Use **Ring the bell** or press **G**, choose an element, then pick your next fight. Leftover gear turns into copper when you travel.

[Heroes](#five-ways-to-start) · [Builds](#build-a-run) · [Endings](#three-ways-home) · [Controls](#controls) · [Saves](#saves) · [Build from source](#build-from-source)

## Play on a phone

![The Stargazer faces the Keeper of Midnight with touch controls in landscape](docs/screenshots/touch-keeper.png)

The controls appear automatically on touchscreens. Both [portrait](docs/screenshots/touch-belfry.png) and landscape work. Turn the phone sideways for a wider view of an arena. On a small embedded player, use the host’s full-screen option if available.

- Drag the left stick to move. Hold the large weapon button to keep attacking the nearest enemy, or touch a foe and drag on the battlefield to aim manually.
- Tap the blue chevrons to dash in the direction of movement. The button above the weapon uses its technique. Tap the bell at full resonance for **Great Peal**. The red flask above the stick drinks a potion.
- The Stargazer can place stars with the constellation button. After choosing an element, tap its symbol to cast. Tap a reserve weapon to swap, or the hourglass to call an echo. **Pause → Controls** shows the icons for your current build.
- Tap the nearby prompt to interact. After a fight, tap loot to walk over and compare it. Use the travel button to ring the bell or pick the next route. Open the bag to inspect gear, temper items, apply stamps or switch companions.
- Hold the folded map to see the arena while combat continues. Pause to change **Settings**, save, or hide the interface. Tap the scene to return from photo mode.

## Five ways to start

![The five playable heroes in Choose Hero](docs/screenshots/heroes.png)

The **Guard** and **Stargazer** are available immediately. Returning the voices unlocks the **Lancer**, **Hunter** and **Ascetic** in order. Any hero can use any weapon. Enter a **World seed** such as `848131773` to revisit the same route offers.

| Hero and suggested element | Build to try | Talent to look for |
| --- | --- | --- |
| **Guard** · Fire | Start with two extra potions. Use Whirlwind inside a burning pack. | **Powder Keg** makes burning enemies explode when they die. |
| **Stargazer** · Frost | Place stars with **T**. Cut the pack with threads, freeze it with **Q** and shatter the ice. | **Brittle Ice** sends shards into nearby foes. |
| **Lancer** · Fire | Charge through a line with **K**. Dash back through it for 10 resonance. | **Smoldering Trail** sets enemies alight with each technique. |
| **Hunter** · Storm | Plant a lightning rod with **Q**. Shoot at point-blank range for 20% more damage. | **Dry Thunder** adds damage and another link to each chain. |
| **Ascetic** · Storm | Start at full resonance. Reflect a volley with **E**, then charge into the opening. | **Static Discharge** turns lightning hits into resonance. |

| Weaving a constellation | Inspecting a hero |
| --- | --- |
| ![The Stargazer sets two stars beneath the bell](docs/screenshots/threads.png) | ![The Stargazer with gear earned during the run](docs/screenshots/inspect.png) |

Open **Equipment → Inspect Hero** with **I** and the button beside your class name. Rotate with **A / D** or the arrow keys. Your current weapon, armor, upgrades and earned masks appear on the same model you take into battle.

## Build a run

The belfry and three districts make up 13 encounters. Each district ends with a three-phase guardian. At the gates, compare objectives, floor plans, rewards and curses. Start a riskier fight by selecting **Trial by Fire**. Survive two extra master smiths to earn enamel and a relic or named item.

| A fork in the road | Gear between battles |
| --- | --- |
| ![Route choices with a curse, rewards and a floor plan](docs/screenshots/routes.png) | ![Equipment, traits and the smith’s offer](docs/screenshots/equipment.png) |

- **Choose an Element.** Fire ignites enemies, Frost lets you shatter them and Storm rewards critical hits with chain lightning. Learn from 21 shared talents and three exclusive to the Stargazer. With three active stars, **Q** consumes them to cast an elemental Supernova.
- **Compare Gear.** Pick **Equip** to wear the drop, **Store** to put it in your **Bag**, or **Salvage** for copper. A weapon also offers **Reserve** for quick swaps.
- **Meet the smith.** After combat, open **Equipment** to spend copper on potions, rest, new gear or up to three tempering upgrades per item. Press **N** for **Master Stamps**. Pair a weapon stamp with an armor stamp for one of ten effects. Swapping weapons can change the active pair.
- **Rescue a companion.** Look for a cage in each of the first three districts. Press **F** there or choose **Rescue a companion** on the map. Defeat both trappers, collect two keys and get back in time. The Rook marks targets, the Luna Moth heals and the Salamander lights explosive coals. Rescue the same companion again to raise its rank. Switch between battles with **Y**.
- **Raise the stakes.** Win at your highest unlocked Fracture to open the next of ten tiers. For a gentler start at base difficulty, enable **Settings → Gentle mode for new runs** before you enter the belfry.

### Court of Masks

![The three masters and their rewards in the Court of Masks](docs/screenshots/court.png)

Once you have an element, press **O** on the route map. Pick a master in each city district. Win a 42-second duel to learn a technique for this run. Your health, mana, resonance and potions return to their previous values after the fight. Losing costs the invitation. A perfect dash breaks the master’s guard, readies your technique and cuts three seconds from the cooldown of **Q**.

| Mask | First victory | Second victory | Third victory |
| --- | --- | --- | --- |
| **Boar** | Your technique brands the ground. The brand erupts and burns enemies. | The brand pulls ordinary enemies inward. | A second, wider blast follows. |
| **Owl** | Return to your dash mark within four seconds for a shield. | Returning freezes nearby enemies. | Restore a dash charge once every five seconds. |
| **Kite** | **Q** gives three feathers. Basic attacks spend them to strike with lightning. | Each feather hits two more targets. | Five feathers, each taking 0.45 seconds off the cooldown of **Q**. |

### Two ways to time a strike

| Frost in the Forges of Dawn | Storm in the Hanging Gardens |
| --- | --- |
| ![The Stargazer’s Supernova freezes a group at the Molten Gates](docs/screenshots/supernova.png) | ![The Guard follows a perfect dash with Triple Chime against the Flood Weaver](docs/screenshots/storm.png) |

**Answering Peal.** Dash with **Space** just before a hit lands. Attack with **J** or the left mouse button within 2.8 seconds. The golden seal at your starting point answers with the weapon in your hands. You can swap with **V** before you strike.

**Weapon link.** Press **4** when you find a second weapon, or choose **Reserve** in the bag. After a technique or a third hit, switch to a different weapon type within 2.8 seconds. Make your next basic attack within three seconds. It can trigger both a link and a reply.

| Weapon | Reply from a golden seal | Linked attack |
| --- | --- | --- |
| Sword | A sweep that shields you on contact | Spinning strike and a shield |
| Spear | Stun a line of ordinary enemies | Long thrust with a piercing wave |
| Crossbow | Three piercing bolts | A fan of five piercing bolts |
| Staff | A blast that also restores 16 mana to the Stargazer | Three explosive comets |

## Three ways home

After defeating the Blind Founder, press **G**. Choose **1 · Raise the City** to end the run at dawn, **2 · Descend to the Water** for the Drowned Quarter or **3 · Climb the Spire** for the Midnight Spire. Both expeditions extend the journey to 17 encounters. Your bridge victory stands even if you fall along the way.

<details>
<summary>The Drowned Quarter · How to bring both boats home</summary>

| Crossing | What to do | Named gift |
| --- | --- | --- |
| Beacons | Stand by each beacon to light it. Lit beacons fire at enemies. | **Ferryman’s Candle** leaves healing dew after **Q**. |
| Crossing | Guide the boat from inside its circle of light. | **Tailwind** restores a dash charge and boosts speed after a technique. |
| Deep Water | Fight three waves of guards and dash clear of whirlpools. | **Shoal Hook** pulls up to three foes on every third hit. |
| The Last Pier | Watch the Pilot’s hook, slip between the currents and shelter the boats. | **Pilot’s Wheel** calls two orbiting fires for seven seconds with **E**. |

![A boat in the Pilot’s storm at the last pier](docs/screenshots/pilot.png)

At each change of phase, stand inside the boat’s light when the wave breaks. A dash can save you outside the circle, but the boat will be lost. Rescued crews fire at enemies and answer **E** with a volley. The epilogue reflects how many boats made it.

</details>

<details>
<summary>The Midnight Spire · How to give two minutes back to the city</summary>

Press **U** to call an echo. It retraces your last four seconds of movement and repeats attacks, weapon techniques, elemental casts and Great Peal at reduced strength. Switch weapons halfway through and it remembers both. The echo recharges in 12 seconds.

| Encounter | How to survive | Named gift |
| --- | --- | --- |
| Clock Hands | Leave the red lane before the brass hand strikes. Watch for the counterweight. | **Noon Pendulum** drops an axe after a technique. |
| Twins | Defeat both within nine seconds of each other or face a weaker reflection. | **Starplate** counters with a shield and piercing shards. |
| Starcatcher | Catch three stars. Your echo can catch one while you fight elsewhere. | **Starcatcher’s Boots** rain stars on the first enemy you dash through. |
| The Last Minute | Dodge returning blades and restart the clock twice. | **Midnight Key** grants an echo in every district and strengthens it in the Spire. |

| The two seals | Six o’clock |
| --- | --- |
| ![The moon and sun during the fight with the Keeper of Midnight](docs/screenshots/seals.png) | ![Sunrise on the working clock after the last encounter, with the HUD hidden](docs/screenshots/dawn.png) |

When the clock stops, step on the **blue moon**, press **U** and run to the **golden sun**. The sun alone protects you. Light both seals to restore a minute, stun the Keeper of Midnight and ready **K** and **Q**. Each stop restores **U** and both dashes. Press **H** at the end to watch the clock turn to dawn.

</details>

## The Chronicle

After your first win, take one gift from a discovered named item into your next run. There are 20 to find. Click a selected gift again to clear your choice. Equipping the same item does not double its power.

![The Spire filter, class records and a selected gift in the Chronicle](docs/screenshots/chronicle.png)

Use **Chronicle → Spire** for the tower gifts or **Chronicle → Found** for all discoveries. Open **Chronicle → Class Victories · Highest Fracture** for the best tier each hero has completed in the City, Quarter and Spire. These records begin with version 2.0.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Move relative to the screen | WASD or arrow keys |
| Aim, attack and use a technique | Mouse, hold left button, right button |
| Auto-targeted attacks and technique | Hold J, press K |
| Place a star as the Stargazer | T or L |
| Reserve a weapon drop, swap weapons | 4, V |
| Dash with brief invulnerability | Space or Shift, two charges |
| Elemental skill | Q |
| Great Peal at full resonance | E |
| Drink a potion | R |
| Interact with nearby gear, shrines, bells or gates | F |
| Walk to a drop or gate after battle | Click it or its label |
| Open routes after battle | G |
| Court of Masks on a city route map | O |
| Call an echo in the Spire or with the Midnight Key | U |
| Switch companions between battles | Y |
| Visit the stamp workshop between battles | N |
| Equipment and smith | I or B |
| Local map while combat continues | Hold Tab |
| Choose an option | Click or press its number |
| Controls, pause, sound, hide the interface | C, Esc, M, H |
| Camera zoom | Mouse wheel or Settings |

If your health reaches zero, **Revive** restores 68% health and fills your resonance once per run. Choose **End Run** to accept defeat. **Same World** on the defeat screen lets you try the seed again.

For a bright room, enable **Settings → Brighter shadows**. Switch off **Weather and lightning** to clear the sky. To keep rain while removing distant flashes, switch off **Camera shake**. You can also hide **Damage numbers** or change **Zoom**.

## Saves

Choose **Pause → Save and Quit** or **Esc → Save and Quit** to return to the title. Use **Continue** in the same browser at the same address. Version 2.2 uses the same save format as 2.0 and 2.1. Changing language leaves your world seed, gear, discoveries and combat state intact.

Moving a downloaded HTML file can change where the browser looks for a save. A hosted game and an offline file also use separate storage. To move a run, use **Chronicle → Export Save** or **Esc → Export Save**, then **Chronicle → Import Save** at the destination. Review the preview before you confirm. Discoveries merge. A file containing an active run replaces the destination run, so export a backup first. A Chronicle alone preserves your current run.

The language preference stays in your browser and travels separately from the save. If local storage is unavailable, export before closing the tab. Browsers may restrict saves in private windows.

## Build from source

Use Node.js and npm. The release was built with Node.js 26 and npm 11 on Apple silicon. Packaging uses `zip` and `unzip`. Run from the repository root or unpack the [source archive](https://github.com/MrDreg0/mednoyar/releases/download/v2.2/Mednoyar-2.2-source.zip).

```sh
npm ci
npm run release
npm run check:release
npm test
npm start
```

Open [127.0.0.1:4178](http://127.0.0.1:4178/). Press Control+C to stop. Use `npm run dev` to rebuild on refresh.

| Output | Contents |
| --- | --- |
| `release/Mednoyar.html` | Standalone offline game |
| `dist/` | Static site with relative asset URLs |
| `release/Mednoyar-2.2-web.zip` | Eight files, including `index.html` at the archive root |
| `npm run package` | Source archive, quick start, license and checksums after the release build |

[Quick start](docs/QUICKSTART.txt) · [Visual direction](docs/STYLE.md) · [Testing and language checks](docs/TESTING.md)

<details>
<summary>Earlier releases and their original downloads</summary>

Version 2.1 introduced English. Builds before 2.1 and their archived screenshots are in Russian. The release notes describe the controls in English.

| Release | What to try |
| --- | --- |
| [2.1 · Two Languages, One City](https://github.com/MrDreg0/mednoyar/releases/tag/v2.1) | Switch languages during a run. |
| [2.0 · The Midnight Spire](https://github.com/MrDreg0/mednoyar/releases/tag/v2.0) | Rewind your own attacks and restart the city clock. |
| [1.9 · The Court of Masks](https://github.com/MrDreg0/mednoyar/releases/tag/v1.9) | Duel the three masters for their techniques. |
| [1.8 · The Answering Bell](https://github.com/MrDreg0/mednoyar/releases/tag/v1.8) | Turn a last-moment dash into a weapon strike. |
| [1.7 · Night Watch](https://github.com/MrDreg0/mednoyar/releases/tag/v1.7) | See the lower city in rain, lightning and the first light of dawn. |
| [1.6 · Five Oaths](https://github.com/MrDreg0/mednoyar/releases/tag/v1.6) | Inspect the five heroes in their current equipment. |
| [1.5 · The Drowned Quarter](https://github.com/MrDreg0/mednoyar/releases/tag/v1.5) | Descend to the flooded district and bring the boats home. |
| [1.4 · Trial by Fire](https://github.com/MrDreg0/mednoyar/releases/tag/v1.4) | Combine master stamps and fight the smiths. |
| [1.3 · Set Them Free](https://github.com/MrDreg0/mednoyar/releases/tag/v1.3) | Win timed rescues and recruit companions. |
| [1.2 · The Star Vault](https://github.com/MrDreg0/mednoyar/releases/tag/v1.2) | Weave constellations as the Stargazer. |
| [1.1 · Changing of the Guard](https://github.com/MrDreg0/mednoyar/releases/tag/v1.1) | Link two weapons, export a save and explore the edges of each map. |
| [1.0 · The Last Bell Ringer](https://github.com/MrDreg0/mednoyar/releases/tag/v1.0) | Play the original three-district campaign. |

</details>

## Credits and licenses

Mednoyar is a project by **MrDreg0** developed with **Astra Persistent**. Its architecture, characters and effects are rendered and animated in real time. All screenshots here come from the running 2.1 game. The six original instrumental themes were made with Sound. Combat sounds and bell resonances use Web Audio.

Original project content is available under the [MIT License](LICENSE). Three.js retains its MIT license. Cormorant Garamond and Alegreya Sans retain the SIL Open Font License. The [full third-party notices](THIRD_PARTY_NOTICES.txt) are included in the standalone file and static site. Development tools include [esbuild](https://github.com/evanw/esbuild) and [Playwright](https://github.com/microsoft/playwright).
