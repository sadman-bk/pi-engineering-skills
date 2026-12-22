# Renaming skills to dodge built-in or package command names

Skill names are not changed because pi, or another pi package, ships a command or skill with the same name (`prototype`, `research`, `code-review`, and so on). Requests to rename a skill, or add an alias, to avoid a collision are out of scope.

## Why this is out of scope

Packages add skills and commands all the time, and each picks its own names. Renaming every time one of them lands on a name we already use would mean chasing a moving target, and breaking every user's muscle memory and every cross-reference between skills each time.

In pi, skills run as `/skill:<name>`, which never collides with built-in commands or prompt templates (`/name`). Two skills with the same name do collide: pi keeps the first one it discovers and prints a warning at startup. The way through is to choose which one loads:

- Run `pi config` and disable the skill you don't want, or
- Narrow the other package's skills with the object form of its `packages` entry in `settings.json` (`skills` accepts `!pattern` and `-path` exclusions; see pi's Packages docs), or
- Clone this repo, rename the folder and the `name:` field in your copy, and install the local path.

The package's prompt templates (`/grill-me`, `/grill-with-docs`, `/wait-what`) follow the same rule: pi keeps the first one it finds and warns. Its extension command and tool are already namespaced (`/eng-handoff`, `eng_grill_round`, see [ADR 0004](../.agents/adr/0004-prompts-and-extensions.md)), and the extension warns at startup if another package registers the same command anyway.

If pi gives you no way to choose between two same-named skills, report that to pi.

## Prior requests (upstream)

- #423: "/code-review shadows Claude Code own review skill"
- #483: "/code-review name clash with Claude Code built-in"
- #857: "Rename the research skill to avoid conflict with Copilot's built-in /research command"
- #1019: "Shorthand `/prototype` conflicts with hidden new Claude Code built-in skill `/prototype`"
- #1037: "Skill name overlap with devin cli inbuilt commands"
