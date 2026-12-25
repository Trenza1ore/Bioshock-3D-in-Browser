# BioShock 3D Mobile in the browser

This player runs the supplied Studio Tridev / Indiagames BREW game. The game, its data and its branding belong to their respective rights holders. The game runs locally in the browser. Saves stay in browser storage.

Press **OK** and select **New Game** for the original opening. The in-game menu handles saves. Choose **Pause → Save**, then **Load** from the game menu. A save stays in the current browser profile and origin. It is separate from an offline copy. File URL storage differs between browsers.

Open **Controls → Auto lock-on** to enable the original targeting assistance. The pause menu’s **Options → Auto-lock** setting stays in sync. It starts off, and your browser remembers your choice for both touch and desktop play.

## Touch controls

The bottom-left joystick walks forward and backward and strafes sideways. The stick has a small dead zone and supports partial speed and diagonal movement. Drag the game view or open space near the controls to look around. At 100% sensitivity, a swipe across the width of the picture turns 180°. Pitch is limited to 55° up or down. Tap the display to attack, or hold **Attack** and drag the same thumb to aim while firing. You can slide beyond the button and keep moving with the other thumb. Lift your firing thumb to stop.

In menus the stick navigates and a tap on the game confirms.

## Desktop controls

Click the display during gameplay to capture the mouse. Move to look and hold left click to attack. Esc releases the pointer without pausing. Press P to pause or go back. Use the mouse wheel to move up and down the pause menu. Click again to recapture it after a menu. If capture is unavailable, drag to look.

On wide desktop screens, the side panels show your current bindings. Toggle **Controls → Show desktop control hints** to hide or restore both panels. The browser remembers your choice.

Tap Weapon or Plasmid to cycle once on any device. Holding a selector no longer opens the handset wheel.

Open **Controls** to change keys or assign left and right clicks. Selecting a key already in use swaps the two bindings. Changes are saved in this browser. **Reset keys and mouse** restores these defaults without changing sensitivity.

| Action | Default |
| --- | --- |
| Move and strafe | W A S D |
| Look around | Mouse or arrow keys |
| Attack | J or left click |
| Use / pick up | Space or right click |
| Plasmid / weapon | Q / E |
| Change ammo | X |
| Reload / refill EVE (LSK) | R |
| Heal / skip scene (RSK) | V |
| Crouch / OK | C or Enter |
| Back / pause | P |
| Dev menu | L |
| Part 2 objective | G |
| Fullscreen | F |

Use the arrow keys or WASD to navigate menus. Number keys also work for original handset prompts unless reassigned.

## Play Part 2

Choose **Part 2** on the title screen. Watch or skip the recap to enter Fort Frolic. The original Nokia engine runs the maps. The browser supplies the missing chapter logic, using 43 objectives over 13 visits to the ten areas. This is a separate start with equipment available before Fort Frolic and seven first aid kits. There is no automatic handoff from the Part 1 save.

* Follow the gold arrow. The browser projects it in 3D using the game camera and the height of the next waypoint. A tip pointing back toward you means the route is behind you. Tap the objective or press **G** to read the current task. When it turns green, tap **Use** or press **Space**. Travel prompts also need Use.
* The diaries in Hephaestus and Olympus Heights contain the codes to the two locked doors. Press **Use** at the door, then enter all four digits on the keypad or keyboard. **Read diary** shows the original clue again.
* Press **Crouch** or **C** to enter the duct in Central Control. Stand up on the far side. Ryan’s confrontation is presented as a readable transcript. The recap and Tenenbaum’s safehouse combine the supplied image sheets with captions from the cutscene files.
* Select **Part 2** on the title screen again to continue from the last entrance. The bookmark stores the area, the direction of travel, health, EVE, kits, hypos, equipped tonics and ammunition in `rapture.part2.entrance.v1`. A restart repopulates actors and items in that area. An uninterrupted A → B → A trip restores the original A room state in memory. **Start over** replaces the bookmark once Fort Frolic loads. Browser storage policies also apply to the standalone file.
* A **Dev** jump is temporary. It leaves the stored checkpoint alone. To return to the title from a linked run, use **Controls → Return to title**. The handset pause menu still knows the map as Smuggler’s Hideout. Use the entrance bookmark to resume Part 2.

