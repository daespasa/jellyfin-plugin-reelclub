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

## Glass rating panel (superseded) · 2026-12-13

The movie panel uses native half-star radio controls, compact step buttons, reviewer initials and CSS gradients in the existing shadow root. This keeps rendering local without adding a graphics runtime or changing the API, stored reviews or [account consent](adr/0002-letterboxd-oauth.md).

JavaScript syntax checks, dotnet format whitespace and npm test passed. The Jellyfin 12.4 sandbox covers a missing rating, mouse and keyboard score changes, narrow controls, persisted ratings, spoilers and simulated sync. Chromium screenshots are generated in dist at 360, 1024 and 1440 pixels. Touch emulation passed separately. The physical Android client and live Letterboxd connection remain unverified. Next, check the panel on a signed-in Android client before promoting the preview.


## Home ratings · 2026-12-13

The development build uses **Valoraciones** in Jellyfin Web, with flat surfaces, poster links, half stars, spoiler controls and a personal filter. Personal downloads use `valoraciones.csv`. The plugin ID, API prefix and on-disk files remain compatible.

`GET /ReelClub/activity` checks both viewers against the movie as described in [ADR 0001](adr/0001-local-reviews.md). It returns up to twelve entries and a continuation key for older reviews. The key sorts by UTC time with a deterministic tie-breaker, so removing an earlier rating does not skip the next one. Reopening the section refreshes the newest entries. Each request still reads the household ledger in full.

Release build, whitespace and JavaScript syntax checks passed. The Jellyfin 12.4 sandbox with File Transformation exercised two accounts, thirteen movies, access revocation, deletion between pages, retry after a simulated 503, navigation back to Home and personal filtering. Chromium captured Home at 1440, 1024 and 360 pixels. Both HTTP 503 responses in the browser tests are intentional. Check the physical Android client and live Letterboxd authorization separately.

## Header shortcut · 2026-12-13

The star immediately before Search replaces the Home row. Jellyfin Web keeps an inactive header mounted, so the script anchors to the visible Search control in the React or classic header. A native modal dialog provides focus containment and Escape handling. Ratings are fetched only after opening the dialog.

The Jellyfin 12.4 sandbox with File Transformation passed the browser flow at 360, 1024 and 1440 pixels. Touch emulation at 320, 360 and 412 pixels covered opening, outside dismissal and search. Captures are generated under `dist/header-*.png`. Check the official Android app on a physical device after deployment.

## 0.2.0-preview.2 · 2026-12-13

The preview package includes the header shortcut and shared feed. The previous Home row and gradient styling are superseded. Both previews use assembly version 0.2.0.0. Compare release checksums when upgrading. The stable catalog remains at 0.1.0 pending live Letterboxd acceptance.
