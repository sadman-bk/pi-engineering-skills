---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
---

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Ask each round with the `eng_grill_round` tool: one call carrying the whole frontier, each question with its title, body and recommended answer. The user answers in a dialog, and the result says which recommendations they accepted, which they answered in their own words, and which they want to discuss. Talk through each "discuss" question in chat before treating it as settled.

If the tool is missing, or reports that there is no interactive UI, write the round as text instead, formatted like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

In the text format, word each question so "yes" accepts your recommended answer. In the dialog the user accepts with a button, so state the recommendation as the answer itself, with no "Yes:" in front.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a subagent to find it, e.g. `subagent({ agent: "scout", task: "<the fact to find, and where to look>", context: "fresh", async: false })` (the `subagent` tool comes from pi-subagents; without it, look the fact up yourself); don't ask the user for anything you could look up yourself. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.
