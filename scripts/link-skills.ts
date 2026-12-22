// Dev-only: install this checkout into pi as a local package, so edits show up
// after `/reload` with no copy step. pi loads local packages from their path,
// and `package.json`'s `pi.skills` decides which buckets load (the promoted
// ones). To also try `in-progress/` skills, load them for one run:
//   pi --skill skills/in-progress/<name>
//
// Users install from git instead; see README.md. Remove a git install of this
// package first (`pi remove git:github.com/sadman-bk/pi-engineering-skills`):
// two copies load every skill twice, and pi keeps the first and warns.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// An absolute path, because pi resolves a relative one from the settings file instead.
execFileSync("pi", ["install", fileURLToPath(new URL("..", import.meta.url))], { stdio: "inherit" });
