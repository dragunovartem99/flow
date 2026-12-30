import { envArgs } from "./tmux-run.js";

/** @type {(run: import("./types.js").RunTmux) => Pick<import("./types.js").TmuxClient, "newWindow" | "splitWindow">} */
export function createWindowOps(run) {
	return {
		newWindow: ({ sessionId, name, cwd, env }) => {
			const { stdout } = run([
				"new-window",
				"-d",
				"-t",
				sessionId,
				"-n",
				name,
				"-c",
				cwd,
				...envArgs(env),
				"-P",
				"-F",
				"#{window_id} #{pane_id}",
			]);
			const [windowId, paneId] = stdout.split(/\s+/u);
			return { windowId, paneId };
		},

		splitWindow: ({ windowId, pane }) => {
			const flag = pane.split === "vertical" ? "-v" : "-h";
			const size = pane.size === undefined ? [] : ["-p", String(pane.size)];
			const { stdout } = run([
				"split-window",
				"-t",
				windowId,
				flag,
				...size,
				"-c",
				pane.cwd,
				...envArgs(pane.env),
				"-P",
				"-F",
				"#{pane_id}",
			]);
			return stdout;
		},
	};
}
