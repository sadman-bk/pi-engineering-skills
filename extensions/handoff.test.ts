// Runs /eng-handoff against a fake pi host, with pi's own BorderedLoader and conversation serializer.
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { test } from "node:test";
import { initTheme } from "@earendil-works/pi-coding-agent";
import handoff from "./handoff.ts";

initTheme();

const theme = { fg: (_c: string, s: string) => s, bg: (_c: string, s: string) => s, bold: (s: string) => s };
const user = { role: "user", content: [{ type: "text", text: "We picked SQLite." }], timestamp: 1 };

async function run(reply: Record<string, unknown>) {
	let command: any;
	const usage: unknown[] = [];
	handoff({ on: () => {}, registerCommand: (_n: string, c: unknown) => (command = c), appendUsage: (u: unknown) => usage.push(u) } as any);
	const notes: [string, string][] = [];
	const sessions: any[] = [];
	const ctx = {
		mode: "tui",
		model: { id: "m" },
		sessionManager: { buildSessionProjection: () => ({ messages: [user] }), getSessionFile: () => "/parent.jsonl" },
		getSystemPromptOptions: () => ({
			skills: [
				{ name: "tdd", disableModelInvocation: false },
				{ name: "setup-skills", disableModelInvocation: true },
			],
		}),
		modelRegistry: {
			complete: async (_m: unknown, req: any) => {
				const prompt = req.messages[0].content[0].text as string;
				assert.match(prompt, /We picked SQLite/);
				assert.match(prompt, /## Available skills\n\ntdd\n/);
				return { provider: "p", model: "m", usage: { input: 1 }, content: [], ...reply };
			},
		},
		ui: {
			notify: (m: string, level: string) => notes.push([m, level]),
			custom: (factory: any) =>
				new Promise((resolve) => {
					const loader = factory({ requestRender: () => {} }, theme, {}, (v: unknown) => {
						loader.dispose();
						resolve(v);
					});
				}),
		},
		newSession: async (opts: any) => {
			sessions.push(opts);
			const next = { ui: { setEditorText: (t: string) => (opts.text = t), notify: (m: string) => (opts.note = m) } };
			await opts.withSession(next);
			return { cancelled: false };
		},
	};
	await command.handler("build storage", ctx);
	return { notes, sessions, usage };
}

test("a handoff opens a new session with the document in its editor", async () => {
	const { sessions, usage } = await run({ stopReason: "stop", content: [{ type: "text", text: "# Handoff" }] });
	assert.equal(sessions.length, 1);
	assert.equal(sessions[0].parentSession, "/parent.jsonl");
	assert.match(sessions[0].text, /# Handoff$/);
	assert.deepEqual(usage, [{ kind: "handoff", provider: "p", model: "m", usage: { input: 1 } }]);
	const file = /saved to (\S+)\. /.exec(sessions[0].note)![1];
	assert.equal(readFileSync(file, "utf8"), sessions[0].text);
	rmSync(file);
});

test("a model error is reported and opens no session", async () => {
	const { notes, sessions } = await run({ stopReason: "error", errorMessage: "quota exceeded" });
	assert.equal(sessions.length, 0);
	assert.ok(notes.some(([m, l]) => l === "error" && m.includes("quota exceeded")), JSON.stringify(notes));
});
