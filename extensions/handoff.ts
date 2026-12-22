/**
 * /eng-handoff [focus]: write a handoff of the current conversation to a temp file, open a new session,
 * and leave the handoff in its editor for review before sending. The file carries it to another
 * directory, machine or colleague. Adapted from pi's examples/extensions/handoff.ts.
 */

import { type Message, uuidv7 } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { BorderedLoader, convertToLlm, serializeConversation } from "@earendil-works/pi-coding-agent";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { warnOnClash } from "./clash.ts";

const COMMAND = "eng-handoff";

const SYSTEM_PROMPT = `You write handoff documents. Given a conversation and the focus of the next session, write a document that lets a fresh agent continue the work without the old conversation.

- Include a "Suggested skills" section naming which of the available skills the next agent should load.
- Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.
- Redact any sensitive information, such as API keys, passwords, or personally identifiable information.
- Tailor the document to the focus of the next session.

Output only the document, with no preamble.`;

export default function handoff(pi: ExtensionAPI) {
	// Commands only change at startup and /reload, not on a session switch.
	pi.on("session_start", (event, ctx) => {
		if (event.reason === "startup" || event.reason === "reload") warnOnClash(pi, ctx, [COMMAND]);
	});

	pi.registerCommand(COMMAND, {
		description: "Hand the conversation off to a new session (optional: what the next session is for)",
		handler: async (args, ctx) => {
			if (ctx.mode !== "tui") return ctx.ui.notify(`/${COMMAND} needs interactive mode`, "error");
			if (!ctx.model) return ctx.ui.notify("No model selected", "error");
			// The branch as the model sees it: compaction-aware, with branch summaries and custom messages.
			const messages = ctx.sessionManager.buildSessionProjection().messages;
			if (messages.length === 0) return ctx.ui.notify("No conversation to hand off", "error");

			const focus = args.trim() || "Continue the current work.";
			// Only skills the next agent can load itself; user-invoked ones are the human's to run.
			const skills = (ctx.getSystemPromptOptions().skills ?? []).filter((s) => !s.disableModelInvocation).map((s) => s.name);
			const conversation = serializeConversation(convertToLlm(messages));
			const parentSession = ctx.sessionManager.getSessionFile();

			const doc = await ctx.ui.custom<string | null>((tui, theme, _kb, done) => {
				const loader = new BorderedLoader(tui, theme, "Writing handoff...");
				loader.onAbort = () => done(null);
				const user: Message = {
					role: "user",
					content: [
						{
							type: "text",
							text: `## Conversation\n\n${conversation}\n\n## Available skills\n\n${skills.join(", ") || "(none)"}\n\n## Focus of the next session\n\n${focus}`,
						},
					],
					timestamp: Date.now(),
				};
				ctx.modelRegistry
					.complete(ctx.model!, { systemPrompt: SYSTEM_PROMPT, messages: [user] }, { signal: loader.signal, cacheRetention: "none", sessionId: uuidv7() })
					.then((r) => {
						pi.appendUsage({ kind: "handoff", provider: r.provider, model: r.model, usage: r.usage });
						if (r.stopReason === "error") throw new Error(r.errorMessage ?? "model error");
						if (r.stopReason === "aborted") return done(null);
						const text = r.content.flatMap((c) => (c.type === "text" ? [c.text] : [])).join("\n");
						done(text.trim() ? text : null);
					})
					.catch((err) => {
						ctx.ui.notify(`/${COMMAND} failed: ${err instanceof Error ? err.message : String(err)}`, "error");
						done(null);
					});
				return loader;
			});
			if (!doc) return ctx.ui.notify("Handoff cancelled or failed", "info");

			const stamped = `Handoff written ${new Date().toString()}. Every claim below was true then but may have moved on: check any state (branches, PRs, issues) before acting on it.\n\n${doc}`;
			const file = join(tmpdir(), `handoff-${new Date().toISOString().replace(/[:.]/g, "-")}.md`);
			writeFileSync(file, stamped);
			const result = await ctx.newSession({
				parentSession,
				withSession: async (next) => {
					next.ui.setEditorText(stamped);
					next.ui.notify(`Handoff ready in the editor and saved to ${file}. Review it, then submit.`, "info");
				},
			});
			if (result.cancelled) ctx.ui.notify(`New session cancelled. The handoff is saved to ${file}.`, "info");
		},
	});
}
