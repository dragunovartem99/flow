import path from "node:path";

import { defaultConfig, toSessionName } from "./default-config.js";
import { validateConfig } from "./validate.js";

/** @type {(win: import("./types.js").RawWindow, root: string) => import("./types.js").Pane[]} */
function buildPanes(win, root) {
	const windowCwd = path.resolve(root, win.cwd ?? ".");
	const windowEnv = win.env ?? {};
	const rawPanes = win.panes ?? [{ command: win.command }];
	const panes = [];

	for (const [index, pane] of rawPanes.entries()) {
		panes.push({
			command: pane.command,
			cwd: path.resolve(windowCwd, pane.cwd ?? "."),
			env: { ...windowEnv, ...pane.env },
			split: index === 0 ? "horizontal" : (pane.split ?? "horizontal"),
			size: index > 0 ? pane.size : undefined,
		});
	}

	return panes;
}

/** @type {(win: import("./types.js").RawWindow, root: string) => import("./types.js").WindowPlan} */
function buildWindow(win, root) {
	const window = { name: win.name ?? "window", panes: buildPanes(win, root) };
	if (win.layout) return { ...window, layout: win.layout };
	return window;
}

/** @type {(options: { config?: import("./types.js").RawConfig, root: string }) => import("./types.js").SessionPlan} */
export function buildPlan({ config, root }) {
	const raw = config ?? defaultConfig(root);
	validateConfig(raw);

	const baseRoot = raw.root ? path.resolve(root, raw.root) : root;
	const session = raw.session ?? toSessionName(path.basename(baseRoot));

	return {
		session,
		root: baseRoot,
		windows: (raw.windows ?? []).map((win) => buildWindow(win, baseRoot)),
	};
}
