import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** @type {string[]} */
const tempDirs = [];

/** @type {() => string} */
export function makeTempDir() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flow-test-"));
	tempDirs.push(dir);
	return dir;
}

/** @type {() => void} */
export function cleanupTempDirs() {
	for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
}

/** @type {() => { stdout: import("../src/types.js").Writer, stderr: import("../src/types.js").Writer, out: () => string, err: () => string }} */
export function makeIo() {
	let outText = "";
	let errText = "";
	return {
		stdout: {
			write: (chunk) => {
				outText += chunk;
				return true;
			},
		},
		stderr: {
			write: (chunk) => {
				errText += chunk;
				return true;
			},
		},
		out: () => outText,
		err: () => errText,
	};
}

/** @type {(existing?: string[]) => { client: import("../src/types.js").TmuxClient, calls: { method: string, args: unknown[] }[], sessions: Set<string> }} */
export function makeFakeTmux(existing = []) {
	/** @type {{ method: string, args: unknown[] }[]} */
	const calls = [];
	const sessions = new Set(existing);
	let nextId = 10;
	/** @type {(method: string, ...args: unknown[]) => void} */
	const record = (method, ...args) => {
		calls.push({ method, args });
	};

	/** @type {import("../src/types.js").TmuxClient} */
	const client = {
		run: (args) => {
			record("run", args);
			return { status: 0, stdout: "" };
		},
		hasSession: (session) => sessions.has(session),
		killSession: (session) => {
			record("killSession", session);
			sessions.delete(session);
		},
		newSession: ({ session, name }) => {
			record("newSession", session, name);
			sessions.add(session);
			return { sessionId: "$1", windowId: "@1", paneId: "%1" };
		},
		newWindow: ({ name }) => {
			const paneId = `%${(nextId += 1)}`;
			record("newWindow", name, paneId);
			return { windowId: `@${nextId}`, paneId };
		},
		splitWindow: ({ windowId, pane }) => {
			const paneId = `%${(nextId += 1)}`;
			record("splitWindow", windowId, pane.split, paneId);
			return paneId;
		},
		sendCommand: (paneId, command) => record("sendCommand", paneId, command),
		selectLayout: (windowId, layout) => record("selectLayout", windowId, layout),
		selectWindow: (windowId) => record("selectWindow", windowId),
		attach: (session, options) => {
			record("attach", session, options?.switchClient ?? false);
			return 0;
		},
	};

	return { client, calls, sessions };
}
