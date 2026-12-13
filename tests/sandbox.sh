#!/usr/bin/env bash
set -euo pipefail
dotnet build src --no-restore -c Release
media=$(mktemp -d)
trap 'rm -f "$media/Orbit (2024).mp4" "$media/Orbit (2024).nfo"; rmdir "$media"' EXIT
ffmpeg -loglevel error -f lavfi -i color=black:s=320x240:d=2 "$media/Orbit (2024).mp4"
echo '<movie><title>Orbit</title><tmdbid>12345</tmdbid></movie>' >"$media/Orbit (2024).nfo"
container=$(docker create -p 127.0.0.1:18096:8096 jellyfin/jellyfin:12.4)
echo "Temporary Jellyfin container $container"
docker cp "$media" "$container:/movies"
mkdir -p "$media/ReelClub"
cp src/bin/Release/net10.0/*.dll "$media/ReelClub/"
docker cp "$media" "$container:/config/plugins"
rm "$media"/ReelClub/*.dll
rmdir "$media/ReelClub"
docker start "$container"
docker exec "$container" sed -i 's|</body>|<script src="../ReelClub/panel.js"></script></body>|' /jellyfin/jellyfin-web/index.html
