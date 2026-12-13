# Project status · 2026-12-13

[0.1.0](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/tag/v0.1.0) is published for Jellyfin 12.4. The release includes the package, SHA-256 and Chromium screenshots at 1440, 1024 and 360 pixels plus empty and refresh failure states.

- Local checks passed with locked restore, dotnet format whitespace, node --check and npm test. The Release build produced zero warnings and errors.
- Integration checks covered two users, access revocation, withdrawal, editing, validation, spoiler folding, saving through the browser and personal export. The simulated HTTP 503 tests a successful save followed by a failed refresh.
- A separate clean Jellyfin installed the public catalog package. After restart the server reported ReelClub 0.1.0.0 loaded and served a byte-identical panel script.
- See [ADR 0001](adr/0001-local-reviews.md) for storage and privacy decisions.

No live Letterboxd import, native clients or other server versions were tested. GitHub Actions is inactive. The next maintainer step is to move [the CI template](ci.yml) to the workflow directory using a workflow-enabled session and verify its first run.

## 0.2.0 preview · 2026-12-13

The [OAuth integration](letterboxd.md) follows [ADR 0002](adr/0002-letterboxd-oauth.md). Local checks cover locked restore, whitespace, JavaScript syntax, Release build and npm test. The tests use a simulated HTTP provider for account isolation, refresh, browser binding, consent and conflict detection, plus a disposable Jellyfin instance and Chromium for the disabled state and simulated transfer controls.

The stable catalog remains at 0.1.0. No production deployment or real member writes have been performed. The next step is to obtain a client registration and run the live acceptance checklist in the setup guide. Keep this release out of the stable catalog until then.

## Glass rating panel · 2026-12-13

The movie panel uses native half-star radio controls, compact step buttons, reviewer initials and CSS gradients in the existing shadow root. This keeps rendering local without adding a graphics runtime or changing the API, stored reviews or [account consent](adr/0002-letterboxd-oauth.md).

JavaScript syntax checks, dotnet format whitespace and npm test passed. The Jellyfin 12.4 sandbox covers a missing rating, mouse and keyboard score changes, narrow controls, persisted ratings, spoilers and simulated sync. Chromium screenshots are generated in dist at 360, 1024 and 1440 pixels. Touch emulation passed separately. The physical Android client and live Letterboxd connection remain unverified. Next, check the panel on a signed-in Android client before promoting the preview.
