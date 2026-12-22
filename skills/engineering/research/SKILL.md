---
name: research
description: Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
---

Spin up a **background `researcher` subagent** to do the research, so you keep working while it reads. Start it with a fresh context window.

This skill delegates with the `subagent` tool from pi-subagents. If it is missing, tell the user to run `pi install npm:pi-subagents` and stop. The `researcher` agent's web tools come from pi-web-access; if they are missing, tell the user to run `pi install npm:pi-web-access`.

Before launching, pick where the file goes: where the repo already keeps such notes, matching the existing convention, and if there is none, somewhere sensible. Pass that path as `output`, which is the one file the researcher writes, and omit `async` so it runs in the background:

```
subagent({ agent: "researcher", task: "<the question, and the job below>", output: "<notes path>.md", context: "fresh", label: "<2-4 words>" })
```

Its job:

1. Investigate the question against **primary sources** (official docs, source code, specs, first-party APIs), not a secondary write-up of them. Follow every claim back to the source that owns it.
2. Write the findings to that single Markdown file, citing each claim's source. Write nothing else.

When it finishes, tell the user where the file is.
