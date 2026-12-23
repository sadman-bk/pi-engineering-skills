// Loads this package in the real pi (rpc mode, a throwaway agent dir, no model needed) and checks it
// registers exactly what package.json promises: the extension commands, every prompt and every
// promoted skill, with nothing from the unpromoted buckets and no load errors.
// `node scripts/smoke-load.ts` loads this checkout with `-e`; `--install <source>` first runs
// `pi install <source>` (a release tag, say) the way a user would, then loads that install.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const pi = join(root, "node_modules", ".bin", "pi");

const expected = new Set(["eng-handoff"]);
for (const f of readdirSync(join(root, "prompts"))) if (f.endsWith(".md")) expected.add(f.slice(0, -3));
for (const bucket of ["engineering", "productivity"]) {
  for (const d of readdirSync(join(root, "skills", bucket))) {
    if (existsSync(join(root, "skills", bucket, d, "SKILL.md"))) expected.add(`skill:${d}`);
  }
}

const agentDir = mkdtempSync(join(tmpdir(), "smoke-agent-"));
const env = { ...process.env, PI_CODING_AGENT_DIR: agentDir };
const source = process.argv[process.argv.indexOf("--install") + 1];
const installing = process.argv.includes("--install");
if (installing) {
  const install = spawnSync(pi, ["install", source], { env, encoding: "utf8", stdio: ["ignore", "inherit", "inherit"] });
  if (install.status !== 0) process.exit(install.status ?? 1);
}

const run = spawnSync(pi, [...(installing ? [] : ["-e", root]), "--mode", "rpc", "--no-session"], {
  cwd: mkdtempSync(join(tmpdir(), "smoke-cwd-")),
  env,
  input: '{"type":"get_commands"}\n',
  encoding: "utf8",
  timeout: 60_000,
});

const failures: string[] = [];
if (run.error) failures.push(`pi did not run: ${run.error.message}`);
// pi warns about having no model; anything mentioning an error or a failure is a load problem.
for (const line of run.stderr.split("\n")) if (/error|fail|conflict/i.test(line)) failures.push(`stderr: ${line}`);

const reply = run.stdout.split("\n").find((l) => l.includes('"command":"get_commands"'));
const commands: { name: string; sourceInfo?: { path?: string } }[] = reply ? JSON.parse(reply).data.commands : [];
if (!reply) failures.push("no get_commands response");
// Only what this package registered: pi's built-ins and the machine's own skills are someone else's.
const base = (installing ? agentDir : root).replace(/\/?$/, sep);
const actual = new Set(commands.filter((c) => c.sourceInfo?.path?.startsWith(base)).map((c) => c.name));

for (const name of expected) if (!actual.has(name)) failures.push(`missing: ${name}`);
for (const name of actual) if (!expected.has(name)) failures.push(`unexpected: ${name}`);

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`pi loaded the package: ${actual.size} commands, prompts and skills, as package.json promises.`);
