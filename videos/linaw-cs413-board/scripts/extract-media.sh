#!/bin/sh
# Face-cam takes -> 24 fps JPEG sequences in assets/fc/<id>/, app recording -> assets/rec/ (the capture screen), audio -> audio/vo/<id>.wav
SRC="D:/Downloads/project_isda/video/facecams"
mkdir -p assets/fc assets/rec audio/vo
while IFS='|' read id file; do
  mkdir -p assets/fc/$id
  ffmpeg -nostdin -y -loglevel error -i "$SRC/$file" -vf "fps=24,scale=-2:360" -q:v 4 assets/fc/$id/%05d.jpg
  ffmpeg -nostdin -y -loglevel error -i "$SRC/$file" -vn -ac 2 -ar 48000 audio/vo/$id.wav
  echo $id $(ls assets/fc/$id | wc -l)
done <<LIST
1|Scene 1 - San Gil.mov
2|Scene 2 - San Gil.mov
3|Scene 3 - Busque - System Architecture.mp4
4|Scene 4 - Busque - Reused and custom components.mp4
5a|Scene 5a - Cuasay.mov
5b|Scene 5b - San Gil.mov
5c|Scene 5c Optical Analysis - Cuasay.mov
5d|Scene 5d - Busque - Conditions and HSI results.mp4
5e|Scene 5e - Busque - Survey history and GeoJSON export.mp4
5f|Scene 5f - San Gil.mov
5g|Scene 5g Species library and backup - Cuasay.mov
6|Scene 6 (Voiceover) QA - Cuasay.mov
7a|Scene 7a (Facecam) Technical Decisions - Cuasay.mov
7b|Scene 7b - San Gil.mov
7c|Scene 7c - Busque - Limitations and improvements.mp4
8|Scene 8 - San Gil.mov
8bu|Busque - Thank You.mp4
8sg|Scene 8 Thank You - San Gil.mov
8cu|Scene 8 Thank you - Cuasay.mov
LIST
# app recording: capture screen, 2 s to 15 s at 24 fps
REC=$(ls "D:/Downloads/project_isda/video/app-recording/"*.mp4)
ffmpeg -nostdin -y -loglevel error -ss 2 -t 13 -i "$REC" -vf "fps=24,scale=432:-2" -q:v 4 assets/rec/%04d.jpg
echo rec $(ls assets/rec | wc -l)
