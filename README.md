<img width="1246" height="468" alt="patrol-v2" src="https://github.com/user-attachments/assets/c7c53535-432f-4b61-afba-5c98f06fc1a9" />


Run Indiagames' 3D flip-phone adaptation of *BioShock* in a **modern browser** or **Android device**. This project consists of a JavaScript ARM emulator and a BREW compatibility layer to run the Nokia 7705 executable (v1.5.2.1) with its original 320 × 240 software renderer. Control has been optimized for both mobile devices and PCs.

**[Download the latest release](https://github.com/Trenza1ore/Bioshock-3D-in-Browser/releases/latest)** · [Controls and restoration notes](docs/Guide.md) · [Playthrough test checklist](docs/BioShock3D-Playthrough.md)

Open the release HTML for offline play, or install the APK on Android devices. Press **OK → New Game** for Part 1. Choose **Part 2** on the title screen to start in Fort Frolic. Each part has a separate save in your browser.

## What’s restored

The [original mobile adaptation](https://bioshock.fandom.com/wiki/BioShock_3D_%28Mobile_Game%29) was split into 2 parts. Check [this interview where Indiagames developers describe the production](https://www.gadgets360.com/games/features/bioshock-mobile-3d-making-of-1737364), and [Hidden Palace website for the unreleased Part 2 prototype](https://hiddenpalace.org/BioShock_3D_Part_2_%28Aug_25%2C_2009_prototype%29).

- **Part 1** includes seven maps with the downloadable data restored from the [preservation archive](https://archive.org/details/bioshock3d_mobile).
- **Part 2** adapts ten prototype maps to our engine. Browser scripts link 43 objectives across 13 visits, with diary clues, keypads, checkpoints, a 3D waypoint arrow and both surviving illustrated endings.
- **Fontaine** has a reconstructed boss fight (still WIP) with a hackable security bot. Select **Dev → Part 2 → 11** to play it directly.
- **Remaining gaps** include the Proving Grounds escort. Continuous playtesting is ongoing.

## New features

- Walk and strafe with the stick or WASD. Move camera with mouse on PC or touch & drag on touchscreens. Remap keys and mouse buttons in Controls. Adjust movement speed and camera sensitivity independently.
- Hack by tapping tiles or using the stick and **Tile**. If you fall through the map, return to solid ground manually or enable automatic rescue.
- **Enhanced graphics** uses higher-detail models and textures from the OpenGL ES builds. Level geometry is unchanged. Toggle it in Settings and reload to switch modes.
- Open **Dev** with **L** to jump to any of the 17 maps with gear from earlier levels.
- Try six **Combat Test** encounters with all weapons and plasmids, including Bouncer and Rosie patrols with Little Sisters. These sessions leave your campaign save untouched.


<img width="2488" height="1280" alt="1591" src="https://github.com/user-attachments/assets/35d24a7b-9364-405e-8cbe-f96feefb6b52" />

### Enhanced graphics
https://github.com/user-attachments/assets/1f120edd-5a69-4289-be58-26f829074570

Check [here](dev/compare_graphics/README.md) for scripts to generate these side-by-side comparison videos.

## Build and release

Use GNU Make, Python 3.12, Node.js 24 and GNU sha256sum. The runtime bundles are included. No package install is required.

| Command | Result |
| --- | --- |
| `make serve` | Serve the game at http://127.0.0.1:8000 |
| `make build` | Generate offline HTML, web ZIP and SHA256SUMS in `outputs/` |
| `make apk` | Build both unsigned [Android APKs](android/README.md) |
| `make release` | Build, run smoke and input tests, and verify checksums |
| `make verify` | Also check all maps, both graphics modes in Combat Test, Part 2 objectives, hacking and tonic equipment |

Local builds use the highest numeric `vX.Y.Z` tag reachable from HEAD, or `0.0.1` without tags. Override it with `make build VERSION=1.2.0`. [GitHub Actions](.github/workflows/build.yml) appends `-dev` on pushes to main and pull requests and runs tests without publishing.

To release, draft a GitHub Release targeting the desired commit and create a new tag such as `v1.2.0`. Write the notes or click **Generate release notes** to group merged PRs by [label](.github/release.yml). Publishing the release builds from its tag and attaches the HTML, web ZIP, checksums and, when [signing](android/README.md) is configured, both APKs. The workflow preserves the release text. Use numeric versions with minor and patch below 100 for Android.

## Credits

Unofficial preservation project. Original game by Studio Tridev, Indiagames and 2K. Emulation code for the BREW interface used [Brew2Droid](https://github.com/samsixx6/Brew2Droid) as reference during development. The [MIT License](LICENSE) covers original project code. Game binaries, artwork, audio and trademarks belong to their respective owners. See the bundled licences for [Jost](dist/Jost-OFL.txt) and [Bebas](dist/Bebas-OFL.txt).
