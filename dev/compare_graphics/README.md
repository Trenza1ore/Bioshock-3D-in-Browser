# Graphics comparisons

Run `bash dev/compare_graphics/render.sh` with Node.js 20+, Bash, FFmpeg
(with drawtext and libx264) and ffprobe. The script reads the game from
`dist/` and writes seven pairs of PNG and MP4 files plus a silent comparison
reel to `outputs/compare_graphics/`. No browser or ROM download is needed.

Each shot runs twice with the same clock, inputs and random seed. The
camera frames the Little Sister gathering ADAM in the Bouncer shot and follows Rosie on patrol. The two security
close-ups delay attacks. These changes apply to capture only.

To preview a single shot, run e.g.

```sh
node dev/compare_graphics/capture.cjs Rosie-Front enhanced | \
  ffplay -f rawvideo -pixel_format rgb565le -video_size 320x240 -framerate 24 -
```

Use `original` for the other side. Shot names and still frame numbers
are in `render.sh`.
