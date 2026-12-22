import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAnswers, validateRound, type GrillQuestion } from "./grill-format.ts";

const qs: GrillQuestion[] = [
	{ id: "store", title: "Storage", body: "SQLite or JSON?", recommendation: "SQLite" },
	{ id: "auth", title: "Auth", body: "Who logs in?", recommendation: "Staff only" },
	{ id: "ui", title: "UI", body: "Web or TUI?", recommendation: "TUI" },
	{ id: "ci", title: "CI", body: "Which CI?", recommendation: "GitHub Actions" },
];

test("formats every answer kind and flags missing ones", () => {
	const out = formatAnswers(qs, [
		{ id: "store", kind: "accept" },
		{ id: "auth", kind: "own", text: "Staff and contractors" },
		{ id: "ui", kind: "discuss" },
	]).split("\n");
	assert.equal(out[0], "Q1 (store) Storage: accepted your recommendation: SQLite");
	assert.equal(out[1], "Q2 (auth) Auth: answered in their own words: Staff and contractors");
	assert.match(out[2], /not sure yet/);
	assert.match(out[3], /not answered/);
});

test("validates rounds", () => {
	assert.equal(validateRound(qs), undefined);
	assert.match(validateRound([]) ?? "", /No questions/);
	assert.match(validateRound([qs[0], qs[0]]) ?? "", /Duplicate/);
	assert.match(validateRound([{ ...qs[0], title: " " }]) ?? "", /title/);
});
