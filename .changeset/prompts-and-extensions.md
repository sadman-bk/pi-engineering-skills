---
"pi-engineering-skills": major
---

Grilling asks each round in an interactive dialog (the new `eng_grill_round` tool), falling back to plain chat without a UI. `grill-me`, `grill-with-docs` and `wait-what` are now prompt templates (`/grill-me`, `/grill-with-docs`, `/wait-what`), and the `handoff` skill is replaced by the `/eng-handoff` extension command, which opens a new session with the handoff in the editor. See ADR 0004.
