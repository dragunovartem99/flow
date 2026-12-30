import { createSessionOps } from "./tmux-ops.js";
import { createRunner } from "./tmux-run.js";
import { createWindowOps } from "./tmux-windows.js";

/** @type {(options?: import("./types.js").TmuxOptions) => import("./types.js").TmuxClient} */
export function createTmux({ socket, env } = {}) {
	const run = createRunner({ socket, env });

	return {
		run,
		...createSessionOps(run),
		...createWindowOps(run),

		hasSession: (session) => {
			return run(["has-session", "-t", `=${session}`], { allowFailure: true }).status === 0;
		},

		killSession: (session) => {
			run(["kill-session", "-t", `=${session}`]);
		},

		sendCommand: (paneId, command) => {
			if (command === undefined || command.trim() === "") return;
			run(["send-keys", "-t", paneId, "-l", "--", command]);
			run(["send-keys", "-t", paneId, "Enter"]);
		},

		selectLayout: (windowId, layout) => {
			run(["select-layout", "-t", windowId, layout]);
		},

		selectWindow: (windowId) => {
			run(["select-window", "-t", windowId]);
		},

		attach: (session, { switchClient = false } = {}) => {
			const command = switchClient ? "switch-client" : "attach-session";
			return run([command, "-t", `=${session}`], { inherit: true, allowFailure: true })
				.status;
		},
	};
}
