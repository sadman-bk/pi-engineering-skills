# Skill mechanics

The skill-specific branch of [`writing-for-agents`](SKILL.md): what changes when the document is a skill (frontmatter, the invocation choice, and router skills) and how pi loads it. Everything else about writing it is the universal reference in `SKILL.md`.

## How pi loads a skill

A skill is a folder holding a `SKILL.md`: frontmatter, then the body. At startup pi adds each model-invoked skill's `name`, `description`, and path to the system prompt under `<available_skills>`; the body stays out of context. When a task matches a description, the agent reads that `SKILL.md` with the `read` tool and follows it, resolving relative links from the skill's folder. So the description is the always-loaded pointer and the body is disclosed reference behind it. Sibling files in the folder sit one rung further down, reached only when the body points at them.

The human forces any skill with `/skill:<name>`; text after the command is appended as the user's request (`/skill:teach Korean honorifics`). Run `/reload` after editing a skill mid-session.

## Frontmatter

- `name`: lowercase letters, numbers, and hyphens; no leading, trailing, or consecutive hyphens; at most 64 characters. Match the folder name.
- `description`: required, at most 1024 characters. A skill without one is not loaded at all, whichever way it is invoked.
- `disable-model-invocation: true`: the invocation switch below.

## Invocation

Two choices, trading the two loads:

- A **model-invoked** skill keeps its `description` in `<available_skills>`, so the agent can load it autonomously, and other skills can load it. You can still type `/skill:<name>`: model-invocation always _includes_ user reach; a listed description only ever adds agent discovery, never removes the human's. The description is the skill's top-level context pointer, forced to stay loaded at all times: permanent context load in exchange for discoverability. A model-invoked skill whose content is all reference is also one home for shared reference: another skill can load it, so reference needed by several skills lives in one place. Mechanics: omit `disable-model-invocation`, and write a model-facing description carrying the trigger branches (the pointer-writing rules in `SKILL.md` apply in full).
- A **user-invoked** skill keeps its description out of the agent's reach: pi leaves it out of `<available_skills>`, so only the human typing `/skill:<name>` can invoke it, and no other skill can. Zero context load, but it spends cognitive load: you are the index that must remember it exists. Mechanics: set `disable-model-invocation: true`; the `description` becomes human-facing: a one-line summary read in the `/skill:` completions, trigger lists stripped.

Pick model-invocation only when the agent must reach the skill on its own, or another skill must. If it only ever fires by hand, make it user-invoked and pay no context load.

Shared reference that two user-invoked skills both need can live in neither: with their descriptions hidden from the agent, neither can load the other. Push it to a plain file outside the skill system: external reference any skill can point at.

## Splitting by invocation

The invocation cut of splitting (the sequence cut lives in `SKILL.md`): split off a model-invoked skill when you have a distinct leading word that should trigger it on its own (a trigger word you actually use in your prompts), or another skill must reach it. You pay context load for the new always-loaded description, so that independent reach has to be worth it.

## Router skills

When user-invoked skills multiply past what you can remember, that piled-up cognitive load is cured by a **router skill**: one user-invoked skill that names the others and when to reach for each, so the human has one skill to remember instead of many. It can only hint, never fire them: user-invoked skills are hidden from the agent, so nothing but the human typing `/skill:<name>` can reach them.
