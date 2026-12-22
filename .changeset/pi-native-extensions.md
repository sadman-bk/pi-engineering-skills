---
"pi-engineering-skills": patch
---

The grill dialog follows your pi keybindings and shows them in its hints (so `ctrl+c` cancels too), closes when the agent is aborted, redraws correctly on resize, and shows a compact result line (expand it with `ctrl+o`). Codemode scripts can no longer open it. `/eng-handoff` keeps branch summaries in the handoff, suggests only skills the next agent can load, reports a failed model call instead of printing over the screen, and counts its cost in the session usage. Repo scripts are now TypeScript; `npm run link` replaces `scripts/link-skills.sh`. The install docs now say `pi update --extensions`: plain `pi update` updates only pi itself.
