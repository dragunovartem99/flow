/** @type {(options: { tmux: import("./types.js").TmuxClient, window: import("./types.js").WindowPlan, windowId: string, firstPaneId: string }) => void} */
function populatePanes({ tmux, window, windowId, firstPaneId }) {
	const targets = [{ paneId: firstPaneId, command: window.panes[0].command }];

	for (const pane of window.panes.slice(1)) {
		const paneId = tmux.splitWindow({ windowId, pane });
		targets.push({ paneId, command: pane.command });
	}

	const layout = window.layout ?? (window.panes.length > 1 ? "tiled" : undefined);
	if (layout) tmux.selectLayout(windowId, layout);

	for (const target of targets) {
		tmux.sendCommand(target.paneId, target.command);
	}
}

/** @type {(options: { tmux: import("./types.js").TmuxClient, plan: import("./types.js").SessionPlan }) => { sessionId: string, windowIds: string[] }} */
export function populateSession({ tmux, plan }) {
	const [first, ...rest] = plan.windows;
	const created = tmux.newSession({
		session: plan.session,
		name: first.name,
		cwd: first.panes[0].cwd,
		env: first.panes[0].env,
	});

	populatePanes({
		tmux,
		window: first,
		windowId: created.windowId,
		firstPaneId: created.paneId,
	});

	const windowIds = [created.windowId];

	for (const win of rest) {
		const next = tmux.newWindow({
			sessionId: created.sessionId,
			name: win.name,
			cwd: win.panes[0].cwd,
			env: win.panes[0].env,
		});

		windowIds.push(next.windowId);
		populatePanes({ tmux, window: win, windowId: next.windowId, firstPaneId: next.paneId });
	}

	tmux.selectWindow(created.windowId);
	return { sessionId: created.sessionId, windowIds };
}
