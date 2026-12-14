#!/usr/bin/env bash
# Publish one week's videos as the only content of the orphan branch "media" (force-pushed weekly,
# so old videos do not pile up). Metricool copies each video to its own storage when the post is
# scheduled, so replacing last week's files is safe once that week is scheduled.
# usage: bash pipeline/publish_media.sh build/2026-12-21
set -euo pipefail
WEEK_DIR="$(cd "$1" && pwd)"
REMOTE="https://github.com/gemaeneru-cell/dicehai-videos"
TMP="$(mktemp -d)"
cp "$WEEK_DIR"/videos/*.mp4 "$TMP"/
cd "$TMP"
git init -q -b media
git add *.mp4
git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -q -m "Videos for week of $(basename "$WEEK_DIR")

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q --force "$REMOTE" media:media
for f in *.mp4; do echo "https://raw.githubusercontent.com/gemaeneru-cell/dicehai-videos/media/$f"; done
