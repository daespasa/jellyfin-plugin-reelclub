# Contributing to ReelClub

Use a feature branch and a focused conventional commit. Describe the user-visible change, Jellyfin version and evidence. Include a regression test for behavior changes. For UI changes include keyboard steps and screenshots without personal information.

## Local checks

Use .NET SDK 10, Node 24, Docker, FFmpeg, curl and Bash on Linux. Only the server assembly is required at runtime.

```sh
dotnet restore src --locked-mode
dotnet format whitespace src --no-restore --verify-no-changes
node --check src/panel.js
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

The test builds Release, starts a disposable Jellyfin on a random loopback port, generates a synthetic film and signs in two test viewers. It checks access changes, rating ownership, validation, spoilers, export and rendering. Screenshots are written under `dist/`. The exit trap removes the container. Docker may pull the official image and Jellyfin may contact metadata providers.

The GitHub Actions template lives in [docs/ci.yml](docs/ci.yml). A maintainer with workflow access can move it to `.github/workflows/ci.yml` to enable it.

## Packaging

Build with `dotnet build src -c Release --no-restore`. Zip only `Jellyfin.Plugin.ReelClub.dll` at archive root. Share the SHA-256 digest with the archive. Jellyfin also expects an MD5 digest of the ZIP in the catalog manifest.

The test command first runs the .NET provider contract checks in tests/Sync. This harness uses an in-memory HTTP handler and a disposable key. Live Letterboxd credentials must never be supplied to tests or CI. The browser test intercepts the account and transfer calls for the configured UI scenario.