| Area | Restored route | Limits |
| --- | --- | --- |
| Fort Frolic | Atrium, theatre, Poseidon Plaza, photographs and return to the masterpiece | The photo interactions check locations. The prototype lacks a full sequence for Cohen and his subjects. |
| Hephaestus | Heat Loss Monitoring, diary, workshop keypad, EMP, core, return to the mag-locks | Use advances the EMP and lever tasks. Some unimplemented story gates start unlocked. |
| Central Control | Duct, Ryan, the override, safehouse | The speech comes from the radio table. The handset does not stage the x86 cutscene. |
| Olympus Heights | Suchong, Lot 192, Paparazzi diary, penthouse keypad, return to the first area | The remedy restores health. The Code Yellow effects are incomplete. |
| Point Prometheus | Suit Control System (corpse), pheromone (Little Wonders), suit, voice and exit | The items are mission steps. The character does not transform into a playable Big Daddy. |
| Proving Grounds | Atrium to lift | The supplied level has doors. No functioning escort or combat waves were present. |
| Fontaine | Arena, injector steps and ending selector | Drain Fontaine with the syringe to start the reconstructed fight. A 450 HP security bot attacks in bursts. Stun it with Electro Bolt and press Use nearby to hack it into an ally. After defeating Fontaine, use the injector to choose an ending. |

Health and supplies carry across maps. To keep a long run playable, the browser provides at least three first aid kits on entry to chapters 6, 7 and 9. Tenenbaum’s safehouse replenishes health and seven kits. These are restoration choices. On the last map the engine sometimes misses a large floor face, particularly when strafing. The browser checks the exported triangles at the current horizontal position to recover a missed surface while preserving lower aisles and steps.

## Gene Bank

To change stored tonics, walk up to a Gene Bank and press **Attack** (5) at the prompt. Choose a category with the stick, use **LSK** to confirm and **RSK** to go back. The first station is in 2B. The original pause menu has no equipment screen.

## Item compatibility

Fort Frolic A exports Alarm Expert as physical subtype 9. On the Nokia build this resolves to ID 13, outside the physical pickup handler. The converter uses the engineering subtype 1 record from Neptune’s Bounty. Both resolve to the same tonic. Press **Use**, confirm the instructions with **OK**, then select the free third slot and press **LSK** (R). The applet handles placement.

The prototype includes 42 Gatherer’s Garden entries. The handset supports a different 23-entry catalogue. Upgraded plasmids and tonics from the prototype are not enabled by borrowing colliding IDs. The weapon and ammunition descriptions match. All 29 machine records map to known machine types. Of 72 props, 65 now use native prop types, including 20 diaries. Fort Frolic B’s unsupported body uses the handset corpse with its original loot. The Hephaestus cake uses potato chips for the same 10 HP base gain. Seven story props use prototype-only IDs for Cohen, the EMP and Lot 192. Use the browser objectives for those tasks. Native prompts may show a placeholder. The audit checks records and diary ranges, not every possible interaction.

## Dev menu

For side-by-side PNG and MP4 comparisons, see [the capture scripts](../dev/compare_graphics/README.md).

**Dev → Combat Test** lets you start six temporary fights with all weapons, plasmids and full supplies. Choose Enhanced graphics before starting or restarting to compare models. Open Dev to restart or leave a fight. For the full Fontaine fight, choose **Dev → Part 2 → 11** and drain him with the syringe.

In Medical Pavilion and Neptune’s Bounty, follow the Little Sister and her protector. The pair pauses at a corpse to gather ADAM. Attack the protector to start the fight.

The campaign ending selector opens the two alternate illustrated endings from the Part 2 DAT. Tap the picture or press Space to pause and resume. Use the arrows to move one panel at a time. Close the film to return to the ending selector. Neither choice changes your game. The two sequences use the 13 original PNG sheets, with the same 240 × 125 cell layout as the surviving cutscene scripts. The playback order and timing were reconstructed. No matching narration or ending timeline was found. Use `python3 dev/endings.py /path/to/bioshock3d_mobile.zip` to extract the sheets again.

