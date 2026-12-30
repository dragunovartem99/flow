import fs from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { runCli } from "../src/run-cli.js";
import { cleanupTempDirs, makeFakeTmux, makeIo, makeTempDir } from "./helpers.js";

afterEach(cleanupTempDirs);

/** @type {(dir: string, argv: string[], tmuxClient?: import("../src/types.js").TmuxClient) => { code: number, out: string, err: string }} */
function runInDir(dir, argv, tmuxClient) {
	const io = makeIo();
	const code = runCli({
		argv,
		cwd: dir,
		env: {},
		stdout: io.stdout,
		stderr: io.stderr,
		tmux: tmuxClient,
	});
	return { code, out: io.out(), err: io.err() };
}

describe("runCli basic commands", () => {
	it("prints help and version", () => {
		const help = runInDir("/tmp", ["--help"]);
		expect(help.code).toBe(0);
		expect(help.out).toContain("flow — declarative tmux sessions");

		const version = runInDir("/tmp", ["--version"]);
		expect(version.code).toBe(0);
		expect(version.out.trim()).toMatch(/^\d+\.\d+\.\d+$/u);
	});

	it("init scaffolds config, adds npm script and respects --force", () => {
		const dir = makeTempDir();
		fs.writeFileSync(
			path.join(dir, "package.json"),
			'{\n  "scripts": {\n    "dev": "vite"\n  }\n}\n'
		);

		const first = runInDir(dir, ["init"]);
		expect(first.code).toBe(0);
		expect(JSON.parse(fs.readFileSync(path.join(dir, ".flow.json"), "utf8")).windows).toEqual([
			{ name: "nvim", command: "nvim ." },
			{ name: "pi", command: "pi" },
			{ name: "dev", command: "npm run dev" },
		]);

		const pkg = fs.readFileSync(path.join(dir, "package.json"), "utf8");
		expect(pkg).toContain('  "flow": "flow"');
		expect(runInDir(dir, ["init"]).code).toBe(1);
		expect(runInDir(dir, ["init", "--force"]).code).toBe(0);
	});

	it("config prints a resolved plan without touching tmux", () => {
		const dir = makeTempDir();
		fs.writeFileSync(
			path.join(dir, ".flow.json"),
			'{ "session": "plan", "windows": [{ "name": "a" }] }'
		);
		const fake = makeFakeTmux();

		const res = runInDir(dir, ["config"], fake.client);
		expect(res.code).toBe(0);
		expect(JSON.parse(res.out).session).toBe("plan");
		expect(fake.calls).toHaveLength(0);
	});
});

describe("runCli session commands and errors", () => {
	it("up --detached starts a session and kill removes it", () => {
		const dir = makeTempDir();
		const fake = makeFakeTmux();

		const up = runInDir(dir, ["up", "--detached"], fake.client);
		expect(up.code).toBe(0);
		expect(up.err).toContain("using default layout");
		expect(up.err).toContain(`Created session "${path.basename(dir)}"`);

		const kill = runInDir(dir, ["kill"], fake.client);
		expect(kill.code).toBe(0);
		expect(kill.err).toContain("Killed session");
		expect(runInDir(dir, ["kill"], fake.client).err).toContain("is not running");
	});

	it("returns exit code 1 with a readable message on invalid input", () => {
		const badFlag = runInDir("/tmp", ["--unknown"]);
		expect(badFlag.code).toBe(1);
		expect(badFlag.err).toContain("flow:");

		const dir = makeTempDir();
		fs.writeFileSync(
			path.join(dir, ".flow.json"),
			'{ "session": "bad.name", "windows": [{ "name": "x" }] }'
		);
		expect(runInDir(dir, ["config"]).err).toContain("must not contain");
	});
});
