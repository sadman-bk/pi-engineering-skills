# Prompts and extensions alongside skills

Status: accepted. Builds on [ADR 0003](./0003-pi-native-package.md).

The package ships three pi resource types, not only skills: prompt templates in `prompts/`, and extensions in `extensions/`.

## Why

**Thin user-invoked skills become prompt templates.** `grill-me`, `grill-with-docs` and `wait-what` were one-paragraph skills with no supporting files. A pi prompt template is exactly that: a reusable prompt behind a `/name` command, with `$@` arguments and an `argument-hint`. They run as `/grill-me` instead of `/skill:grill-me`. Skills with supporting files, or that a model or subagent may load, stay skills.

**Grilling asks through an interactive dialog.** Upstream kept grilling in plain chat because a generic question picker pushes the model towards multiple-choice answers, the opposite of open questions answered in your own words. A tool built for grilling does not have that problem. `eng_grill_round` takes the whole frontier, shows each question's body with the recommended answer, and offers three replies: accept the recommendation, answer in your own words, or mark it to discuss. A round of any size fits, and the skill's rhythm (rounds over the frontier, a recommendation per question) is unchanged. When there is no UI (print mode, subagent children, the extension filtered out), the skill falls back to the plain-chat format. The tool is ours rather than a companion package, because the generic question tools cap a dialog at a few questions with fixed options.

**Handoff becomes an extension command.** A skill could only write the handoff file and tell the user what to type. `/eng-handoff` writes the file, opens a new session with `ctx.newSession`, and puts the document in its editor for review, so nothing passes through a shell or a copy-paste.

## Names

pi resolves name clashes differently per resource type:

- Two extension commands with one name both stay, renamed `/x:1` and `/x:2`, so neither answers to `/x`.
- A second extension tool with a taken name is reported as an extension error, and the first registration wins.
- Prompt templates and skills: the first one found wins, with a startup warning.

So extension commands and tools carry an `eng-` / `eng_` prefix (`/eng-handoff`, `eng_grill_round`), matching how other pi packages namespace theirs. The extension also warns at session start when another source registers one of its command names. Prompt templates keep plain names (`/grill-me`): pi resolves those visibly, and a user's own prompt of the same name can win on purpose.

## Consequences

- `package.json` lists `pi.extensions` and `pi.prompts`, and declares pi's host packages as `"*"` peer dependencies. Because the package now loads an extension, pi shows its `CHANGELOG.md` on update.
- The extensions import pi's TUI API, so a pi release can break them. Prompts and skills carry no such risk. Three things contain it: `npm run typecheck`, `npm test` (which drives the real dialog with pi-tui's own `Editor` and key parsing) and `npm run smoke` (which loads the package in a real pi and checks what it registers) run in CI, and weekly against the newest pi release, and the release job installs each new tag in pi the way a user would; the dialog catches its own errors and tells the agent to fall back to chat instead of taking the TUI down; and if the extension fails to load at all, the tool is simply missing and the `grilling` skill already falls back. The two extensions load separately, so a break in one leaves the other working.
- `.out-of-scope/native-question-tool.md` is withdrawn.
- The extensions lean on pi rather than reimplementing it: the dialog reads the user's keybindings (`tui.select.*`), reports pi as blocked on a question, passes focus to its editor, closes on an agent abort, runs one at a time (`executionMode: "sequential"`) and is callable by the model only, not from codemode (`exposure: "model-only"`). Bad input throws, so pi marks the call as an error. `/eng-handoff` takes the conversation from `buildSessionProjection()`, lists only skills the model may load, and records its model call with `pi.appendUsage`. Neither adds a `promptSnippet`: the `grilling` skill names the tool, and a snippet would cost tokens in every session.
- Repo tooling is TypeScript run by Node's type stripping (`scripts/*.ts`), type-checked with the extensions.
