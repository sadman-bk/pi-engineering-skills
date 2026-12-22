// Pure helpers for the eng_grill_round tool, kept free of pi imports so `node --test` can run them.

export interface GrillQuestion {
	id: string;
	title: string;
	body: string;
	recommendation: string;
}

export type GrillAnswer =
	| { id: string; kind: "accept" }
	| { id: string; kind: "own"; text: string }
	| { id: string; kind: "discuss" };

export function formatAnswers(questions: GrillQuestion[], answers: GrillAnswer[]): string {
	const byId = new Map(answers.map((a) => [a.id, a]));
	return questions
		.map((q, i) => {
			const head = `Q${i + 1} (${q.id}) ${q.title}:`;
			const a = byId.get(q.id);
			if (!a) return `${head} not answered; ask it again next round.`;
			if (a.kind === "accept") return `${head} accepted your recommendation: ${q.recommendation}`;
			if (a.kind === "own") return `${head} answered in their own words: ${a.text}`;
			return `${head} not sure yet; discuss it with them in chat before deciding.`;
		})
		.join("\n");
}

// Returns an error message, or undefined when the round is valid.
export function validateRound(questions: GrillQuestion[]): string | undefined {
	if (questions.length === 0) return "No questions in this round.";
	const ids = new Set<string>();
	for (const q of questions) {
		if (!q.id.trim() || !q.title.trim()) return "Every question needs an id and a title.";
		if (ids.has(q.id)) return `Duplicate question id "${q.id}".`;
		ids.add(q.id);
	}
	return undefined;
}
