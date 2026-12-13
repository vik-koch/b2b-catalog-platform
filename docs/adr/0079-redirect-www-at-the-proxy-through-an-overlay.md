# 0079 — Redirect `www.` at the proxy, through an overlay a deployment opts into

**Status:** accepted · **Date:** 2026-12-13

## Context

A visitor who typed `www.` before a live shop's name met Traefik's own 404, behind its
self-signed certificate: no router matched the name, though it pointed at the VM. Not every
deployment has a `www.` name. The demo shops live on subdomains where `www.` does not resolve,
and a router for a name that does not resolve makes Traefik fail its certificate on every
start.

Compose has no conditional labels, and [deploy.sh](../../infra/deploy.sh) had one overlay slot,
`compose.override.yml`, which the Mailpit overlay already takes on dev and the demos.

Alternatives considered: a redirect at the DNS provider, which ties the shop to a provider that
offers one and keeps it out of this repo; the router in the base `compose.yml` behind an
environment variable, which Compose cannot leave out, so an empty value makes a broken rule;
and a Traefik file provider per stack, a second place for a stack's routing beside its labels.

## Decision

`compose.www.yml` adds a router for `www.$APP_DOMAIN` with a permanent redirect to the shop's
own address, path and query kept, and a certificate of its own. `deploy.sh` takes any number of
overlays, copies each under its own name and lists them, in order, in the stack's
`COMPOSE_FILE`.

## Rationale

The router stays where every other route of the stack is, in its labels, and a deployment opts
in by naming the overlay, as it does for Mailpit. `COMPOSE_FILE` in the stack's `.env` is read
by every `docker compose` command in its directory, so the backup, restore and reset scripts
see the same stack as the deploy without knowing about overlays.

## Consequences

- (+) `www.` reaches the shop over HTTPS on any deployment whose name points at the VM.
- (+) More overlays need no change to `deploy.sh`.
- (−) The deployment must know whether its `www.` resolves; naming the overlay where it does
  not leaves Traefik failing that certificate, though the shop itself is unaffected.
