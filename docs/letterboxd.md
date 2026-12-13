# Letterboxd connection · 0.2 preview

This integration uses the [official API](https://api-docs.letterboxd.com/). It has been exercised against a simulated provider. A live exchange is pending [approval from Letterboxd](https://letterboxd.com/api-beta/access/). Without a registered client, local ratings, public profile links and CSV export remain available.

## Server setup

Use a trusted installation with a stable HTTPS origin. Register the exact callback, including any Jellyfin base path, for example `https://media.example.org/jellyfin/ReelClub/oauth/callback`. Exclude callback query strings from proxy and application logs. Serve Jellyfin Web and the API from the same origin. Allow the proxy to forward the secure binding cookie and the callback query.

Supply these variables to the Jellyfin process through your deployment's secret management. Restart Jellyfin after changing them.

| Variable | Value |
| --- | --- |
| REELCLUB_CLIENT_ID | Registered client identifier |
| REELCLUB_CLIENT_SECRET | Confidential client secret for this installation |
| REELCLUB_REDIRECT_URI | Registered absolute HTTPS callback |
| REELCLUB_STORAGE_KEY | Base64 encoding of 32 independently generated random bytes. Generate and retain this in your secret manager. |

Do not distribute credentials with the DLL. Keep the storage key separate from the data directory. A missing or malformed setting disables the integration. Losing or rotating the storage key requires each user to reconnect. Other code running in the Jellyfin process is trusted. Use a separate server for untrusted plugins.

## Each viewer

1. Open a movie in the same HTTPS browser as Jellyfin. Save any local edits first.
2. Expand **Letterboxd**, select **Conectar mi cuenta** and follow **Autorizar en Letterboxd**. Use the same browser and browser profile throughout. The request expires after five minutes. Return and select **Comprobar conexión**.
3. Check the authenticated username. The optional public link is separate. Connecting an account does not publish its handle.
4. Use **Comparar notas** for a film with a TMDB ID. Choose **Enviar a Letterboxd** or **Traer a Jellyfin** and confirm. Sending a rating marks that film as watched on Letterboxd. Imported ratings are visible under your Jellyfin name to viewers with library access.
5. To transfer review text, opt in before comparing. The spoiler flag travels with it. An import can disclose a private review to other viewers. An export creates or updates a review under your Letterboxd privacy settings. Plain text conversion can lose formatting. Multiple reviews, locked spoilers, moderated entries and oversized imports require manual handling.
6. **Desconectar** removes the local encrypted grant. Revoke the application's permission on Letterboxd as well. Removing a local review or clearing the public handle does not delete remote data.

Transfers are per film and user initiated. There is no background mirroring, playback tracking, bulk import or deletion propagation. If anything changes after comparison, compare again. Rating and review writes are separate requests. A network failure can leave only the rating updated. Refresh and check Letterboxd before trying again, especially after creating a review.

## Live acceptance checklist

On an approved integration with consenting test accounts, verify the registered callback, identity, token renewal, a half-star rating in both directions, privacy, existing review edits and disconnection. Confirm the provider still supports the deprecated film relationship read route. Do not rely on the preview for unattended sync.
