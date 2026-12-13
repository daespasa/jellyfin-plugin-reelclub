# Security

Use [private vulnerability reporting](https://github.com/daespasa/jellyfin-plugin-reelclub/security/advisories/new) for suspected security issues. Include versions, impact and reproduction steps using synthetic accounts. Omit server addresses, authorization headers, logs containing credentials and real reviews.

Use a trusted server, HTTPS for remote connections and restricted access to the data directory and backups. Reviews and profile names are stored in plaintext. Profile links are unverified. All authorized viewers can read spoiler text through the API. Review authors can withdraw their own review using an authenticated DELETE to `/ReelClub/{movieId}` after losing access.

Only install a script from a source you trust. Code loaded into Jellyfin Web runs in the signed-in browser context. Verify release checksums and back up your installation before upgrading.
