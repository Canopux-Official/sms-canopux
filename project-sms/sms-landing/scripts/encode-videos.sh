#!/usr/bin/env bash
# Turns the raw 2880px / 60fps screen recordings into the light files the site serves.
#
#   FFMPEG=/path/to/ffmpeg scripts/encode-videos.sh <folder with Admin/ and Student/> [output folder]
#
# Served files are cached by browsers for a year. After changing one, write to a new folder
# (public/videos/v2) and update BASE in src/data/videoManifest.ts.
set -euo pipefail
shopt -s inherit_errexit
FFMPEG="${FFMPEG:-ffmpeg}"
IN="$1"
OUT="${2:-$(dirname "$0")/../public/videos/v1}"
mkdir -p "$OUT"
FIT="scale=1440:784:force_original_aspect_ratio=increase:flags=lanczos,crop=1440:784"

# encode <source> <key> [extra filters to run first, ending in a comma]
encode() {
  "$FFMPEG" -v error -y -i "$IN/$1" -an \
    -filter_complex "[0:v]${3:-}fps=30,$FIT,format=yuv420p,split=2[lg][x];[x]scale=800:436:flags=lanczos[sm]" \
    -map "[lg]" -c:v libx264 -preset slow -crf 31 -g 90 -threads 5 -movflags +faststart "$OUT/$2.mp4" \
    -map "[sm]" -c:v libx264 -preset slow -crf 31 -profile:v main -g 90 -threads 3 -movflags +faststart "$OUT/$2-sm.mp4" </dev/null
  # Posters are the first frame, so the switch from image to video cannot be seen.
  "$FFMPEG" -v error -y -i "$OUT/$2.mp4" -frames:v 1 -c:v libwebp -quality 72 "$OUT/$2.webp" </dev/null
  "$FFMPEG" -v error -y -i "$OUT/$2-sm.mp4" -frames:v 1 -c:v libwebp -quality 68 "$OUT/$2-sm.webp" </dev/null
  echo "$2"
}

pids=()
run() {
  encode "$@" &
  pids+=($!)
  if ((${#pids[@]} >= 3)); then wait "${pids[0]}"; pids=("${pids[@]:1}"); fi
}

# Starts on the sidebar click instead of an empty area.
run "Admin/stud dur edited.mp4" admin-students "trim=start=1.5,setpts=PTS-STARTPTS,"
run "Admin/landing page edited.mp4" admin-website
run "Admin/marks exams edited.mp4" admin-marks
run "Admin/admin edited.mp4" admin-access
# The crop removes the browser toolbar. The bookmarks bar comes into view after 17.2s.
run "Admin/branding edited.mp4" admin-branding "trim=end=17.2,crop=2880:1566:0:234,tpad=stop_mode=clone:stop_duration=1.2,"
run "Admin/upload materials new edited.mp4" admin-materials
run "Admin/session manager (online-video-cutter.com).mp4" admin-sessions
run "Admin/stream manager 1.mp4" admin-streams
run "Admin/notice (online-video-cutter.com).mp4" admin-notices
run "Admin/target exam.mp4" admin-exams "crop=2880:1566:0:40,"
run "Admin/attendence edited.mp4" admin-attendance
run "Admin/billing edited.mp4" admin-billing
run "Student/student attendence edit.mp4" student-attendance
run "Student/student assignment edit.mp4" student-materials
run "Student/student profile edited.mp4" student-profile
run "Student/student dashboard edited.mp4" student-dashboard
run "Student/student notice edited.mp4" student-notices
for pid in "${pids[@]}"; do wait "$pid"; done
