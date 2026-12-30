import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { buildPlan } from "../src/plan.js";
import { startSession, stopSession } from "../src/session.js";
import { createTmux } from "../src/tmux.js";
import { cleanupTempDirs, makeTempDir } from "./helpers.js";

const hasTmux = spawnSync("tmux", ["-V"]).status === 0;
const sockets = new Set();

function testSocket() {
	const socket = `flow-test-${process.pid}-${sockets.size}`;
	sockets.add(socket);
	return socket;
}

afterEach(() => {
	for (const socket of sockets) spawnSync("tmux", ["-L", socket, "kill-server"]);
	sockets.clear();
	cleanupTempDirs();
});

/** @type {(tmux: import("../src/types.js").TmuxClient, session: string, expected: string[]) => void} */
function expectWindows(tmux, session, expected) {
	const format = "#{window_name} #{window_active}";
	const raw = tmux.run(["list-windows", "-t", `=${session}`, "-F", format]).stdout;
	expect(raw.split("\n")).toEqual(expected);
}

/** @type {(dir: string) => import("../src/types.js").SessionPlan} */
function integrationPlan(dir) {
	return buildPlan({
		root: dir,
		config: {
			session: "integ",
			windows: [
				{ name: "one", command: "printf '%s' 'a\"b $HOME' > marker-one.txt" },
				{
					name: "multi",
					cwd: "logs",
					panes: [
						{ command: "echo first > ../marker-p1.txt" },
						{ command: "echo second > ../marker-p2.txt", split: "vertical", size: 30 },
					],
				},
			],
		},
	});
}

describe.skipIf(!hasTmux)("real tmux integration (isolated socket)", () => {
	it("creates windows, splits panes and sends literal commands", async () => {
		const dir = makeTempDir();
		fs.mkdirSync(path.join(dir, "logs"));
		const tmux = createTmux({ socket: testSocket() });
		const files = ["marker-one.txt", "marker-p1.txt", "marker-p2.txt"].map((f) =>
			path.join(dir, f)
		);

		expect(startSession({ tmux, plan: integrationPlan(dir), detached: true }).created).toBe(
			true
		);
		await vi.waitFor(() => expect(files.every((f) => fs.existsSync(f))).toBe(true), {
			timeout: 12000,
		});

		expect(fs.readFileSync(files[0], "utf8")).toBe('a"b $HOME');
		expect(fs.readFileSync(files[1], "utf8").trim()).toBe("first");
		expect(fs.readFileSync(files[2], "utf8").trim()).toBe("second");
		expectWindows(tmux, "integ", ["one 1", "multi 0"]);

		const panes = tmux.run(["list-panes", "-t", "multi", "-F", "#{pane_id}"]).stdout;
		expect(panes.split("\n")).toHaveLength(2);
		expect(stopSession({ tmux, session: "integ" })).toBe(true);
		expect(tmux.hasSession("integ")).toBe(false);
	}, 30000);
});
