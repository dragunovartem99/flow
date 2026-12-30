import path from "node:path";

import { describe, expect, it } from "vitest";

import { ConfigError } from "../src/errors/config-error.js";
import { buildPlan } from "../src/plan.js";
import { validateConfig } from "../src/validate.js";

const root = path.resolve("/work/project");

/** @type {import("../src/types.js").RawConfig} */
const WEB_CONFIG = {
	root: "apps/web",
	session: "web",
	windows: [
		{
			name: "work",
			cwd: "src",
			env: { A: "1", B: "2" },
			layout: "main-vertical",
			panes: [
				{ command: "npm run dev" },
				{
					command: "npm test",
					split: "vertical",
					size: 30,
					cwd: "../tests",
					env: { B: "3" },
				},
			],
		},
	],
};

/** @type {[string, unknown][]} */
const INVALID_CASES = [
	["non-object", null],
	["missing windows", { session: "ok" }],
	["empty windows", { session: "ok", windows: [] }],
	["bad window name", { session: "ok", windows: [{ name: " " }] }],
	["dots in session", { session: "a.b", windows: [{ name: "w" }] }],
	["command with panes", { session: "ok", windows: [{ name: "w", command: "x", panes: [{}] }] }],
	["bad split", { session: "ok", windows: [{ name: "w", panes: [{}, { split: "grid" }] }] }],
	["bad size", { session: "ok", windows: [{ name: "w", panes: [{}, { size: 0 }] }] }],
	["bad env key", { session: "ok", windows: [{ name: "w", env: { "BAD-KEY": "1" } }] }],
	["non-string env value", { session: "ok", windows: [{ name: "w", env: { PORT: 3000 } }] }],
];

describe("buildPlan", () => {
	it("keeps legacy 0.1.x configs working", () => {
		const plan = buildPlan({
			root,
			config: {
				session: "legacy",
				windows: [{ name: "nvim", command: "nvim ." }, { name: "bash" }],
			},
		});

		expect(plan.session).toBe("legacy");
		expect(plan.windows[0].panes[0]).toMatchObject({
			command: "nvim .",
			cwd: root,
			split: "horizontal",
		});
		expect(plan.windows[1].panes[0].command).toBeUndefined();
	});

	it("resolves root/cwd, merges env and normalizes panes", () => {
		const plan = buildPlan({ root, config: WEB_CONFIG });
		const [pane0, pane1] = plan.windows[0].panes;

		expect(plan.root).toBe(path.join(root, "apps", "web"));
		expect(plan.windows[0].layout).toBe("main-vertical");
		expect(pane0.cwd).toBe(path.join(root, "apps", "web", "src"));
		expect(pane1.cwd).toBe(path.join(root, "apps", "web", "tests"));
		expect(pane1).toMatchObject({ split: "vertical", size: 30, env: { A: "1", B: "3" } });
	});
});

describe("validateConfig", () => {
	it.each(INVALID_CASES)("rejects %s with ConfigError", (_title, config) => {
		expect(() => validateConfig(config)).toThrowError(ConfigError);
	});
});
