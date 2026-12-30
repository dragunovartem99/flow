import { spawnSync } from "node:child_process";

import { TmuxError } from "./errors/tmux-error.js";

/** @type {(env?: import("./types.js").Env) => string[]} */
export function envArgs(env = {}) {
	return Object.entries(env).flatMap(([key, value]) => ["-e", `${key}=${value}`]);
}

/** @type {(options?: import("./types.js").TmuxOptions) => import("./types.js").RunTmux} */
export function createRunner({ socket, env } = {}) {
	return (args, { inherit = false, allowFailure = false } = {}) => {
		const prefix = socket ? ["-L", socket] : [];
		const result = spawnSync("tmux", [...prefix, ...args], {
			env,
			encoding: "utf8",
			stdio: inherit ? "inherit" : ["ignore", "pipe", "pipe"],
		});

		if (result.error) throw new TmuxError(`Could not run tmux: ${result.error.message}`);

		const status = result.status ?? 1;
		if (!allowFailure && status !== 0) {
			const detail = (result.stderr ?? "").trim();
			throw new TmuxError(`tmux ${args[0]} failed: ${detail || `exit code ${status}`}`);
		}

		const stdout = typeof result.stdout === "string" ? result.stdout.trim() : "";
		return { status, stdout };
	};
}
