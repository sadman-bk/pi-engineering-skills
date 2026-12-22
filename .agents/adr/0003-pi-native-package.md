# Ship as a pi package only

Status: accepted. Supersedes [ADR 0002](./0002-ship-as-a-claude-code-plugin.md).

This fork targets [pi](https://pi.dev) and nothing else. It ships as a pi package, installed with `pi install git:github.com/<owner>/pi-engineering-skills`.

## Why

ADR 0002 could not ship a curated subset of the bucketed `skills/` tree to Codex, because Codex takes one skills path. pi's package manifest has no such limit: `package.json`'s `pi.skills` takes an array of paths, so it lists `skills/engineering` and `skills/productivity` and nothing else. `misc/`, `in-progress/`, and `deprecated/` never load, with no restructuring and no copies.

Writing for one harness also lets the skills use that harness's real mechanics instead of neutral prose that every harness interprets differently:

- Skills load other skills by reading their `SKILL.md`, which is how pi loads skills. There is no "Skill tool".
- The human runs user-invoked skills as `/skill:<name>`.
- Delegation names the `subagent` tool from `pi-subagents`, with explicit `context: "fresh"`, builtin agents, `options.skill`, and `worktree: true`. A neutral "spawn a subagent with a fresh context window" left the dispatch to chance.

## Consequences

- `.claude-plugin/`, every `agents/openai.yaml`, the skills.sh install routes, and the plugin-version sync script are removed.
- `pi-subagents` is a required companion package for the skills that delegate. It is not bundled: pi identifies packages by name, and a bundled copy would fight the user's own install. Each delegating skill checks for the tool and tells the user how to install it.
- Releases are git tags. The `version` in `package.json` is what pi compares to show a package changelog.
- Conventions live in [`.agents/invocation.md`](../invocation.md).
