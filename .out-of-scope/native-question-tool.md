# Grilling through a structured question tool

Grilling sessions (`/skill:grilling`, `/skill:grill-me`, `/skill:grill-with-docs`, and grilling inside other skills) ask their questions as plain chat text. Requests to route them through a structured question UI (an `ask_user_question` tool from a pi package, a picker, a structured or batched questionnaire mode) are out of scope.

## Why this is out of scope

pi core ships no question tool. Several packages add one, each with its own name and shape, and most users have none. Naming one in the skill means a grilling skill that only works properly with that package installed.

The question UI also changes the grilling itself. Structured pickers push the model towards multiple-choice questions with pre-baked answers, which is the opposite of what grilling is for: open questions you answer in your own words, one branch of the decision tree at a time. Upstream tried this UI and rejected it for these skills, and the port keeps that decision.

If you prefer a structured question tool (for example one from a pi package such as `rpiv-ask-user-question`), say so in your own `AGENTS.md` ("when grilling, ask via ask_user_question"). That's a one-line, per-user preference, and it doesn't need the shared skill to know about it.

## Prior requests

- #19: "grill-me: not always using the question tool"
- #643: "Proposal: Use AskQuestion for structured input during grilling sessions"
- #840: "Use host's question tool for grilling sessions"
- #1107: "Grilling doesn't use Agent's native QA tool OOTB"
- #1152: "Proposal: experimental HTML questionnaire mode for batch grilling"
