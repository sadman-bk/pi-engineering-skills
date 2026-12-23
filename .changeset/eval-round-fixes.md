---
"pi-engineering-skills": patch
---

Fixes from an end-to-end run in an isolated pi:

- The grill dialog and the `grilling` skill ask for the recommendation as the answer itself, so it no longer reads "Yes: ...".
- `code-review` waits for your answer when it can't find a spec, instead of skipping the Spec review on its own.
- `setup-skills` also creates the `wayfinder:` labels on GitHub, where `gh issue create --label` fails on a missing label. Its docs page no longer says it creates no labels.
- The local-markdown tracker doc says how to close a ticket (`Status: closed` plus a comment), so `implement-spec` and `triage` no longer guess.
- `implement-spec` removes the worktrees that background implementers leave behind (pi-subagents keeps them for resume, and its cleanup tool reports them as unknown).
