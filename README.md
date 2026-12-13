# ReelClub

**A film club inside Jellyfin Web.** Give a film half a star to five stars, leave a short review and see what the people on your server thought. Spoilers stay folded until the reader opens them.

[Preview 2](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/tag/v0.2.0-preview.2) · [Stable download](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/latest) · [Instalación en español](docs/instalacion.md) · [Contributing](CONTRIBUTING.md) · [GPL-3.0](LICENSE)

## Ratings in the header · preview 2

![Jellyfin Web toolbar with a star immediately before Search](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/download/v0.2.0-preview.2/header-360.png)

Select the star next to Search in the Jellyfin Web header to browse recent ratings. Choose **Todas** for the shared feed or **Las mías** for your own entries. Select a poster or title to open its movie. The server checks library access for both the reviewer and the reader before including a rating. The feed loads twelve entries on demand and uses Jellyfin's own poster images.

![Shared ratings with a collapsed spoiler in the Spanish interface](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/download/v0.2.0-preview.2/ratings-360.png)

[See the movie rating editor](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/download/v0.2.0-preview.2/panel-1440.png)

## Letterboxd preview

The [0.2 preview](docs/letterboxd.md) adds per-viewer OAuth, rating transfers in both directions and optional review text. These are explicit per-film operations. An approved Letterboxd client and HTTPS are required. Provider tests use simulated accounts. The stable catalog still serves 0.1.

## Compatibility

| Component | Tested |
| --- | --- |
| Server | Jellyfin 12.4, Linux x64, official Docker image |
| Client | Bundled Jellyfin Web, classic movie details page, Chromium |
| Language | Spanish interface |
| Storage | Local JSON ledger and optional encrypted grants in the preview |

Ratings cover movies in Jellyfin Web. The preview has been tested with Chromium touch emulation. Native client support is unverified. Web layout changes may require updating the script.

## Install

1. Back up your Jellyfin configuration and web entry point. Check your server version before installing.
2. In Dashboard → Plugins → Repositories add **ReelClub** with this URL. Install ReelClub from the catalog and restart the server.

   ```text
   https://raw.githubusercontent.com/daespasa/jellyfin-plugin-reelclub/main/manifest.json
   ```

   For **preview 2**, use the manual ZIP instead of the stable catalog. Verify the archive against the published `SHA256SUMS`, stop Jellyfin and extract it into a writable `plugins/ReelClub/` directory. When upgrading from preview 1, replace the existing DLL in place. Both previews report assembly version `0.2.0.0`. Keep only one copy and restart Jellyfin.
3. Add the following tag once before `</body>` in Jellyfin Web's `index.html`. The plugin serves the JavaScript locally. For the official Docker image see the [mount instructions](docs/instalacion.md).

   ```html
   <script src="../ReelClub/panel.js"></script>
   ```

4. Refresh the browser cache and open a film. Look below the synopsis. After web upgrades, apply the tag to the new entry point.

To uninstall, remove the tag, uninstall the plugin and restart Jellyfin. The ledger under `reelclub/reviews.json` in the data directory stays available for backup or deliberate removal.

## Sharing and Letterboxd

- One editable rating per Jellyfin account and movie ID. Each viewer needs library access. Publishing reveals your Jellyfin name, rating, optional text, date and optional profile link to those viewers. Spoilers are a display preference.
- Expand **Letterboxd** to link a public username. Clear it to unlink everywhere. Handles are self-declared and unverified.
- **Descargar mis notas** creates a personal [Letterboxd import CSV](https://letterboxd.com/about/importing-data/) with numeric `tmdbID,Rating` columns. Only accessible films with TMDB IDs qualify. For duplicates the most recent rating wins. Check matches before confirming the import.
- The plugin never asks for Letterboxd passwords. CSV export omits review text. In the preview a viewer can opt in to sharing text during a transfer. See the [privacy and setup guide](docs/letterboxd.md).

## Scope

[Ratings](https://github.com/K3ntas/jellyfin-plugin-ratings) offers broader social features. [Letterboxd Sync](https://github.com/danielveigasilva/jellyfin-plugin-letterboxd-sync) focuses on watch history. ReelClub keeps a small shared review board on each film and offers an explicit export.

Designed for a trusted household with one server process. The ledger is read in full for each request. Accounts removed from Jellyfin disappear from the panel, but their stored data remains. See [storage and privacy](docs/adr/0001-local-reviews.md) and [security](SECURITY.md).

Independent community project, unaffiliated with Jellyfin or Letterboxd.
