# ADR 0001 · Keep reviews local and export ratings explicitly

Accepted 2026-12-13

## Context

A small household shares Jellyfin movies. Viewers want to compare reactions, control their own ratings and optionally take them to Letterboxd. [Letterboxd API access](https://letterboxd.com/api-beta/access/) requires approval.

## Decision

Use Jellyfin user claims and movie visibility for reads and writes. Allow owners to delete by movie ID even after access changes. Store one review per user and item, with a separate optional username per user. Serialize writes inside one process and replace the JSON snapshot in the same directory. Embed the panel in the DLL. Let administrators load it explicitly in Jellyfin Web.

## Alternatives

A separate database and service increase operating cost for a household. Automatic web bundle edits would require write access to the client installation. Scraping or storing third-party credentials would cross the local trust boundary.

## Consequences

The [CSV format](https://letterboxd.com/about/importing-data/) lets the viewer review matches. Account ownership is unverified. Storage grows with every review and requires a single writer process. A change of Jellyfin item ID breaks the association. Revoked authors disappear until visibility returns or their review is deleted. Data for removed users remains on disk until an administrator removes it offline.
