# Bouncer and Little Sister

Place this directory at dev/banner in the BioShock 3D in Browser checkout.
Run `bash dev/banner/render.sh` from the repository root with Node 22+ and FFmpeg
with drawtext, libwebp_anim and libx264. The capture uses the game's dist/
assets and fonts. No browser, network connection or game save is required.
Tested with the game from commit 4be9973 and the local revival fix.

outputs/banner contains silent MP4s and infinitely repeating lossless WebPs.
The -Clean files omit the title. Use the WebP directly for an animated image,
or set a video player to loop the MP4. To render again from existing raw
captures, run `REUSE=1 bash dev/banner/render.sh`.

* Patrol runs for 4.4 seconds at 15 fps. The camera is fixed at the edge
  of the Medical Pavilion. Two passes from the same patrol share one empty
  background. The protector is advanced 59 ticks to follow the Sister more
  closely. The empty opening and closing frames must match exactly.
* Guardian runs for 9.375 seconds at 24 fps. This is one continuous take
  of the gathering animation. The cut is between similar poses and may
  show slight movement. The loop check compares the cut with ordinary steps.

capture.cjs launches enhanced Combat Test 2 (zero-based), seeds the random
number generator and reads the scene before the HUD. loop.cjs crops out
the wrench, compensates for footstep shake in Patrol and checks both seams.
plate.cjs and render.sh produce the title treatment. If game timing changes,
inspect the raw files as 320x240 RGB565 little-endian and recalibrate the
frame indices in loop.cjs. The scripts do not change the game files.

Run `bash dev/banner/render.sh front` for Patrol-Front only. This fixed camera
looks back at the patrol from farther along its path (yaw 237°). It uses a
220×156 crop, advances the Bouncer by 69 ticks and exports 84 frames at 19 fps
(4.42 s). The first and last frames are the same empty set.
