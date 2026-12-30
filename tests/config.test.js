import fs from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { loadConfig } from "../src/config.js";
import { ConfigError } from "../src/errors/config-error.js";
import { cleanupTempDirs, makeTempDir } from "./helpers.js";

afterEach(cleanupTempDirs);

describe("loadConfig file discovery", () => {
	it("finds .flow.json upward and keeps root at the config directory", () => {
		const root = makeTempDir();
		const nested = path.join(root, "packages", "web");
		fs.mkdirSync(nested, { recursive: true });
		fs.writeFileSync(
			path.join(root, ".flow.json"),
			'{ "session": "root-sess", "windows": [{ "name": "a" }] }'
		);

		const loaded = loadConfig({ cwd: nested });
		expect(loaded.filePath).toBe(path.join(root, ".flow.json"));
		expect(loaded.root).toBe(root);
		expect(loaded.config.session).toBe("root-sess");
	});

	it("supports flow.config.json and package.json#flow", () => {
		const dir = makeTempDir();
		fs.writeFileSync(
			path.join(dir, "flow.config.json"),
			'{ "session": "fc", "windows": [{ "name": "w" }] }'
		);
		expect(loadConfig({ cwd: dir }).config.session).toBe("fc");

		const pkgDir = makeTempDir();
		fs.writeFileSync(
			path.join(pkgDir, "package.json"),
			JSON.stringify({ flow: { session: "from-pkg", windows: [{ name: "w" }] } })
		);
		const loaded = loadConfig({ cwd: pkgDir });
		expect(loaded.config.session).toBe("from-pkg");
		expect(loaded.filePath).toBe(path.join(pkgDir, "package.json"));
	});
});

describe("loadConfig overrides and defaults", () => {
	it("prefers explicit configPath and throws for a missing one", () => {
		const dir = makeTempDir();
		fs.writeFileSync(
			path.join(dir, ".flow.json"),
			'{ "session": "default", "windows": [{ "name": "w" }] }'
		);
		fs.writeFileSync(
			path.join(dir, "custom.json"),
			'{ "session": "custom", "windows": [{ "name": "w" }] }'
		);

		expect(loadConfig({ cwd: dir, configPath: "custom.json" }).config.session).toBe("custom");
		expect(() => loadConfig({ cwd: dir, configPath: "missing.json" })).toThrowError(
			ConfigError
		);
	});

	it("falls back to defaults without a config file and supports session override", () => {
		const dir = path.join(makeTempDir(), "my.project");
		fs.mkdirSync(dir);
		fs.writeFileSync(
			path.join(dir, "package.json"),
			JSON.stringify({ scripts: { dev: "vite" } })
		);

		const loaded = loadConfig({ cwd: dir });
		expect(loaded.filePath).toBeNull();
		expect(loaded.config.session).toBe("my-project");
		expect(loaded.config.windows?.map((w) => w.name)).toEqual(["nvim", "pi", "dev"]);
		expect(loadConfig({ cwd: dir, session: "override" }).config.session).toBe("override");
	});

	it("omits the dev window by default when package.json has no dev script", () => {
		const dir = makeTempDir();
		fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ scripts: {} }));

		const loaded = loadConfig({ cwd: dir });
		expect(loaded.config.windows).toEqual([
			{ name: "nvim", command: "nvim ." },
			{ name: "pi", command: "pi" },
		]);
	});
});
