# Getting started

## Run it locally

You need [proto](https://moonrepo.dev/proto) and the [gcloud CLI](https://cloud.google.com/sdk/docs/install) with Java 21 or later, for the Firestore emulator.

```sh
export MOON_BUILTIN_REGISTRY_NAMESPACE=titon PROTO_BUILTIN_REGISTRY_NAMESPACE=titon
proto install       # the pinned Go, Node, Terraform and moon
moon run :dev       # Firestore emulator, backend on :8080, frontend on :5173
```

The `export` is needed until moon looks for its plugins at [their new address](https://moonrepo.dev/blog/titon-github-rename) by default.

Open <http://localhost:5173>. Answers you send are kept in the emulator and are gone when you stop it.

## Bootstrap

Only needed once, for a new GCP project. You need `gh`, `gcloud`, `terraform`, `jq` and `make`, signed in with `gh auth login`, `gcloud auth login` and `gcloud auth application-default login`, then:

```sh
./infrastructure/bootstrap.sh
```

It asks for the names, and links to the two credentials it needs, a GitHub token and a Cloudflare API token, which it keeps in Secret Manager ([7](decisions/0007-infrastructure.md)).

The GitHub apps [Settings](https://github.com/apps/settings), [Renovate](https://github.com/apps/renovate) and [Renovate Approve](https://github.com/apps/renovate-approve) protect `main` and keep dependencies current.

## Ship to production

Merging to `main` keeps staging current and keeps a release PR open. Merging that PR promotes the same image and bundle to production ([6](decisions/0006-releases-and-deploys.md)). A PR that changes infrastructure holds the `infrastructure / applied` check until an admin comments `/apply` ([5](decisions/0005-ci.md)).

## Emails

RSVPs, gift claims and guests' gift receipts are mailed from the wedding's Gmail account. Once the infrastructure is applied, do this for each environment (`stag`, `prod`):

1. On that Google account, turn on 2-Step Verification, then create an [app password](https://myaccount.google.com/apppasswords).
2. Store it with the addresses to tell, typing over the examples:

   ```sh
   printf '%s' '{"address":"wedding@example.com","password":"abcdabcdabcdabcd","to":["one@example.com","two@example.com"]}' |
     gcloud secrets versions add mail-prod --data-file=- --project=edward-katie-wedding
   ```

3. Each environment reads the version pinned as `mail_secret_version` in `infrastructure/config/<env>/terraform.tfvars`, so a new version changes nothing by itself. Set it to the number the command printed, in a pull request: `/apply` moves staging to it, and the release pull request's `/apply` moves production.

`gcloud secrets versions list mail-prod --project=edward-katie-wedding` lists the numbers. Version 1 is the empty one Terraform writes, which keeps RSVPs and gifts closed, so a new environment pins 1 until it has a value. Pinning a number that doesn't exist fails the apply.
