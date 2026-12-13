# Project status · 2026-12-13

[0.1.0](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/tag/v0.1.0) is published for Jellyfin 12.4. The release includes the package, SHA-256 and Chromium screenshots at 1440, 1024 and 360 pixels plus empty and refresh failure states.

- Local checks passed with locked restore, dotnet format whitespace, node --check and npm test. The Release build produced zero warnings and errors.
- Integration checks covered two users, access revocation, withdrawal, editing, validation, spoiler folding, saving through the browser and personal export. The simulated HTTP 503 tests a successful save followed by a failed refresh.
- A separate clean Jellyfin installed the public catalog package. After restart the server reported ReelClub 0.1.0.0 loaded and served a byte-identical panel script.
- See [ADR 0001](adr/0001-local-reviews.md) for storage and privacy decisions.

No live Letterboxd import, native clients or other server versions were tested. GitHub Actions is inactive. The next maintainer step is to move [the CI template](ci.yml) to the workflow directory using a workflow-enabled session and verify its first run.
