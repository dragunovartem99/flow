import { envArgs } from "./tmux-run.js";

/** @type {(run: import("./types.js").RunTmux) => Pick<import("./types.js").TmuxClient, "newSession">} */
export function createSessionOps(run) {
	return {
		newSession: ({ session, name, cwd, env }) => {
			const format = "#{session_id} #{window_id} #{pane_id}";
			const { stdout } = run([
				"new-session",
				"-d",
				"-s",
				session,
				"-n",
				name,
				"-c",
				cwd,
				...envArgs(env),
				"-P",
				"-F",
				format,
			]);
			const [sessionId, windowId, paneId] = stdout.split(/\s+/u);
			return { sessionId, windowId, paneId };
		},
	};
}
