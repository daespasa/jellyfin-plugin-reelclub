# ReelClub

**A film club inside Jellyfin Web.** Give a film half a star to five stars, leave a short review and see what the people on your server thought. Spoilers stay folded until the reader opens them.

[Download](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/latest) · [Instalación en español](docs/instalacion.md) · [Contributing](CONTRIBUTING.md) · [GPL-3.0](LICENSE)

![ReelClub showing two ratings, a profile link and a collapsed spoiler](https://github.com/daespasa/jellyfin-plugin-reelclub/releases/download/v0.1.0/panel-1440.png)

## Ratings in the header (development build)

Select the star next to Search in the Jellyfin Web header to browse recent ratings. Choose **Todas** for the shared feed or **Las mías** for your own entries. Select a poster or title to open its movie. The server checks library access for both the reviewer and the reader before including a rating. The feed loads twelve entries on demand and uses Jellyfin's own poster images.

## Letterboxd preview

The [0.2 preview](docs/letterboxd.md) adds per-viewer OAuth, rating transfers in both directions and optional review text. These are explicit per-film operations. An approved Letterboxd client and HTTPS are required. Provider tests use simulated accounts. The stable catalog still serves 0.1.

## Compatibility

| Component | Tested |
| --- | --- |
| Server | Jellyfin 12.4, Linux x64, official Docker image |
| Client | Bundled Jellyfin Web, classic movie details page, Chromium |
| Language | Spanish interface |
| Storage | Local JSON ledger and optional encrypted grants in the preview |

This first release covers movies. Native TV and mobile clients do not display the panel. Web layout changes may require updating the script.

## Install

1. Back up your Jellyfin configuration and web entry point. Check your server version before installing.
2. In Dashboard → Plugins → Repositories add **ReelClub** with this URL. Install ReelClub from the catalog and restart the server.

   ```text
   https://raw.githubusercontent.com/daespasa/jellyfin-plugin-reelclub/main/manifest.json
   ```

   For manual installation, stop Jellyfin, extract the release ZIP into a writable `plugins/ReelClub/` directory and start Jellyfin. Use one installation method.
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
