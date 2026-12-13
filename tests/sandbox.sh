#!/usr/bin/env bash
set -euo pipefail
dotnet build src --no-restore -c Release
work=$(mktemp -d)
container=$(docker create -p 127.0.0.1::8096 jellyfin/jellyfin:12.4)
cleanup() {
    docker rm -fv "$container" >/dev/null
    rm -f "$work/movies/Orbit (2024)."{mp4,nfo,jpg} "$work/plugins/ReelClub/Jellyfin.Plugin.ReelClub.dll"
    rm -f "$work/movies/Fixture "{1..12}" (2024)."{mp4,nfo}
    rmdir "$work/plugins/ReelClub" "$work/plugins" "$work/movies" "$work"
}
trap cleanup EXIT
mkdir -p "$work/plugins/ReelClub" "$work/movies"
ffmpeg -loglevel error -f lavfi -i color=black:s=320x240:d=2 "$work/movies/Orbit (2024).mp4"
ffmpeg -loglevel error -f lavfi -i color=navy:s=180x270 -frames:v 1 -threads 1 "$work/movies/Orbit (2024).jpg"
echo '<movie><title>Orbit</title><tmdbid>12345</tmdbid></movie>' >"$work/movies/Orbit (2024).nfo"
for i in {1..12}; do
    cp "$work/movies/Orbit (2024).mp4" "$work/movies/Fixture $i (2024).mp4"
    echo "<movie><title>Fixture $i</title></movie>" >"$work/movies/Fixture $i (2024).nfo"
done
cp src/bin/Release/net10.0/Jellyfin.Plugin.ReelClub.dll "$work/plugins/ReelClub/"
docker cp "$work/movies" "$container:/movies"
docker cp "$work/plugins" "$container:/config/plugins"
docker start "$container"
docker exec "$container" sed -i 's|</body>|<script src="../ReelClub/panel.js"></script></body>|' /jellyfin/jellyfin-web/index.html
port=$(docker port "$container" 8096/tcp | cut -d: -f2)
for attempt in {1..60}; do
    if curl -fs --max-time 3 "http://127.0.0.1:$port/System/Info/Public" | grep -q StartupWizardCompleted; then break; fi
    sleep 1
done
node tests/integration.mjs "$port"
