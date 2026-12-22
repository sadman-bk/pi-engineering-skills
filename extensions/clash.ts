import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

// Warn when another package registers one of our command names: pi keeps both as `/x:1` and `/x:2`
// without saying why. A duplicate tool name needs no check: pi keeps the first and reports the conflict itself.
export function warnOnClash(
	pi: ExtensionAPI,
	ctx: ExtensionContext,
	commands: string[],
): void {
	if (!ctx.hasUI) return;
	const problems: string[] = [];
	const registered = pi.getCommands();
	for (const name of commands) {
		const owners = registered.filter((c) => c.name === name || c.name.startsWith(`${name}:`));
		if (owners.length > 1) {
			problems.push(`/${name} is registered by ${owners.map((c) => c.sourceInfo.source).join(", ")}; pi renamed them ${owners.map((c) => `/${c.name}`).join(", ")}`);
		}
	}
	if (problems.length > 0) {
		ctx.ui.notify(`pi-engineering-skills: name clash. ${problems.join("; ")}. Disable one with \`pi config\`.`, "warning");
	}
}
