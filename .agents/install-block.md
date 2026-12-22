# The canonical install block

One install story, one wording. `README.md`, `.changeset/*`, and anything else that tells a user how to install must say **this** and nothing else. Change it here first, then propagate.

The package ships through git. pi reconciles a git package on `pi update --extensions`, and shows the package changelog when `package.json`'s `version` increases, so users see a release once the "chore: version skills" PR merges and the tag lands. The `pi.skills` manifest in `package.json` loads only the promoted buckets (`engineering/`, `productivity/`), so `misc/`, `in-progress/`, and `deprecated/` never install.

`pi-subagents` is a separate package, not a dependency: pi identifies packages by name, and a bundled copy would fight the user's own install. Every delegating skill checks for the `subagent` tool and repeats the install line when it is missing.

<canonical-block name="pi">

```bash
pi install git:github.com/sadman-bk/pi-engineering-skills
pi install npm:pi-subagents
```

Run `/reload` in an open session, or start a new one. `pi update --extensions` pulls new releases. Add `-l` to install for the current project only.

</canonical-block>

Use the pinned form wherever a reproducible install matters (CI, a team's `.pi/settings.json`): a git tag or commit is pinned, and `pi update --extensions` reconciles the checkout without moving it.

<canonical-block name="pi-pinned">

```bash
pi install git:github.com/sadman-bk/pi-engineering-skills@v<version>
```

</canonical-block>

To try one skill without installing the package (including an `in-progress/` skill), load it for a single run:

<canonical-block name="pi-one-skill">

```bash
pi --skill path/to/skills/<bucket>/<name>
```

</canonical-block>

Users who want an editable copy fork or clone the repo and install the local path (`pi install ./pi-engineering-skills`). pi loads a local package from its path without copying, so edits show up after `/reload`.
