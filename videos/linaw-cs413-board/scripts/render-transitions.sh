#!/bin/sh
# Renders the transition clips (3 s, 30 fps, no blur) from board/timeline.json into renders/transitions/ with the mixed audio (voice + SFX) for that window.
TMP_LIST="${TEMP:-/tmp}/tr-list.txt"
# Renders the 15 cover transitions as 3 s clips (30 fps, no blur) with the transition SFX muxed in (audio/sfx.wav) into renders/transitions/
# list: id start end index (generated from board/timeline.json)
node -e "const T=require('./board/timeline.json').TR;T.forEach((x,i)=>console.log([x.id==='L7'?'L7'+'abc'[['7a','7b','7c'].indexOf(x.to)]:x.id,+(x.t-1.4).toFixed(2),+(x.t+1.6).toFixed(2),String(i+1).padStart(2,'0')].join(' ')))" > $TMP_LIST
while read id a b n; do
  [ -f renders/transitions/$n-$id.mp4 ] && continue
  node scripts/render.mjs --range $a,$b --fps 30 --blur 0 >/dev/null 2>&1 && ffmpeg -nostdin -y -loglevel error -i renders/clip_16x9_$a-$b.mp4 -ss $a -t 3 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart renders/transitions/$n-$id.mp4 && rm renders/clip_16x9_$a-$b.mp4
done < $TMP_LIST
echo done
