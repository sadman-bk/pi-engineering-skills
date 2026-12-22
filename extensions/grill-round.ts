/**
 * eng_grill_round: put one grilling round (the whole frontier) to the user in a tabbed dialog.
 * Each question shows its body and the agent's recommendation; the user accepts it, answers in
 * their own words, or marks it for discussion. Adapted from pi's examples/extensions/questionnaire.ts.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Editor, type EditorTheme, Key, matchesKey, Text, visibleWidth, wrapTextWithAnsi } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import { formatAnswers, type GrillAnswer, type GrillQuestion, validateRound } from "./grill-format.ts";

const NAME = "eng_grill_round";
const DESCRIPTION =
	"Put one grilling round to the user as an interactive dialog: every frontier question with its body and your recommended answer. The user accepts the recommendation, answers in their own words, or asks to discuss. Use only when a grilling skill tells you to.";

const Params = Type.Object({
	questions: Type.Array(
		Type.Object({
			id: Type.String({ description: "Short stable id, e.g. 'storage'" }),
			title: Type.String({ description: "Question title, a few words" }),
			body: Type.String({ description: "Question body; may span paragraphs and list choices" }),
			recommendation: Type.String({ description: "Your recommended answer, stated as the answer itself (\"SQLite, one file per user\"), not as \"Yes: ...\"" }),
		}),
		{ description: "The whole frontier for this round" },
	),
});

interface RoundResult {
	questions: GrillQuestion[];
	answers: GrillAnswer[];
	cancelled: boolean;
	/** Set when the dialog threw, e.g. after a pi-tui API change; the skill then falls back to chat. */
	failed?: string;
}

const CHOICES = ["Accept recommendation", "Answer in my own words…", "Not sure yet / discuss"] as const;

function text(t: string, details?: RoundResult) {
	return { content: [{ type: "text" as const, text: t }], details };
}

