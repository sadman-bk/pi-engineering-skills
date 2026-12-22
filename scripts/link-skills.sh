#!/usr/bin/env bash
set -euo pipefail

# Dev-only: install this checkout into pi as a local package, so edits show up
# after `/reload` with no copy step. pi loads local packages from their path,
# and `package.json`'s `pi.skills` decides which buckets load (the promoted
# ones). To also try `in-progress/` skills, load them for one run:
#   pi --skill skills/in-progress/<name>
#
# Users install from git instead; see README.md.

REPO="$(cd "$(dirname "$0")/.." && pwd)"
pi install "$REPO"
