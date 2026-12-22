/**
 * /eng-handoff [focus]: write a handoff of the current conversation to a temp file, open a new session,
 * and leave the handoff in its editor for review before sending. The file carries it to another
 * directory, machine or colleague. Adapted from pi's examples/extensions/handoff.ts.
 */

import type { AgentMessage } from "@earendil-works/pi-agent-core";
import { type Message, uuidv7 } from "@earendil-works/pi-ai";
import type { ExtensionAPI, SessionEntry } from "@earendil-works/pi-coding-agent";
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

function entryToMessage(entry: SessionEntry): AgentMessage | undefined {
	if (entry.type === "message") return entry.message;
	if (entry.type === "compaction") {
		return {
			role: "compactionSummary",
			summary: entry.summary,
			tokensBefore: entry.tokensBefore,
			timestamp: new Date(entry.timestamp).getTime(),
		};
	}
	return undefined;
}

// The branch as the model sees it: after the latest compaction, its summary plus the kept entries.
function handoffMessages(branch: SessionEntry[]): AgentMessage[] {
	const at = branch.findLastIndex((e) => e.type === "compaction");
	if (at < 0) return branch.map(entryToMessage).filter((m) => m !== undefined);
	const compaction = branch[at];
	const kept = compaction.type === "compaction" ? branch.findIndex((e) => e.id === compaction.firstKeptEntryId) : -1;
	return [compaction, ...(kept >= 0 ? branch.slice(kept, at) : []), ...branch.slice(at + 1)]
		.map(entryToMessage)
		.filter((m) => m !== undefined);
}

export default function handoff(pi: ExtensionAPI) {
	pi.on("session_start", (_event, ctx) => warnOnClash(pi, ctx, [COMMAND]));

	pi.registerCommand(COMMAND, {
		description: "Hand the conversation off to a new session (optional: what the next session is for)",
		handler: async (args, ctx) => {
			if (ctx.mode !== "tui") return ctx.ui.notify(`/${COMMAND} needs interactive mode`, "error");
			if (!ctx.model) return ctx.ui.notify("No model selected", "error");
			const messages = handoffMessages(ctx.sessionManager.getBranch());
			if (messages.length === 0) return ctx.ui.notify("No conversation to hand off", "error");

			const focus = args.trim() || "Continue the current work.";
			const skills = pi
				.getCommands()
				.filter((c) => c.source === "skill")
				.map((c) => c.name.replace(/^skill:/, ""));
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
					.then((r) =>
						done(
							r.stopReason === "aborted"
								? null
								: r.content
										.filter((c): c is { type: "text"; text: string } => c.type === "text")
										.map((c) => c.text)
										.join("\n"),
						),
					)
					.catch((err) => {
						console.error(`/${COMMAND} failed:`, err);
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
