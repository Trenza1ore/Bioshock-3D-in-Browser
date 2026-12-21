# BioShock 3D in Browser

Run Indiagames’ 3D flip-phone adaptation of *BioShock* in a modern browser. A JavaScript ARM emulator and BREW compatibility layer run the Nokia 7705 executable (1.5.2.1) with its original 320 × 240 renderer.

**[Download the latest release](https://github.com/Trenza1ore/Bioshock-3D-in-Browser/releases/latest)** · [Controls and restoration notes](docs/Guide.md) · [Playthrough checklist](docs/BioShock3D-Playthrough.md)

Open the release HTML for offline play, or serve the extracted web ZIP over HTTP. Press **OK → New Game** for Part 1. Choose **Part 2** on the title screen to start in Fort Frolic. Each part has its own save. Saves stay in the current browser and may be separate between local files and websites.

## What’s restored

The [original mobile adaptation](https://bioshock.fandom.com/wiki/BioShock_3D_%28Mobile_Game%29) was split into parts. [Indiagames developers describe the production](https://www.gadgets360.com/games/features/bioshock-mobile-3d-making-of-1737364), and [Hidden Palace documents the unreleased Part 2 prototype](https://hiddenpalace.org/BioShock_3D_Part_2_%28Aug_25%2C_2009_prototype%29).

- **Part 1** includes seven maps with the downloadable data restored from the [preservation archive](https://archive.org/details/bioshock3d_mobile).
- **Part 2** adapts ten prototype maps to the handset engine. Browser scripts link 43 objectives across 13 visits, with diary clues, keypads, checkpoints, a 3D waypoint arrow and both surviving illustrated endings.
- **Remaining gaps** include the Proving Grounds escort and Fontaine boss fight. The last arena leads to an ending selector. Some story interactions are reconstructed and continuous playtesting is ongoing.

## Browser features

- Walk and strafe with the stick or WASD. Drag to look around. Adjust movement speed and camera sensitivity independently.
- Hack by tapping tiles or using the stick and **Tile**. Return to solid ground manually or enable automatic rescue.
- Open **Dev** with the gamepad icon or **L** to jump to any of the 17 maps or replay an ending. Test starts have earlier gear and full supplies. Your campaign stays separate.

## Build and release

Use GNU Make, Python 3.12, Node.js 24 and GNU sha256sum. The runtime bundles are included. No package install is required.

| Command | Result |
| --- | --- |
| `make serve` | Serve the game at http://127.0.0.1:8000 |
| `make build` | Generate offline HTML, web ZIP and SHA256SUMS in `outputs/` |
| `make release` | Build, run smoke and input tests, and verify checksums |
| `make verify` | Also check every map, Part 2 objectives, hacking and tonic equipment |

[GitHub Actions](.github/workflows/build.yml) uploads tested builds on pull requests and pushes to main. To publish, change `VERSION` (for example, `1.0.1`) and merge into main. The workflow creates the matching `v1.0.1` release and attaches all three files. Matching version tags, published releases and manual runs are also supported.

## Credits

Unofficial preservation project. Original game by Studio Tridev / Indiagames and 2K. BREW interface reference from Brew2Droid / Zeebx. The [MIT licence](LICENSE) covers original project code. Game binaries, artwork, audio and trademarks belong to their respective owners. See the bundled licences for [Jost](dist/Jost-OFL.txt) and [Bebas](dist/Bebas-OFL.txt).
