import { check, checkPane, checkPaneFields, isObject } from "./validate-fields.js";

/** @type {(win: unknown, index: number) => void} */
function validateWindow(win, index) {
	const label = `windows[${index}]`;
	check(isObject(win), label, "must be an object");
	if (!isObject(win)) return;

	const validName = typeof win.name === "string" && win.name.trim() !== "";
	check(validName, `${label}.name`, "must be a non-empty string");

	if (win.layout !== undefined) {
		const validLayout = typeof win.layout === "string" && win.layout !== "";
		check(validLayout, `${label}.layout`, "must be a non-empty string");
	}

	if (win.panes === undefined) {
		checkPaneFields(win, label);
		return;
	}

	check(win.command === undefined, label, 'cannot combine "command" with "panes"');
	check(
		Array.isArray(win.panes) && win.panes.length > 0,
		`${label}.panes`,
		"must be non-empty array"
	);

	for (const [paneIndex, pane] of (Array.isArray(win.panes) ? win.panes : []).entries()) {
		checkPane(pane, `${label}.panes[${paneIndex}]`);
	}
}

/** @type {(rawConfig: unknown) => import("./types.js").RawConfig} */
export function validateConfig(rawConfig) {
	check(isObject(rawConfig), "config", "must be an object");
	if (!isObject(rawConfig)) return {};

	if (rawConfig.session !== undefined) {
		const session = rawConfig.session;
		check(
			typeof session === "string" && session.trim() !== "",
			"session",
			"non-empty string required"
		);
		check(
			typeof session !== "string" || !/[.:]/u.test(session),
			"session",
			'must not contain "." or ":"'
		);
	}

	if (rawConfig.root !== undefined) {
		const root = rawConfig.root;
		check(typeof root === "string" && root.trim() !== "", "root", "non-empty string required");
	}

	const { windows } = rawConfig;
	const validWindows = Array.isArray(windows) && windows.length > 0;
	check(validWindows, "windows", "must be a non-empty array");

	for (const [index, win] of (Array.isArray(windows) ? windows : []).entries()) {
		validateWindow(win, index);
	}

	/** @type {import("./types.js").RawConfig} */
	const validated = rawConfig;
	return validated;
}
