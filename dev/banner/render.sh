#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
dir=dev/banner
out=outputs/banner
mkdir -p "$out"
node "$dir/plate.cjs" > "$out/plate.ppm"
ffmpeg -v error -y -i "$out/plate.ppm" -vf "drawtext=fontfile=dist/bebas.ttf:text='BIOSHOCK 3D':fontsize=102:fontcolor=0xffdfa0:x=270-text_w/2:y=162:shadowy=4:shadowcolor=black,drawtext=fontfile=dist/jost.ttf:text='I N   B R O W S E R':fontsize=31:fontcolor=0xa5e5d6:x=270-text_w/2:y=266" -frames:v 1 "$out/plate.png"
render(){
 local shot=$1 h=$2 fps=$3 label=$4
 local source="$out/$shot.raw" loop="$out/$shot.loop"
 if [[ ${REUSE:-0} != 1 ]]; then node "$dir/capture.cjs" "$shot" > "$source"; fi
 node "$dir/loop.cjs" "$shot" "$source" "$loop"
 local raw=(-f rawvideo -pixel_format rgb565le -video_size "220x$h" -framerate "$fps" -i "$loop")
 ffmpeg -v error -y "${raw[@]}" -framerate "$fps" -i "$out/plate.png" -filter_complex_threads 2 -filter_complex "[0:v]scale=660:-1:flags=neighbor,setsar=1,format=rgb24[shot];[1:v]scale=-2:$((3*h)),setsar=1,format=rgb24[plate];[plate][shot]hstack=inputs=2,split=2[anim][movie]" -map '[anim]' -c:v libwebp_anim -lossless 1 -pix_fmt bgra -loop 0 "$out/$label.webp" -map '[movie]' -c:v libx264 -crf 14 -threads 3 -pix_fmt yuv420p -movflags +faststart "$out/$label.mp4"
 ffmpeg -v error -y "${raw[@]}" -vf 'scale=880:-1:flags=neighbor' -c:v libx264 -crf 13 -threads 3 -pix_fmt yuv420p -movflags +faststart "$out/$label-Clean.mp4"
 ffmpeg -v error -y "${raw[@]}" -vf "scale=880:-1:flags=neighbor,format=bgra" -c:v libwebp_anim -lossless 1 -loop 0 "$out/$label-Clean.webp"
}
if [[ ${1:-} == front ]]; then
 render front 156 19 Patrol-Front
 exit
fi
render walk 144 15 Patrol
render watch 168 24 Guardian
