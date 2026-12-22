# 3. The backend

## Context

The site stores one thing, a guest's answer to the invitation. It has to run cheaply on Cloud Run.

## Decision

- **Layout.**
  - `cmd/<binary>` reads configuration and wires the adapters.
  - `internal/entity` holds types and rules, with no I/O.
  - `internal/repository` holds the interfaces plus the `firestore` adapter.
  - `internal/service` is the HTTP layer.

  Dependencies point inward; only `cmd` knows the concrete adapters.
- **No sign-in.** Anyone with the site can answer by typing a name (RSVP-1 and RSVP-2 in `features/rsvps.feature`, [8](0008-behaviour-contract.md)). No route reads answers back; the couple read them in the Firestore console.
- **Validation lives on the entities**, and runs before every write.
- **No CORS and no rate limiting here.** Only the Worker can invoke the service ([7](0007-infrastructure.md)), and it serves the browser from the site's own origin and rate-limits at the edge ([4](0004-frontend.md)). With no per-instance state, the service scales out (`max_instances`).
- **Health.** `/health` returns `status`, `timestamp`, `environment` and `commit`. The uptime check matches the literal `"status":"ok"`, and the image's `commit` is set by `-ldflags` at build time.
- **Runtime.**
  - The `http.Server` has explicit timeouts, and drains for 8 seconds on `SIGTERM`, inside Cloud Run's 10.
  - Logs are JSON with `severity` and `message`, so Cloud Logging parses them. A failed repository call answers `500` with no detail, and its route and cause are logged.
- **Configuration** is environment variables: `PORT`, `ENVIRONMENT` and `FIRESTORE_DATABASE` (required, see [7](0007-infrastructure.md)).

## Consequences

Anything that lets someone read or change answers through the site needs sign-in first; the template's `auth` and access table are the starting point.