Tap **Dev** or press **L** from the title or during play. Choose a part, select a numbered area and tap **Start**. The header shows the active test. Open Dev again to restart, switch areas or return to exactly where you left the campaign. A test runs in memory and is discarded on a switch, return or page reload. Use the normal Save command before closing the browser if you want to keep campaign progress.

Dev equips a selection of pickups available before the selected map. Every fresh Dev launch starts with $500, seven first aid kits, seven EVE hypos and five Auto-Hack Tools, the handset carry limits. 1A starts without weapons or plasmids. 1B adds the wrench and Electro Bolt, 2A adds the revolver, 2B adds the machine gun, 3A adds the shotgun, Incinerate, Telekinesis and Medical Pavilion tonics. From 3B the grenade launcher and additional Neptune’s Bounty tonics are available. Each unlocked gun starts with full ammunition. The loadouts assume optional items were found, except Alarm Expert, which is left for the Fort Frolic gift on fresh 5A starts. A direct 5B or later jump includes it. Linked play carries the equipped tonic selection across entrances. Unequipped Gene Bank storage and shop purchases are not fully transferred. The Nokia player has three working plasmid slots. Hypnotize Big Daddy appears in the text data but has no fourth usable combat object in this applet.

| Part | Dev areas |
| --- | --- |
| 1 | 1A–1B Welcome to Rapture, 2A–2B Medical Pavilion, 3A–3B Neptune’s Bounty, 4 Smuggler’s Hideout |
| 2 | 5A–5B Fort Frolic, 6A–6B Hephaestus, 7 Rapture Central Control, 8A–8B Olympus Heights, 9 Point Prometheus, 10 Proving Grounds, 11 Fontaine |

Part 1 loads the actual handset areas. A direct start does not recreate the objectives, keys or other story flags you might have earned on the way there. Use the regular campaign for a continuous playthrough. Track progress in the [continuous verification checklist](BioShock3D-Playthrough.md).

The picker shows the original Part 1 map bitmaps. Part 2 plans use the collision mesh, with a gold dot at the spawn. Overlapping floors share one diagram. The pause menu can still show information for the handset’s last chapter while testing a Part 2 map.

## Settings

Tap the gear in the top-right corner or press the comma key. The player pauses gameplay and audio while Settings is open. Both sliders start at 100% and move in 5% steps.

- Walking speed ranges from 50% to 200% for the joystick and keyboard, including strafing and diagonal movement. Game time, enemy speed and cutscenes stay unchanged.
- Camera sensitivity ranges from 25% to 250% for horizontal and vertical swipes and mouse drags. The original keypad turns still use their fixed steps.
- **Auto rescue** starts on. It returns you to the last confirmed ground after about two seconds of failed floor checks, even if you hover at the same height. It waits during scripts, pauses and loading.

Changes apply when you resume and save automatically in this browser when storage is available. **Reset to defaults** restores both sliders to 100% and turns Auto rescue on without affecting game saves. Choose **Done** to return.

### Getting unstuck

While playing, open **Settings → Return to solid ground** to recover immediately. The button also works with Auto rescue off. If you are standing on invisible geometry that passes the game's floor checks, use the button again to step farther back. The player keeps up to nine recent positions in this area. The history clears on loading and map changes. You need to have reached solid ground in the current area at least once.

Recovery releases held controls. Lift your finger and move the stick again to resume walking. The game keeps your current inventory, health, view direction and story progress.

### First tutorial

Keep attacking the boards until the crouch prompt appears. Press **Crouch** once, walk through the gap and press **Crouch** again when the game prompts you to stand.

| Find the wrench | Use to collect it | Approach the barricade |
| --- | --- | --- |
| ![Pickup prompt](prompt.png) | ![Wrench collected](pickup.png) | ![At the barricade](cleared.png) |

### Footlight Theater

When Atlas asks you to lower your weapon, the game does it automatically. Keep walking along the balcony, turn left toward the railing overlooking the Little Sister, then follow the walkway around to the stairs. Your weapon returns after the encounter downstairs. The game temporarily limits the pause menu to Resume.

### Medical Pavilion

