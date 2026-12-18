# 0080 — Deploy the public prod from `main` by hand, all from the one ref

**Status:** accepted · **Date:** 2026-12-18

## Context

The public prod is the English demo shop. A release tag deploys it, and so does a run of
_Deploy prod_ by hand from a tag. A change to its config, its texts or its seed bundle, such
as where the demo notice links, therefore waited for a release, though nothing in the image
changed.

Alternatives considered: a patch release for each such change, which spends a version on
something no operator of the platform needs; and the latest release's images with `main`'s
config and seed bundle, which the strict deployment config schema refuses as soon as `main`
carries a key the released image does not know, and which leaves the seeder and the schema it
loads into out of step.

## Decision

_Deploy prod_ also runs from `main`. It then deploys `main`'s `sha-` images, built and tested
by `ci.yml`, with the config, seed bundle and seeder of the same commit. The `prod` environment
allows `v*` tags and `main`, with no required reviewer.

## Rationale

Everything comes from one ref, as it does for a tag and for dev, so the image and its config
always match. The images are the ones dev already runs, so build once, promote by digest
([ADR 0007](0007-build-once-promote-multi-arch-images.md)) still holds. The public prod is a
demonstration: a few days on an unreleased build until the next tag costs nothing a visitor
would notice. A client prod deploys from the private repo and is not touched by this.

## Consequences

- (+) A changed text, config or seed bundle reaches the English shop in one run, and the same
  run with _Reset to seed_ resets it.
- (−) Between such a run and the next release, prod runs code no release names, and its
  release notes do not describe it.
- (−) A run from `main` waits for `ci.yml` to finish on that commit; until it has pushed the
  images, the run refuses.
