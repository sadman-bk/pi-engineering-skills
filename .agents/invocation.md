# Invocation, skill-to-skill calls, and subagents in pi

These skills target [pi](https://pi.dev) only. This file sets the conventions every `SKILL.md` follows so the skills use pi's own mechanics, not another harness's.

## How pi loads a skill

pi lists every model-invoked skill (name, description, path to `SKILL.md`) in the system prompt under `<available_skills>`. The model loads a skill by **reading its `SKILL.md` with the `read` tool**. There is no "Skill tool". The human forces a skill with `/skill:<name>`, and any text after the command is appended as the user's request (`/skill:to-spec the billing rework`).

## Model-invoked vs user-invoked

Every `SKILL.md` is a skill. The one axis that splits them is **invocation**, who can reach it:

- **User-invoked**: reachable **only by the human typing `/skill:<name>`**. Set `disable-model-invocation: true` in the frontmatter. pi then leaves the skill out of `<available_skills>`, so the model never sees it. The `description` is **human-facing**: a one-line summary read by a person browsing `/skill:` completions. Strip trigger lists ("Use when the user says…").
- **Model-invoked**: reachable by **model or user**. The default: omit `disable-model-invocation`. The `description` is **model-facing** and keeps rich trigger phrasing ("Use when the user wants…, mentions…, asks for…") so the model loads it unprompted. The test for whether a skill should stay model-invoked: _could the model usefully reach for this autonomously?_ (Reuse is the reason to extract a skill, not the test.)

A user-invoked skill may load model-invoked skills, but it can never reach another user-invoked skill: the model cannot see it.

The promoted bucket `README.md`s and the top-level `README.md` group entries into **User-invoked** and **Model-invoked**.

## Loading one skill from another

An operative step that needs another skill says so with this exact phrase:

> Load the `grilling` skill.

The first mention in a file may add the mechanism once, for models that need it spelled out: "Load the `grilling` skill (read its `SKILL.md` from the available skills list) and follow it." No `../other-skill/FILE.md` cross-references: shared reference docs live inside the skill that owns them, and other skills reach that material by loading the owning skill.

One skill per instruction. A step that needs two says "Load the `grilling` and `domain-modeling` skills" or two sentences, never a path list.

This only works when the named skill is **model-invoked**. When a step's precondition is a user-invoked skill (e.g. `setup-skills`), phrase it as an instruction for the human: "tell the user to run `/skill:setup-skills`".

Router prose that merely names skills for a human to pick from (`skill-router`, bucket `README.md`s) is not invoking anything, so it writes them as `/skill:<name>` commands.

## Subagents

pi core has no subagent tool. These skills require the [`pi-subagents`](https://github.com/nicobailon/pi-subagents) package (`pi install npm:pi-subagents`), which provides the `subagent` tool and its companions (`subagent_wait`, `subagent_status`, `subagent_stop`, `subagent_resume`). A skill that delegates says, once near the top:

> This skill delegates with the `subagent` tool from pi-subagents. If it is missing, tell the user to run `pi install npm:pi-subagents` and stop.

Conventions for every dispatch:

- **Fresh context, always.** Pass `context: "fresh"` explicitly. `oracle` and some user agents default to `fork`, and a fork inherits the parent conversation, which is what the subagent was meant to escape. The `task` must then be self-contained: goal, paths, context pointers, and what to return.
- **Pick the builtin agent by job**: `scout` for read-only codebase recon, `researcher` for web and docs research, `worker` for anything that edits files, `reviewer` for read-only review, `oracle` for a second opinion. Name the agent in the skill.
- **Give a child a skill** with `options: { skill: "<name>" }` (a string or an array). Children do not inherit the skills catalog by default, so "a subagent that uses `tdd`" means passing `options.skill`, not telling the child to find it.
- **Parallel** work is one call with `tasks: [...]`, not several calls.
- **Foreground vs background.** `async: false` waits and returns the result in the same turn: use it when the next step needs the output (reviews to aggregate, designs to compare). Omitting `async` runs in the background and wakes the session when done: use it for concurrent long work (implementers), and call `subagent_wait` when a later step needs a result.
- **Isolation.** A child that writes in parallel with others gets `worktree: true` (one writer per folder). `options.baseRef` picks the branch it starts from, e.g. `"refs/heads/<integration-branch>"`. The source checkout must be clean when the worktree is made.
- **Labels.** Give each child a 2–4 word `label`: it names the child's session and status row.

## Questions to the user

Grilling asks each round through the package's `eng_grill_round` tool: one call with the whole frontier, each question carrying a title, a body and the recommended answer. The `grilling` skill owns that instruction; other skills reach it by loading `grilling`, never by calling the tool themselves. When the tool is missing or reports no UI, the round falls back to the plain-chat format in `grilling`'s `SKILL.md`. Other questions a skill asks stay in plain chat, in the rhythm the skill sets.

## Prompts and extension commands

Not every user-invoked entry point is a skill (see [ADR 0004](./adr/0004-prompts-and-extensions.md)):

- A **prompt template** (`prompts/<name>.md`, run as `/<name>`) is for a short user-invoked prompt with no supporting files. Frontmatter is `description` and an optional `argument-hint`; the body ends with `$@` so arguments reach the agent. It loads skills with the same "Load the `x` skill" phrase.
- An **extension** (`extensions/*.ts`) is for behaviour prose can't do: a UI, or driving pi itself (`ctx.newSession`). Extension command and tool names carry the `eng-` / `eng_` prefix, and each extension that registers a command warns on `session_start` if another source owns the same name.

Prose names prompts as `/<name>` and the handoff command as `/eng-handoff`.

## pi-native touchpoints worth using

- **Context files**: pi reads `AGENTS.md` (and `CLAUDE.md`) from the agent directory and from the working directory up through its ancestors. Skills that write per-repo config write `AGENTS.md`.
- **Session commands** the skills may point the human at: `/new` (fresh session), `/fork` and `/tree` (branch the session), `/compact [instructions]`, `/eng-handoff [focus]`, `/reload` (after editing a skill, prompt or `AGENTS.md`).
- **Scratch files** go in the OS temp directory (`$TMPDIR`, else `/tmp`), never the workspace, unless the skill says otherwise.

## Passive vs active domain work

Merely _reading_ `GLOSSARY.md` for vocabulary is a one-line prose pointer, not the `domain-modeling` skill. Only the active build/sharpen discipline (challenge terms, edge-case scenarios, write ADRs, update `GLOSSARY.md` inline) is `domain-modeling`.
