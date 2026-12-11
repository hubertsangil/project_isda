#!/bin/sh
# Renders the 15 cover transitions as 3 s clips (30 fps, no blur) with the transition SFX muxed in (audio/sfx.wav) into renders/transitions/
while read id a b n; do
  node scripts/render.mjs --range $a,$b --fps 30 --blur 0 >/dev/null 2>&1 && ffmpeg -y -loglevel error -i renders/clip_16x9_$a-$b.mp4 -ss $a -t 3 -i audio/sfx.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart renders/transitions/$n-$id.mp4 && rm renders/clip_16x9_$a-$b.mp4
done <<LIST
L2 28.6 31.6 01
L3 78.6 81.6 02
L1 148.6 151.6 03
L9 193.6 196.6 04
L5 213.6 216.6 05
L4 238.6 241.6 06
L9 263.6 266.6 07
L3 293.6 296.6 08
L6 310.6 313.6 09
L1 328.6 331.6 10
L2 343.6 346.6 11
L7a 378.6 381.6 12
L7b 396.1 399.1 13
L7c 410.1 413.1 14
L8 428.6 431.6 15
LIST
echo done
