---
name: bg-handoff
description: Hand the current conversation off to a fresh background agent that picks up the work immediately.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

This skill delegates with the `subagent` tool from pi-subagents. If it is missing, tell the user to run `pi install npm:pi-subagents` and stop.

Write a handoff summary of the current conversation so a fresh agent can continue the work. Save it to the temporary directory of the user's OS, then launch a background agent seeded with it: `subagent({ agent: "delegate", task: "Read <summary file> and continue the work it describes.", context: "fresh", label: "<descriptive name>" })`. Omit `async` so it runs in the background. Pointing at the file keeps the task short and leaves the summary where the user can read it. It starts in the current working directory and returns immediately; the user follows it with pi-subagents' `subagent_status` and `/subagents-stop`.

Always pass `label` with a descriptive name (e.g. `label: "Fix login bug"`); it names the child's session and its status row.

Include a "suggested skills" section in the summary, naming which skills the next agent should load. The child does not see the skills catalog, so also pass those skills as `options: { skill: [...] }` on the launch.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information, since the summary becomes the agent's prompt.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the summary accordingly.
