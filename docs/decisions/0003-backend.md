# 3. The backend

## Context

The site stores guests' answers to the invitation and their claims on gifts. It has to run cheaply on Cloud Run.

## Decision

- **Layout.**
  - `cmd/<binary>` reads configuration and wires the adapters.
  - `internal/entity` holds types and rules, with no I/O.
  - `internal/repository` holds the interfaces plus the `firestore` adapter.
  - `internal/service` is the HTTP layer.

  Dependencies point inward; only `cmd` knows the concrete adapters.
- **No sign-in.** Anyone with the site can answer by typing a name (RSVP-1 and RSVP-2 in `features/rsvps.feature`, [8](0008-behaviour-contract.md)). An answer is emailed to the couple and not stored; Firestore holds only gift claims.
- **Gifts** (`features/gifts.feature`). Anyone may claim one, which reserves it, emails the couple and sends the guest a receipt; only the ids of reserved gifts are readable. The guest's address is unchecked, so the receipt repeats none of their free text. The email's link carries the claim's random token, which is all it takes to release it, and it releases only on a `POST`, so a mail scanner changes nothing. Mail goes through Gmail's SMTP with an app password from Secret Manager; until that is filled in, the list is closed.
- **Validation lives on the entities**, and runs before every write.
- **No CORS and no rate limiting here.** Only the Worker can invoke the service ([7](0007-infrastructure.md)), and it serves the browser from the site's own origin and rate-limits at the edge ([4](0004-frontend.md)). With no per-instance state, the service scales out (`max_instances`).
- **Health.** `/health` returns `status`, `timestamp`, `environment` and `commit`. The uptime check matches the literal `"status":"ok"`, and the image's `commit` is set by `-ldflags` at build time.
- **Runtime.**
  - The `http.Server` has explicit timeouts, and drains for 8 seconds on `SIGTERM`, inside Cloud Run's 10.
  - Logs are JSON with `severity` and `message`, so Cloud Logging parses them. A failed repository call answers `500` with no detail, and its route and cause are logged.
- **Configuration** is environment variables: `PORT`, `ENVIRONMENT` `FIRESTORE_DATABASE` (required, see [7](0007-infrastructure.md)), `SITE_URL` and `MAIL`.

## Consequences

Anything more that lets someone read or change what is stored needs sign-in first; the template's `auth` and access table are the starting point.
