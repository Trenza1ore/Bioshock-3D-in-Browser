#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p outputs/compare_graphics
out="$PWD/outputs/compare_graphics"
work=$(mktemp -d "$out/frames.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
capture="$PWD/dev/compare_graphics/capture.cjs"
cd "$work"
font=../../../dist
render(){
 id=$1; subject=$2; before=$3; after=$4; frame=$5
 echo "Capturing $id"
 node "$capture" "$id" original >"${id}0.rgb" &
 pid=$!
 node "$capture" "$id" enhanced >"${id}1.rgb"
 wait "$pid"
 for side in 0 1; do
   test "$(wc -c <"${id}${side}.rgb")" -eq $((320*240*2*144))
 done
 common="drawbox=x=0:y=77:w=iw:h=3:color=0xc5a367:t=fill,drawbox=x=0:y=800:w=iw:h=2:color=0x957c50:t=fill,drawbox=x=958:y=0:w=4:h=802:color=0x0a2226:t=fill"
 label(){ echo "drawtext=fontfile=$font/$1.ttf:text='$2':fontsize=$3:fontcolor=0x$4:x=$5:y=$6"; }
 graph="[0:v][1:v]hstack,scale=1920:720:flags=neighbor,format=rgb24,pad=1920:864:0:80:color=0x07191c,$common,$(label bebas 'ORIGINAL' 49 ffe0a0 36 '39-text_h/2'),$(label bebas 'ENHANCED' 49 80ecda 996 '39-text_h/2'),$(label jost "$before" 31 e1eae4 '922-text_w' '39-text_h/2'),$(label jost "$after" 31 e1eae4 '1882-text_w' '39-text_h/2'),$(label bebas 'BIOSHOCK 3D    /    IN BROWSER' 31 d3ae6e 36 '833-text_h/2'),$(label jost "$subject" 31 f9ebca '1882-text_w' '833-text_h/2')"
 raw="-f rawvideo -pixel_format rgb565le -video_size 320x240 -framerate 24"
 ffmpeg -v error -y -filter_complex_threads 2 $raw -i ${id}0.rgb $raw -i ${id}1.rgb -filter_complex "$graph,split[v][i];[i]select=eq(n\\,$frame)[pic]" -map '[v]' -pix_fmt yuv420p -c:v libx264 -threads 3 -preset veryfast -crf 16 -movflags +faststart "$out"/$id.mp4 -map '[pic]' -frames:v 1 -threads 1 "$out"/$id.png
}
render Bouncer 'Medical Pavilion    /    Bouncer and Little Sister' 'Bouncer   ·   200 triangles' 'Bouncer   ·   724 triangles' 48
render Weapons 'Medical Pavilion    /    Weapon selection' 'Weapon texture   ·   64 × 64' 'Weapon texture   ·   256 × 256' 63
render Ambush 'Kashmir Restaurant    /    Splicer Ambush' 'Original models' 'Enhanced models' 84
render Teddy-Bear 'Welcome to Rapture    /    Teddy bear' '68 triangles' '218 triangles' 131
render Rosie-Front 'Neptune’s Bounty    /    Rosie' 'Shared Big Daddy model' 'Dedicated Rosie model' 10
render Security-Bot 'Fontaine’s arena    /    Security bot' '111 triangles' '141 triangles' 114
render Turret 'Fontaine’s arena    /    Turret' 'Texture   ·   64 × 64' 'Texture   ·   128 × 128' 60
cd "$out"
ffmpeg -loglevel error -y -i Bouncer.mp4 -i Rosie-Front.mp4 -ss 1.7 -t 3 -i Weapons.mp4 -ss 0.5 -t 3 -i Ambush.mp4 -ss 1 -t 4 -i Teddy-Bear.mp4 -ss 0.8 -t 3.5 -i Turret.mp4 -ss 1 -t 4.5 -i Security-Bot.mp4 -filter_complex '[0:v][1:v][2:v][3:v][4:v][5:v][6:v]concat=n=7:v=1:a=0,scale=1280:576:flags=lanczos,fps=24' -c:v libx264 -threads 4 -crf 21 -preset fast -movflags +faststart Graphics-Comparison.mp4
for f in Bouncer.mp4 Rosie-Front.mp4 Weapons.mp4 Ambush.mp4 Teddy-Bear.mp4 Turret.mp4 Security-Bot.mp4 Graphics-Comparison.mp4;do echo "$f";ffprobe -v error -show_entries stream=width,height,duration,nb_frames -of csv=p=0 "$f";ffmpeg -v error -xerror -i "$f" -f null -;done