export default function grillRound(pi: ExtensionAPI) {
	pi.registerTool({
		name: NAME,
		label: "Grill round",
		description: DESCRIPTION,
		parameters: Params,
		// One dialog at a time, and only the model may open it (not a codemode script).
		executionMode: "sequential",
		exposure: "model-only",

		async execute(_id, params, signal, _onUpdate, ctx) {
			if (ctx.mode !== "tui") {
				return text("No interactive UI here. Ask this round as plain chat text in the grilling skill's round format.");
			}
			const questions: GrillQuestion[] = params.questions;
			const invalid = validateRound(questions);
			if (invalid) throw new Error(invalid);

			let result: RoundResult | undefined;
			try {
				result = await ctx.ui.custom<RoundResult>((tui, theme, kb, done) => {
					let tab = 0; // questions.length is the Submit tab
					let choice = 0;
					let editing = false;
					let cached: string[] | undefined;
					let cachedWidth = 0;
					const answers = new Map<string, GrillAnswer>();
					const editorTheme: EditorTheme = {
						borderColor: (s) => theme.fg("accent", s),
						selectList: {
							selectedPrefix: (t) => theme.fg("accent", t),
							selectedText: (t) => theme.fg("accent", t),
							description: (t) => theme.fg("muted", t),
							scrollInfo: (t) => theme.fg("dim", t),
							noMatch: (t) => theme.fg("warning", t),
						},
					};
					const editor = new Editor(tui, editorTheme);
					const total = questions.length + 1;

					const refresh = () => {
						cached = undefined;
						tui.requestRender();
					};
					let closed = false;
					const onAbort = () => finish(true);
					const close = (r: Omit<RoundResult, "questions" | "answers">) => {
						if (closed) return;
						closed = true;
						signal?.removeEventListener("abort", onAbort);
						done({ questions, answers: [...answers.values()], ...r });
					};
					const finish = (cancelled: boolean) => close({ cancelled });
					const fail = (e: unknown) => close({ cancelled: false, failed: e instanceof Error ? e.message : String(e) });
					// The user's bindings, shown as pi shows them ("escape/ctrl+c").
					const keys = (...ids: Parameters<typeof kb.getKeys>[0][]) => ids.flatMap((id) => kb.getKeys(id)).join("/");
					signal?.addEventListener("abort", onAbort, { once: true });
					if (signal?.aborted) finish(true);
					const allAnswered = () => questions.every((q) => answers.has(q.id));
					const advance = () => {
						tab = Math.min(tab + 1, questions.length);
						const prev = answers.get(questions[tab]?.id ?? "");
						choice = prev ? ["accept", "own", "discuss"].indexOf(prev.kind) : 0;
						refresh();
					};

					editor.onSubmit = (value) => {
						const q = questions[tab];
						const trimmed = value.trim();
						editing = false;
						editor.setText("");
						if (q && trimmed) {
							answers.set(q.id, { id: q.id, kind: "own", text: trimmed });
							advance();
						} else refresh();
					};

					function handleInput(data: string) {
						if (editing) {
							if (kb.matches(data, "tui.select.cancel")) {
								editing = false;
								editor.setText("");
							} else editor.handleInput(data);
							refresh();
							return;
						}
						if (matchesKey(data, Key.tab) || matchesKey(data, Key.right)) {
							tab = (tab + 1) % total;
							choice = 0;
							return refresh();
						}
						if (matchesKey(data, Key.shift("tab")) || matchesKey(data, Key.left)) {
							tab = (tab - 1 + total) % total;
							choice = 0;
							return refresh();
						}
						if (kb.matches(data, "tui.select.cancel")) return finish(true);
						if (tab === questions.length) {
							// Unanswered questions are allowed: the skill re-asks them next round.
							if (kb.matches(data, "tui.select.confirm")) finish(false);
							return;
						}
						if (kb.matches(data, "tui.select.up")) {
							choice = Math.max(0, choice - 1);
							return refresh();
						}
						if (kb.matches(data, "tui.select.down")) {
							choice = Math.min(CHOICES.length - 1, choice + 1);
							return refresh();
						}
						const digit = Number.parseInt(data, 10);
						if (digit >= 1 && digit <= CHOICES.length) choice = digit - 1;
						else if (!kb.matches(data, "tui.select.confirm")) return;
						const q = questions[tab];
						if (choice === 0) answers.set(q.id, { id: q.id, kind: "accept" });
						else if (choice === 2) answers.set(q.id, { id: q.id, kind: "discuss" });
						else {
							editing = true;
							const prev = answers.get(q.id);
							editor.setText(prev?.kind === "own" ? prev.text : "");
							return refresh();
						}
						advance();
					}

					function render(width: number): string[] {
						if (cached && cachedWidth === width) return cached;
						const w = Math.max(1, width);
						const lines: string[] = [];
						const wrap = (prefix: string, s: string) => {
							const pw = visibleWidth(prefix);
							const wrapped = wrapTextWithAnsi(s, Math.max(1, w - pw));
							wrapped.forEach((l, i) => lines.push((i === 0 ? prefix : " ".repeat(pw)) + l));
						};

						lines.push(theme.fg("accent", "─".repeat(w)));
						const tabs = questions.map((q, i) => {
							const done = answers.has(q.id);
							const label = ` ${done ? "■" : "□"} Q${i + 1} `;
							return i === tab ? theme.bg("selectedBg", theme.fg("text", label)) : theme.fg(done ? "success" : "muted", label);
						});
						const submit = " ✓ Submit ";
						tabs.push(tab === questions.length ? theme.bg("selectedBg", theme.fg("text", submit)) : theme.fg("dim", submit));
						wrap(" ", tabs.join(" "));
						lines.push("");

						if (tab === questions.length) {
							wrap(" ", theme.fg("accent", theme.bold("Review this round")));
							lines.push("");
							questions.forEach((q, i) => {
								const a = answers.get(q.id);
								const summary = !a
									? theme.fg("warning", "unanswered (asked again next round)")
									: a.kind === "accept"
										? `accept: ${q.recommendation}`
										: a.kind === "own"
											? `wrote: ${a.text}`
											: "discuss";
								wrap(" ", `${theme.fg("muted", `Q${i + 1} ${q.title}: `)}${summary}`);
							});
							lines.push("");
							wrap(" ", theme.fg(allAnswered() ? "success" : "dim", `${keys("tui.select.confirm")} submit • ${keys("tui.select.cancel")} cancel`));
						} else {
							const q = questions[tab];
							wrap(" ", theme.fg("accent", theme.bold(`Q${tab + 1} - ${q.title}`)));
							lines.push("");
							for (const para of q.body.split("\n")) {
								if (para.trim()) wrap(" ", theme.fg("text", para));
								else lines.push("");
							}
							lines.push("");
							wrap(` ${theme.fg("muted", "Recommended:")} `, theme.fg("success", q.recommendation));
							lines.push("");
							CHOICES.forEach((c, i) => {
								const sel = i === choice;
								wrap(sel ? theme.fg("accent", " > ") : "   ", theme.fg(sel ? "accent" : "text", `${i + 1}. ${c}`));
							});
							if (editing) {
								lines.push("");
								wrap(" ", theme.fg("muted", "Your answer:"));
								for (const l of editor.render(Math.max(1, w - 2))) lines.push(` ${l}`);
								wrap(" ", theme.fg("dim", `${keys("tui.select.confirm")} save • ${keys("tui.select.cancel")} back`));
							} else {
								lines.push("");
								wrap(" ", theme.fg("dim", `1-3 answer • ${keys("tui.select.up", "tui.select.down")} ${keys("tui.select.confirm")} choose • tab/←→ question • ${keys("tui.select.cancel")} cancel`));
							}
						}
						lines.push(theme.fg("accent", "─".repeat(w)));
						cached = lines;
						cachedWidth = width;
						return lines;
					}

					// A throw inside the dialog would take the whole TUI down; close it and fall back instead.
					return {
						// Pass focus on, so the editor places the hardware cursor (IME candidate windows).
						set focused(v: boolean) {
							editor.focused = v;
						},
						render: (width: number) => {
							try {
								return render(width);
							} catch (e) {
								fail(e);
								return [];
							}
						},
						invalidate: () => (cached = undefined),
						handleInput: (data: string) => {
							try {
								handleInput(data);
							} catch (e) {
								fail(e);
							}
						},
					};
					}, { blocked: { kind: "question", message: "Grill round" } });
			} catch (e) {
				result = { questions, answers: [], cancelled: false, failed: e instanceof Error ? e.message : String(e) };
			}

			if (!result) return text("The dialog could not open. Ask this round as plain chat text instead.");
			if (result.failed) {
				const partial = result.answers.length ? ` Answers given before it failed:\n${formatAnswers(questions, result.answers)}` : "";
				return text(`The grill dialog failed (${result.failed}). Ask the remaining questions as plain chat text in the grilling skill's round format.${partial}`, result);
			}
			if (result.cancelled) {
				return text("The user closed the round without submitting. Ask in chat how they want to continue.", result);
			}
			return text(formatAnswers(questions, result.answers), result);
		},

		renderCall(args, theme) {
			const n = (args.questions as unknown[] | undefined)?.length ?? 0;
			return new Text(theme.fg("toolTitle", theme.bold("grill round ")) + theme.fg("muted", `${n} question${n === 1 ? "" : "s"}`), 0, 0);
		},

		renderResult(result, { expanded }, theme) {
			const d = result.details as RoundResult | undefined;
			const first = result.content[0];
			if (!d) return new Text(first?.type === "text" ? first.text : "", 0, 0);
			if (d.failed) return new Text(theme.fg("warning", `Dialog failed: ${d.failed}`), 0, 0);
			if (d.cancelled) return new Text(theme.fg("warning", "Round cancelled"), 0, 0);
			if (!expanded) return new Text(theme.fg("muted", `${d.answers.length}/${d.questions.length} answered`), 0, 0);
			return new Text(formatAnswers(d.questions, d.answers), 0, 0);
		},
	});
}