Press **Use** beside the disabled bot. Tap **Hack** or **Cancel** directly on the picture or on the larger buttons below it. Tap through the introduction. Touch a tile to highlight it, slide to adjust your aim, and release to uncover it or swap an exposed pipe with the spare at the upper left. Lift outside the board to cancel a drag. Press **Flow** or tap the speed prompt under the grid once the pipes connect. With the stick or arrows, select a cell and press **Tile**, Space or 5. Enter speeds up the flow.

After the hack, take the stairs to Emergency Access. If using the electrical override centers the view but the prompt remains, press Use again. Stop once the new objective asks you to get the key from Steinman. Return to the upper doors. If a Vita-Chamber message asks for OK while the combat pad is still visible, use **Crouch** or Enter.

## What runs

* The game is the Nokia 7705 release, version 1.5.2.1, 320 × 240 BMP. The ARM module and data packs 1 and 2 are unchanged. The handset release omits downloadable content. Packs 3–7 come from the supplied vx9900 320 × 240 BMP data bundle. The index has the byte lengths of the seven files actually mounted. The continuous route test starts at the open bathysphere, completes Welcome to Rapture and continues through the Medical Pavilion foyer into Medical Pavilion B. The rest of Medical Pavilion and subsequent chapters still need continuous testing. The optional Part 2 overlay is mounted only for a Dev launch.
* The JavaScript worker loads the applet at 0x10000. In arm.js the ARM dispatcher translates integer basic blocks on demand and handles Thumb transitions. In spans.js a few common scanline routines and division helpers have direct implementations. Set fast to false in the machine options to run those instructions individually.
* The BREW adapter in brew.js handles the applet lifecycle, simulated time, heap, display, keypad, virtual files, sound and the other services used here. The interface order in abi.js comes from the supplied open-source Brew2Droid / Zeebx SDK tables. dev/abi.py reads those tables from a Brew2Droid checkout. This is a game-specific implementation.
* The game's own renderer produces an RGB565 framebuffer. The main thread expands it into ImageData on the canvas. The worker sends audio events to Web Audio. The QCELP clips have been transcoded and MIDI rendered with FluidSynth and TimGM6mb, so the instruments can differ from the handset.
* The launch states are snapshots taken between callbacks after boot and during the first level. Each snapshot has a little-endian metadata length and RAM length, JSON metadata, the used part of RAM and an initial save file. The worker restores the user's save separately.
* The game, sound and Part 2 bundles use gzip. Each record contains a one-byte name length, a little-endian 32-bit data length, a UTF-8 name and its data. Run dev/unpack.py with an empty output directory to inspect the contents. The data is entirely local after loading.

## Run and verify

The dist folder is a static site. Use a current browser with workers, DecompressionStream and Web Audio. The offline export needs no server or third-party assets. Run the following from the project root with Python 3 and Node 20 or newer.

```sh
python3 dev/offline.py Bioshock3D.html
python3 dev/items.py
TONIC=1 COMPASS=1 node dev/smoke.cjs
LEVELS=1 node dev/smoke.cjs
COMBAT=enhanced node dev/smoke.cjs
COMBAT=original node dev/smoke.cjs
LEVELS=1 node dev/smoke.cjs Bioshock3D.html
PASSAGES=1 node dev/smoke.cjs
PART2=1 node dev/smoke.cjs Bioshock3D.html
node dev/boot.cjs
node dev/input.cjs
node dev/input.cjs Bioshock3D.html
RESCUE=1 node dev/smoke.cjs
node dev/campaign.cjs
STOP_AFTER_HACK=1 node dev/campaign.cjs Bioshock3D.html
HACK5A=1 node dev/smoke.cjs Bioshock3D.html
MOTION=1 ROUTE=1 LONG=1 node dev/smoke.cjs Bioshock3D.html
THEATER=1 node dev/smoke.cjs
MOTION=1 ROUTE=1 LONG=1 node --disallow-code-generation-from-strings dev/smoke.cjs
```

The fast Part 2 check places the player at story targets and simulates a lethal hit after the syringe sequence. It verifies the transition back to play and the ending selector. The separate movement replay uses normal controls and does not automate the reconstructed boss fight. The worker tests check events. The input tests check dialogue, keyboard and touch handling with a simulated DOM. Visual checks on a phone remain on the playthrough checklist.

