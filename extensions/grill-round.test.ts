// Drives the real eng_grill_round dialog with pi-tui's own Editor and key parsing, so a pi-tui
// API change fails here instead of in a user's grilling session.
import assert from "node:assert/strict";
import { test } from "node:test";
import { visibleWidth } from "@earendil-works/pi-tui";
import grillRound from "./grill-round.ts";

const questions = [
	{ id: "store", title: "Storage", body: "SQLite or JSON?", recommendation: "SQLite" },
	{ id: "auth", title: "Auth", body: "Who logs in?\n\nStaff, contractors, or both.", recommendation: "Staff only" },
	{ id: "deploy", title: "Deploy", body: "Where does it run?", recommendation: "Fly.io" },
];

function loadTool() {
	let tool: any;
	grillRound({ registerTool: (t: unknown) => (tool = t) } as any);
	return tool;
}

const theme = { fg: (_c: string, s: string) => s, bg: (_c: string, s: string) => s, bold: (s: string) => s };

/** Run the tool with a fake TUI host that renders, then feeds `keys` one at a time. */
async function run(keys: string[], opts: { mode?: string; brokenTheme?: boolean } = {}) {
	const screens: string[] = [];
	const ctx = {
		mode: opts.mode ?? "tui",
		ui: {
			custom: (factory: any) =>
				new Promise((resolve) => {
					const tui = { requestRender: () => {}, terminal: { rows: 40, columns: 100 } };
					// A theme that throws stands in for a pi API that changed under the dialog.
					const t = opts.brokenTheme ? { ...theme, fg: () => { throw new Error("fg is gone"); } } : theme;
					const comp = factory(tui, t, {}, resolve);
					screens.push(comp.render(100).join("\n"));
					for (const k of keys) {
						comp.handleInput(k);
						screens.push(comp.render(100).join("\n"));
					}
				}),
		},
	};
	const res = await loadTool().execute("id", { questions }, undefined, undefined, ctx);
	return { text: res.content[0].text as string, details: res.details, screens };
}

test("accept, own words, discuss, then submit", async () => {
	// Enter accepts Q1; "2" opens the editor on Q2; type and save; "3" marks Q3 discuss; Enter submits.
	const { text, screens } = await run(["\r", "2", ..."Contractors too", "\r", "3", "\r"]);
	assert.match(screens[0], /Recommended: SQLite/);
	assert.match(screens.at(-2)!, /Review this round/);
	assert.match(text, /Q1 \(store\) Storage: accepted your recommendation: SQLite/);
	assert.match(text, /Q2 \(auth\) Auth: answered in their own words: Contractors too/);
	assert.match(text, /Q3 \(deploy\) Deploy: not sure yet/);
});

test("lines never exceed the width", async () => {
	const { screens } = await run(["2", ..."x".repeat(300), "\u001b", "\u001b"]);
	for (const s of screens) for (const l of s.split("\n")) assert.ok(visibleWidth(l) <= 100, `too wide: ${visibleWidth(l)}`);
});

test("escape cancels", async () => {
	const { text, details } = await run(["\u001b"]);
	assert.equal(details.cancelled, true);
	assert.match(text, /closed the round/);
});

test("no TUI falls back to chat", async () => {
	const { text } = await run([], { mode: "print" });
	assert.match(text, /plain chat/);
});

test("a throwing dialog closes and falls back instead of crashing", async () => {
	const { text, details } = await run([], { brokenTheme: true });
	assert.equal(details.failed, "fg is gone");
	assert.match(text, /grill dialog failed .*plain chat/s);
});
