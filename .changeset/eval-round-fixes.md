---
"pi-engineering-skills": patch
---

Fixes from an end-to-end run in an isolated pi:

- The grill dialog asks for the recommendation as the answer itself, so it no longer reads "Yes: ...".
- `code-review` waits for your answer when it can't find a spec, instead of skipping the Spec review on its own.
- `setup-skills` also creates the `wayfinder:` labels on GitHub, where `gh issue create --label` fails on a missing label. Its docs page no longer says it creates no labels.
