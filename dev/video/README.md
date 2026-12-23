# Return to Rapture · V10

Run `bash dev/video/build.sh` from the repository root. It builds the offline player, captures the worker with scripted inputs, and exports both 90-second trailers to `outputs/trailer/out/Return-to-Rapture-V10-{en,zh}.mp4`. The generated frames, audio and intermediate clips live under `outputs/trailer/`. Remove that directory before a clean capture after game changes.

Use Bash, Python 3, Node.js 24, FFmpeg with librsvg, libx264 and AAC, ImageMagick 7, Bebas Neue, Jost, Montserrat, Noto Sans CJK SC and Noto Serif CJK SC. Allow 3 GB of free space. To check the QR code with libzbar, run `python3 dev/video/verify.py outputs/trailer/out/Return-to-Rapture-V10-zh.mp4`.

## Editing

Open review.html in a browser. Import lines.json to resume a previous edit. Download or copy the bilingual JSON and save it as dev/video/lines.json. After a full build, run `bash dev/video/export.sh` to re-render the title cards. The two editions share gameplay, English HUD and dialogue, soundtrack and QR code.

## Capture

capture.cjs drives the main scenes. run18 controls the final encounter and cues the hostile drone burst during the lightning strike for filming. edit.json gives each encounter shot's name, first frame at 20 Hz, output duration in seconds and playback rate. The trailer composites the controls and menu graphics. The optional qr.py uses Pillow and KiCad's QR module to recreate qr.png.
