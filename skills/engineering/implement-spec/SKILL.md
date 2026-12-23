---
name: implement-spec
description: "Implement the result of /skill:to-spec and /skill:to-tickets in code."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/skill:setup-skills`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window (`context: "fresh"`).

This skill delegates with the `subagent` tool from pi-subagents. If it is missing, tell the user to run `pi install npm:pi-subagents` and stop.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency: omit `async`, and each finished run wakes you. Call `subagent_wait` only when the next step needs a result you don't have yet.

Run this session in the main checkout, on the integration branch. pi-subagents only makes a worktree from a **clean** source checkout, so commit or merge everything to the integration branch before launching more implementers.

## Steps

1. Read the spec and tickets to understand the task graph.

2. (optional) Use an **exploration subagent** (`scout`) to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo (e.g. under the OS temp dir), accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

   ```
   subagent({ agent: "scout", task: "<what to explore>. Save markdown notes in <notes-dir>.", context: "fresh", async: false, label: "Explore for spec" })
   ```

3. Create the integration branch. If the issue tracker closes work through PRs, or the user asks for one, open a draft PR after the first merge in step 5 (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets.

4. Use a fresh **implementer subagent** (`worker`) for each ticket, each in its own worktree on its own branch, started from the integration branch tip:

   ```
   subagent({
     agent: "worker",
     task: "<ticket pointer, spec pointer, notes-dir>",
     context: "fresh",
     worktree: true,
     options: { skill: "tdd", baseRef: "refs/heads/<integration-branch>" },
     label: "<ticket name>",
   })
   ```

   Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting;
   - uses the `tdd` skill to build the ticket;
   - commits its work on its own branch;
   - merges the integration branch tip into its own branch before reporting done, and reports its branch name

5. Once an **implementer subagent** completes, merge its branch to the integration branch with a **merger subagent**: a fresh `worker` in the main checkout (no worktree), run with `async: false`, one merge at a time.

6. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

7. Once all tickets are complete, load the `code-review` skill (read its `SKILL.md` from the available skills list) and run it on the integration branch. Fix all issues raised by the code review in a single fresh **implementer subagent**.

8. If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each ticket the way the issue tracker closes work, and report the integration branch.

9. Clean up all **implementer subagent** worktrees. pi-subagents removes a worktree once its patch is captured, but keeps the implementer's branch (named under `pi-subagents/`) while it holds commits no other branch contains: delete each of those branches once it has merged into the integration branch. Background implementers keep their worktrees (pi-subagents holds them for a later resume, and its cleanup tool reports them as unknown), so for each worktree still left (`git worktree list`): once it is clean and its branch has merged into the integration branch, remove it with `git worktree remove <path>`, then delete its branch.
