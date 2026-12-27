# wedding

Ed and Katie's wedding website, at [katieanded.com](https://katieanded.com): a React page on a Cloudflare Worker, and a small Go backend that emails RSVPs to the couple and keeps gift reservations in Firestore. Built from [webapp-template](https://github.com/edgorman/webapp-template).

## Architecture

```mermaid
flowchart LR
  browser(["Browser"])
  subgraph cloudflare["Cloudflare"]
    worker["Worker (services/frontend)<br/>the page, rate limits"]
  end
  subgraph gcp["GCP project edward-katie-wedding, holding every environment"]
    backend["Cloud Run: backend-{env}<br/>(services/backend/cmd/backend)"]
    firestore[("Firestore<br/>gifts")]
  end
  ci["GitHub Actions"]
  browser -->|"/, /api/*"| worker
  worker -->|"/api/* signed as worker-{env}"| backend
  backend --> firestore
  ci -.->|"deploy via Workload Identity"| gcp
  ci -.->|"wrangler deploy"| cloudflare
```

## What's in here

| Path | What |
| --- | --- |
| `services/frontend` | The wedding page (Vite/React) and its Worker |
| `services/backend` | Go API for RSVPs and gifts, on Cloud Run |
| `packages/api` | OpenAPI contract both services generate from |
| `infrastructure` | Terraform for the shared root, staging and prod |
| `.github` | PR checks, staging deploy on merge, release PR and promotion to prod |
| `docs/decisions` | Why things are the way they are |

Every merge to `main` deploys to staging (`dev.katieanded.com`), except the release PR, which promotes what staging already ran to production. See [getting started](docs/getting-started.md) to run it, and [`AGENTS.md`](AGENTS.md) for the rules.

## RSVPs

Each answer is emailed to the couple and not stored, so RSVPs stay closed until the mail account is set up ([getting started](docs/getting-started.md#emails)). Answers from before this change are still in the `rsvps` collection of the `prod` Firestore database.

## Gifts

Each claim is emailed to the couple with a link that releases it, and the guest is emailed a receipt. The claims are in the `gifts` collection, and the list stays closed until the mail account is set up ([getting started](docs/getting-started.md#emails)).

## Licence

The code in this repository is [MIT-licensed](LICENSE).
