---
"pi-engineering-skills": major
---

The skills now target pi only and install as a pi package: `pi install git:github.com/sadman-bk/pi-engineering-skills`. `package.json`'s `pi.skills` ships the `engineering/` and `productivity/` buckets. Skills load each other by reading `SKILL.md`, user-invoked skills run as `/skill:<name>`, and every delegating skill uses the `subagent` tool from `pi-subagents` (now a required companion package). `ask-matt` is now `skill-router`, `setup-matt-pocock-skills` is now `setup-skills`, and `claude-handoff` (in progress) is now `bg-handoff`. The Claude Code plugin, Codex `agents/openai.yaml` files, skills.sh routes and `git-guardrails-claude-code` are removed.
