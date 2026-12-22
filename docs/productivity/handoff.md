## What it does

`/eng-handoff` compacts the conversation you are in into a **handoff document**: one markdown file, written to your OS's temporary directory rather than into the workspace, that a fresh [agent](https://www.aihero.dev/ai-coding-dictionary/agent) can read to pick the work up. It then opens a new pi session with the document waiting in the editor, so you review it and send it yourself. It is an extension command, not a skill.

What it gives you is **portability**, not compression, so the command is narrower than it sounds. You need a file only when the work has to *travel*: to a new agent or machine, a new directory, a colleague, or a side task you want to fork off. If nothing is travelling, you do not need a handoff. Staying in the [session](https://www.aihero.dev/ai-coding-dictionary/session), `/new`, a [subagent](https://www.aihero.dev/ai-coding-dictionary/subagent) and `/compact` cover the ordinary end-of-phase case, and `/compact` covers it more often than this command does.

## When to reach for it

You invoke this by typing `/eng-handoff`; the agent can't reach for it on its own. Pass a note about what the next session is for (`/eng-handoff finish the billing migration`), and the document is written for that purpose. When it's done, you are in a new session with the document in the editor, and a notification names the file's path.

There are four triggers, and only four:

| Situation | Why a file |
| --- | --- |
| Moving to a new agent or machine | The new session cannot see the old [context](https://www.aihero.dev/ai-coding-dictionary/context) |
| Moving to a different directory or repo | A prototype directory is the common case |
| Sending the work to a colleague | They need something they can read |
| Forking a side task found mid-phase | You keep working; a second agent takes the fork |

For anything else (same machine, same directory, you are done [grilling](https://www.aihero.dev/ai-coding-dictionary/grilling) and moving to implementation), use `/compact`. [skill-router](../engineering/skill-router.md) has the ordered tree over all five options at a phase boundary.

## Branching is the use people skip

The command reads like session resumption: write a summary, end here, resume there. Read that way, it looks like a worse `/compact`, so people skip it. The fork case is the one worth knowing. Your session is saved as it was, and a second agent picks up a copy of the accumulated context. `/resume` takes you back to the original whenever you want it.

That is what the detour through [prototype](../engineering/prototype.md) uses. You are deep in a design conversation, you hit a question that only running code will settle, and you do not want to spend the thread you built on finding out. Hand off, start pi in the prototype directory with `pi @<file>`, get the answer, hand the answer back, and reference it from the original thread. The work crosses over twice, your original conversation stays live, and you re-explain nothing.

Three of the five options at a phase boundary preserve different things: `/compact` preserves your intent, `/new` preserves nothing, `/eng-handoff` preserves the work's ability to move.

## What travels, and what doesn't

The document carries the live thread (what's in flight, why, and what's next) plus a **suggested skills** section naming what the next agent should reach for. Secrets are redacted before the file is written, and the document opens with the date it was written.

It deliberately does not carry anything already written down. The document references specs, plans, ADRs, issues, commits and diffs by path or URL, and never copies them. That keeps the file small, and it keeps the settled detail in one place instead of two copies that drift apart.

## Common questions

**Handoff or compact?**
`/compact` unless something is travelling. Staying on the same task is a compact, not a handoff. When the machine and directory stay the same and you need to stay in the loop, the phase-boundary tree ends at `/compact` most days. `/eng-handoff` does not summarise better. Its advantage is that the result is a file you can carry somewhere `/compact` can't reach.

**So what's the actual difference between compact, new and handoff?**
Each one preserves something different. `/compact` summarises the older history in place and carries on from the summary, so your intent survives. `/new` starts an empty session from nothing. That is correct when everything behind you is disposable; the old session is still saved, and `/resume` gets it back if it wasn't. `/eng-handoff` writes a portable file, so the work survives the move to somewhere else. All three turn a **[primary source](https://www.aihero.dev/ai-coding-dictionary/primary-source)** (the conversation as it happened) into a **[secondary source](https://www.aihero.dev/ai-coding-dictionary/secondary-source)** (a summary of it). Continuing is the only option that doesn't, which is why you rule it out first.

**Where did my handoff file go?**
It goes to the temp directory (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows), named `handoff-<timestamp>.md`. The notification in the new session shows the full path; copy it before you move on. Temp is deliberate, because a handoff is a document in transit, not an artifact you maintain. Temp is also not durable, as the next question explains.

**My handoff vanished between sessions.**
Some environments clear temp between sessions (sandboxes and containers are the usual case), and a reboot empties `/private/tmp`. If the next session isn't starting within the hour, or is starting on another machine, copy the file somewhere durable yourself as soon as it's written. The same applies to anything the document *points at*: if a dispatch references other files in temp, the next agent can't follow it.

**How do I actually hand it to the next agent?**
In the same directory there is nothing to do: the new session already has the document in the editor, so review it and press Enter. Anywhere else (another directory, machine, or a colleague's pi), run `pi @<file> "Continue from this handoff."`: `@path` attaches the file to the first prompt. Don't paste the summary into a shell command. The shell mangles a summary that contains backticks or `$(...)` when you interpolate it into `pi "<summary>"`. The usual result is silent truncation rather than an error, so the new agent starts with an incomplete brief and nothing tells you.

**Is this the same as `/fork` or `/tree`?**
They are similar, not identical. `/fork` starts a new session from an earlier message of this one, and `/tree` branches inside the current session; both carry an exact copy of the context up to that point. This command produces a *targeted* compression aimed at a stated next task, in a file. Where a fork will do (same machine, same directory, and you want the whole history), a fork is less work. The file is the better choice when the destination is somewhere the fork can't go.

**When does something belong in `AGENTS.md` instead?**
Ask whether it's true next month. `AGENTS.md` is standing context about the project, loaded into every session whether it's relevant or not. A handoff is about one piece of work in flight and is useless once that work lands. If you keep re-explaining a fact, it belongs in `AGENTS.md`. A half-finished task belongs in a handoff.

**It captures the what, not the why.**
This is a fair criticism, and people raise it often. Two things help. Pass the argument (tell it what the next session is for), so the document keeps the reasoning that bears on *that* rather than flattening it. And watch for confident claims the session never verified, such as "X isn't built" or "Y is done". The document is dated, and it tells the next agent to check branches, PRs and issues before acting, but a belief written as a fact can still become a false premise for everything that follows. The editor is the place for that: read the document before you send it, and downgrade anything you only assumed.

**Why is it an extension command rather than a skill?**
A skill can only write the file and tell you what to type next. An extension command can open the new session itself and put the document in its editor, which removes the copy-paste step where a summary gets mangled. It still ships through the same `pi install` as everything else here. The `eng-` prefix keeps it from colliding with another package's `/handoff`; if another package registers `/eng-handoff` anyway, pi warns you at startup.

## It's working if

- The document is a small fraction of the conversation, and the specs, issues and diffs appear in it as paths and URLs rather than as copied text.
- You can read it cold, without the original session open, and know what to do next.
- The fresh agent starts working instead of asking you to re-explain the setup.
- In the fork case, your original session is unchanged when you come back to it with `/resume`.
- The suggested-skills section names the skill you'd have reached for yourself.
- Nothing in it is a key, a token, or a password.

## Where it fits

`/eng-handoff` is a **reach-for-it-anytime standalone**. It works between sessions rather than inside a build chain. It is a narrow one, and you'll use it less often than the other four options at a phase boundary. Its closest neighbour is [prototype](../engineering/prototype.md), because a prototype lives in its own directory and the round trip out and back is the move this command is for. When you're at a boundary and unsure whether to continue, start new, hand off, delegate or compact, [skill-router](../engineering/skill-router.md) has the tree that orders those five, and routes you across the rest of the set.
