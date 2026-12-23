Skills are organized into bucket folders under `skills/`:

- `engineering/`: daily code work
- `productivity/`: daily non-code workflow tools
- `misc/`: kept around but rarely used, not promoted
- `in-progress/`: beta: public on purpose, feedback wanted, not shipped in the package
- `deprecated/`: no longer used

This repo is a **pi-only** package. `package.json`'s `pi.skills` lists the **promoted** buckets (`skills/engineering`, `skills/productivity`), so pi ships exactly the skills in those two folders. Every promoted skill must have a reference in the top-level `README.md`. Skills in `misc/`, `in-progress/`, and `deprecated/` must not appear there. [ADR 0003](./.agents/adr/0003-pi-native-package.md) records why.

Besides skills, the package ships **prompt templates** in `prompts/` (thin user-invoked prompts, run as `/<name>`) and **extensions** in `extensions/` (the `eng_grill_round` grilling dialog and the `/eng-handoff` command), listed in `package.json`'s `pi.prompts` and `pi.extensions`. Each one gets a top-level `README.md` entry under **Commands** or **Tool**, and a docs page under `docs/<bucket>/` like a promoted skill. Extension command and tool names carry the `eng-` / `eng_` prefix; prompt names stay plain. [ADR 0004](./.agents/adr/0004-prompts-and-extensions.md) records why. Run `npm run typecheck` and `npm test` after touching `extensions/`, and `npm run smoke`, which loads the package in a real pi and checks it registers every command, prompt and promoted skill (CI runs it too, and installs each release tag the same way).

Install commands are copied verbatim from [.agents/install-block.md](./.agents/install-block.md).

Skills use pi's own mechanics, never another harness's: skills load each other by reading `SKILL.md` ("Load the `x` skill"), the human runs user-invoked skills as `/skill:<name>`, and delegation uses the `subagent` tool from `pi-subagents`. [.agents/invocation.md](./.agents/invocation.md) holds every convention. Run `npm run check-frontmatter` after touching any `SKILL.md` or prompt: it checks frontmatter parses, every prompt has a `description`, `name` matches its folder and pi's naming rules, and no skill says "Skill tool".

Each skill entry in the top-level `README.md` must link the skill name to its `SKILL.md`.

Each bucket folder has a `README.md` that lists every skill in the bucket with a one-line description, with the skill name linked to its `SKILL.md`. The promoted buckets' `README.md`s and the top-level `README.md` group entries into **User-invoked** and **Model-invoked**; non-promoted bucket `README.md`s (`misc/`, `in-progress/`) use a flat list.

Skills in `engineering/` and `productivity/` also have a human-facing docs page at `docs/<bucket>/<skill-name>.md` (the docs tree mirrors those two bucket folders under `skills/`). Links into the repo are relative. When you add, rename, or change the behaviour of a skill in `engineering/` or `productivity/`, create or re-sync its docs page following [.agents/writing-docs.md](./.agents/writing-docs.md). A finished page carries four sections: **What it does**, **When to reach for it**, **Common questions**, and **It's working if**. `writing-docs.md` holds the template, the section order, and where to hunt for the questions. Skills in the non-promoted buckets (`misc/`, `in-progress/`, `deprecated/`) get **no** docs page. The one exception is a promoted skill removed outright: its page stays, marked archived (see `writing-docs.md`).

Every `SKILL.md` is either user-invoked (`disable-model-invocation: true`, reachable only by the human as `/skill:<name>`) or model-invoked (model- or user-reachable). See [.agents/invocation.md](./.agents/invocation.md).

[`skill-router`](./skills/engineering/skill-router/SKILL.md) is the router that maps every user-reachable skill, prompt and command, and how they relate. The same trigger that re-syncs a docs page applies to it: whenever you add, rename, remove, or change how a user-reachable skill fits the flows, re-read `skill-router`'s `SKILL.md` and update it so the map stays accurate: a new skill it never mentions, or a stale one it still routes to, is a router that lies.

To try this checkout in your own pi, run `npm run link`: it installs the repo as a local pi package, so edits show up after `/reload`. If you also installed the package from git, remove that first (`pi remove git:github.com/sadman-bk/pi-engineering-skills`): both copies would load, and pi keeps only the first of each duplicate skill. Load an `in-progress/` skill for one run with `pi --skill skills/in-progress/<name>`.

No em-dashes anywhere in this repo's prose (`SKILL.md` files, prompts, docs, `README.md`, `CHANGELOG.md`, ADRs, changesets, code comments). Where a sentence reaches for one, rewrite it instead with a comma, colon, period, parentheses, or a conjunction, whichever the sentence actually wants; never do a blind character substitution.

Every skill that dispatches a subagent passes `context: "fresh"` explicitly. Some pi-subagents agents (`oracle`, for one) and user settings (`defaultSubagentContext`) fork the parent conversation by default, and a fork inherits the parent's context, which is what the subagent was meant to escape.

## Agent skills

### Triage labels

Canonical names, unchanged. See `docs/agents/triage-labels.md`. Issues are judged against [`SCOPE.md`](./SCOPE.md).