The level test visits all 17 spawns. It checks the active area, initial health, ground, equipment and capacities, movement, two-axis look, ammo switching, firing and EVE consumption. It cycles all weapons and plasmids and tries a temporary save in the first and last areas. Finally it compares the suspended and restored campaign snapshots byte for byte. This is a launch check, separate from the campaign replay.

The boot test checks that booting the original ARM module reaches the same title image as the launch snapshot. The input tests use simulated browser controls and a Node worker thread. They exercise pointer and key events, audio requests and frame delivery. They do not measure browser layout, audible output or real touchscreen performance.

The rescue test places the player outside the walkable area and checks three cases in the original applet. The first bounces through five heights, the second holds the player at a fixed height before each physics update, and the third drifts while input is held. The test also checks manual backtracking, a failed landing, pause, map changes, and scripted movement. It compares game memory immediately before and after manual rescue. The normal campaign replay fails on any unexpected rescue.

The campaign test replays the inputs in `dev/welcome.json` from the arrival snapshot, with no position edits or map redirects. It checks both sides of the barricade, the theater encounter, the level completion screen, hacking, the unlocked doors, a Vita-Chamber revival and the transition into Medical Pavilion B. It saves from the pause menu and passes only the resulting in-game save to a fresh worker. It checks the restored position and verifies that the player can move. Use `STOP_AFTER_HACK=1` to perform the save check immediately beyond the first bot door instead. Both tests accept an optional offline HTML path. Set `RECORD=run.raw` for a new file of consecutive 320 × 240 RGB565 frames, one per worker tick.

The test seeds the isolated worker's random number generator at the hacking prompt to replay one specific pipe layout. The player uses the game's normal random boards. The clock used for the test follows the recorded input timing, so the elapsed time on the host depends on processor speed.

The smoke test drives the actual worker with a deterministic clock. It checks the image buffer, movement, turning, pause, save, load and story transition. With MOTION=1 it reads the player camera from the live game and checks movement, pitch, heading, simultaneous swiping and walking, and the pitch limits. With ROUTE=1 it also checks the wrench prompt, pickup and approach to the barricade against recorded frame checksums. Set DUMP=1 to write the 320 × 240 raw little-endian RGB565 frames. Example conversion with FFmpeg follows.

```sh
ffmpeg -f rawvideo -pixel_format rgb565le -video_size 320x240 -i frame1.raw frame1.png
```

The help button lists controls. Keyboard digits follow the original keypad.

The optional THEATER test collects the wrench, moves the player to the level exit and then positions them at the theater entrance in the next area. From there, it uses joystick and camera messages to cross the balcony and descend the stairs. It checks that a held stick keeps working when the weapon drops and that the game returns the weapon after the encounter.

## Rebuilding the development maps

Run `python3 dev/part2.py /path/to/bioshock3d_mobile.zip` with Python 3, Node and FFmpeg to regenerate the Part 2 bundle and the six chapter scene sheets. The importer starts with the x86 DAT, reads the loose levels and applies the four later level fixes for 7, 8A, 8B and 9. It uses data only. It converts textures, builds floor plans, maps the radio, diary and message tables to the last handset slot and keeps compatible triggers, spawns and door commands. Point Prometheus uses the incomplete entrance door’s trigger to delay the first splicer until the player can respond.

`dev/story.py` links the authored props, triggers and exits, with explicit waypoints for missing steps. `dev/navigation.py` samples the floor triangles and wall clearance, then finds a path to each target. `dist/story.js` follows the nearest part of that path and handles actions beyond the phone applet’s seven map IDs. The two combination locks use the original door positions, the diary text and the guest door lock flags. A correct code releases the lock. The engine handles door opening and collision. The browser can also recover interrupted combat sounds when the shared audio buffer has been overwritten by the camera alert and only one indexed cue matches the original byte count.

In a fresh test snapshot, `dist/levels.js` inserts the selected area's resources into a copy of the seventh DAT directory and calls the applet’s map transition. The test enters through the Smuggler’s Hideout slot. The equipment routine enables only objects already constructed by the handset for the selected level. The normal session, save files and recovery trail are suspended separately. Part 2 has no effect on the stored Part 1 packs. Run `python3 dev/verify.py /path/to/bioshock3d_mobile.zip` to check the ARM module and all seven Part 1 packs against the archive.

