// Parses every SKILL.md's frontmatter with `yaml`, the parser the `skills`
// installer uses, so a skill that would be skipped on install fails here first.
import { readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";

const root = fileURLToPath(new URL("..", import.meta.url));

function* skillFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* skillFiles(path);
    else if (entry.name === "SKILL.md") yield path;
  }
}

const failures = [];

for (const file of skillFiles(join(root, "skills"))) {
  const where = relative(root, file);
  const match = readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    failures.push(`${where}: no frontmatter block`);
    continue;
  }
  const doc = parseDocument(match[1], { strict: true, uniqueKeys: true });
  if (doc.errors.length > 0) {
    failures.push(`${where}: ${doc.errors[0].message.split("\n")[0]}`);
    continue;
  }
  const data = doc.toJS();
  for (const key of ["name", "description"]) {
    if (typeof data?.[key] !== "string" || data[key].trim() === "") {
      failures.push(`${where}: missing \`${key}\``);
    }
  }
  // pi's naming rules (docs/skills.md); a name matching its folder stays portable.
  const name = String(data?.name ?? "");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
    failures.push(`${where}: name \`${name}\` breaks pi's naming rules`);
  }
  if (name !== basename(dirname(file))) {
    failures.push(`${where}: name \`${name}\` differs from its folder`);
  }
  if (String(data?.description ?? "").length > 1024) {
    failures.push(`${where}: description over 1024 characters`);
  }
  // pi has no Skill tool: skills load by reading SKILL.md (see .agents/invocation.md).
  if (/Skill tool/.test(readFileSync(file, "utf8"))) {
    failures.push(`${where}: says "Skill tool"; write "Load the \`<name>\` skill"`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(
    `\n${failures.length} SKILL.md check error(s). For a parse error, quote any value containing ": " or starting with a YAML indicator character.`,
  );
  process.exit(1);
}
console.log("Every SKILL.md passes.");
