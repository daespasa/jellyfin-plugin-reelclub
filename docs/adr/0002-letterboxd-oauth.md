# ADR 0002 · Let viewers choose the direction of each transfer

Accepted 2026-12-13

## Context

Jellyfin accounts share a server. A public handle does not demonstrate control of a Letterboxd account. A rating can change watch status and an imported review can disclose private content. [Letterboxd](https://api-docs.letterboxd.com/) requires authorization code grants for third-party member writes.

## Decision

Bind a short-lived single-use authorization request to the authenticated Jellyfin user and a secure browser cookie. Verify the member via /me. Store each renewable grant with AES-256-GCM using the Jellyfin ID as associated data and a deployment-managed key. Compare by TMDB and Letterboxd IDs. Repeat the comparison before a confirmed transfer. Require separate consent for text and spoiler flags. Keep the editable public handle independent.

## Consequences

The [local ledger](0001-local-reviews.md) remains usable without external access. The plugin cannot silently mirror changes, delete remote reviews or handle multiple reviews automatically. Two remote writes are not atomic. A concurrent change after the final check remains possible. Live provider approval and validation are still required. Password collection and copying browser sessions were rejected.