## How the touchscreen talks to the game

The player and camera move in memory between levels and loads. The adapter in runner.js resolves them from the current game manager and checks the camera type and the player’s reference to it. Swipes adjust the forward, up and right vectors in signed 16.16 format. The player heading follows the same turn. The camera stays level and after a swipe the adapter suppresses the slope-centering routine at module offset 0xA4EB4 for that player. Cinematic and menu input remains separate.

The original movement routine at 0xBEA08 prioritizes one keypad direction. The adapter scales the engine’s forward and strafe steps at 0x59E04 and 0xF51A0, combining diagonal input before collision detection. The existing game code still handles walls, pickups, movement triggers and stairs. The module bytes are unchanged.

The game sets the manager field at +0xA0 both during the opening scene and when the level script runs LOWER_WEAPON at Footlight Theater. To distinguish them, the worker checks the same player byte at +0x233 that the Nokia build tests at 0x649F8 before calling its movement routine. A value of 1 keeps the stick and swipe controls active.

### How recovery detects ground

At module offset 0x2A8B4 the floor query has just copied a surface normal for a hit or a position for a miss. The out-of-bounds branch can set the success flag while leaving a stale normal. The worker checks the actual copy destination and the saved actor pointer. It follows all four floor probes, including the three extra probes used near edges. Frames without probes cannot trigger a return.

Only a central hit with an upward-facing surface and matching final position can become a destination. If the latest point proves unreliable, the worker can fall back to an earlier one. It takes three confirmed contacts to reuse a landing after recovery. Only the position is restored, with no swap of saved game files or whole-machine snapshots.

## The BREW clock and the pipe puzzle

The shuffle in the Nokia build needs 34 different positions. It adds a random value from 0 to 9 to the millisecond clock before taking the remainder modulo 34. A clock frozen throughout one callback limited the board to ten distinct positions and the applet kept retrying until the CPU budget ran out. The adapter advances guest time by 1 ms after every 32 clock reads within a tick. The normal frame scheduler, game code and CPU budget stay intact.

The offer, introduction, active board and results share task 100. The browser follows the offer, tutorial and result flags in the active board object. The scene flag at +500 only applies to the first Medical Pavilion lesson. It stays set during an active Fort Frolic hack. The liquid's row changes during play. Neither value identifies the active board. Each tap on the active 6 × 6 puzzle places the cursor and sends the original 5 key on the next game tick. The applet processes tile reveals, swaps, scoring and door unlocks. Flow waits for queued taps. The campaign replay feeds simulated pointer events through the actual control handlers at a 353-pixel canvas width. The separate 5A test walks to Circus of Values from the Dev spawn and solves the same seeded board three times, using taps, the virtual joystick and buttons, and alternating controls. It checks that the liquid can change rows without switching to the tutorial controls.

## Inspect and rebuild

Run these commands from the extracted project folder. The first command optionally checks the packaged data against your original archive. The others need only the files in this distribution.

```sh
python3 dev/verify.py /path/to/bioshock3d_mobile.zip
python3 dev/unpack.py rom
python3 dev/resources.py rom/bio?.dat
python3 dev/pack.py rom
```

The DAT directory begins with two little-endian 32-bit integers for version and entry count. Each entry holds a resource ID, a 16-bit type, byte length, name length, name bytes and an absolute offset. The resource starts eight bytes beyond that offset. The resource listing reports the IDs, types, names and lengths.

The worker normally compiles ARM blocks as needed. On hosts that disable dynamic compilation it can interpret instructions directly. The hosted version also loads a static cache of common blocks in this case. After changing the translator, regenerate the cache with `CACHE=1 ROUTE=1 LONG=1 node dev/smoke.cjs`. The offline version runs without that optional cache.

The two launch states and the fast paths are specific to version 1.5.2.1. Replacing the executable requires a fresh boot, new snapshots and a review of these fast paths and the state detection in runner.js. The release includes both snapshots and converted audio so no Android runtime, soundfont or separate server is needed for offline play.
