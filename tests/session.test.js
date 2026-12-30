import { describe, expect, it } from "vitest";

import { buildPlan } from "../src/plan.js";
import { startSession, stopSession } from "../src/session.js";
import { makeFakeTmux } from "./helpers.js";

/** @type {import("../src/types.js").RawConfig} */
const config = {
	session: "demo",
	windows: [
		{ name: "editor", command: 'nvim . --cmd "echo $HOME"' },
		{
			name: "work",
			panes: [
				{ command: "npm run dev" },
				{ command: "npm test", split: "vertical", size: 40 },
			],
		},
		{ name: "shell" },
	],
};

describe("startSession population", () => {
	it("creates windows, splits panes, sends commands and attaches", () => {
		const fake = makeFakeTmux();
		const plan = buildPlan({ config, root: "/tmp" });
		const result = startSession({ tmux: fake.client, plan });

		expect(result).toEqual({ session: "demo", created: true, attached: true, exitCode: 0 });
		expect(fake.calls.filter((c) => c.method === "newWindow").map((c) => c.args[0])).toEqual([
			"work",
			"shell",
		]);

		const split = fake.calls.find((c) => c.method === "splitWindow");
		expect(split?.args[1]).toBe("vertical");
		expect(fake.calls).toContainEqual({
			method: "selectLayout",
			args: [split?.args[0], "tiled"],
		});
		expect(fake.calls).toContainEqual({
			method: "sendCommand",
			args: ["%1", 'nvim . --cmd "echo $HOME"'],
		});
		expect(fake.calls).toContainEqual({ method: "selectWindow", args: ["@1"] });
		expect(fake.calls.at(-1)).toEqual({ method: "attach", args: ["demo", false] });
	});

	it("uses switch-client when inside tmux and propagates exit code", () => {
		const fake = makeFakeTmux();
		fake.client.attach = (session, options) => {
			expect([session, options?.switchClient]).toEqual(["demo", true]);
			return 7;
		};

		const plan = buildPlan({ config, root: "/tmp" });
		const result = startSession({ tmux: fake.client, plan, switchClient: true });
		expect(result.exitCode).toBe(7);
	});
});

describe("startSession reuse and stop", () => {
	it("reuses an existing session by default and recreates it with fresh", () => {
		const fake = makeFakeTmux(["demo"]);
		const plan = buildPlan({ config, root: "/tmp" });

		const reused = startSession({ tmux: fake.client, plan });
		expect(reused.created).toBe(false);
		expect(fake.calls.some((c) => c.method === "newSession")).toBe(false);

		const fresh = startSession({ tmux: fake.client, plan, fresh: true, detached: true });
		expect(fresh).toEqual({ session: "demo", created: true, attached: false, exitCode: 0 });
		expect(fake.calls).toContainEqual({ method: "killSession", args: ["demo"] });
		expect(fake.calls.at(-1)?.method).toBe("selectWindow");
	});

	it("stopSession kills only existing sessions", () => {
		const fake = makeFakeTmux(["demo"]);
		expect(stopSession({ tmux: fake.client, session: "demo" })).toBe(true);
		expect(stopSession({ tmux: fake.client, session: "demo" })).toBe(false);
	});
});
