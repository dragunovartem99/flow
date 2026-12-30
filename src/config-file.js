import fs from "node:fs";
import path from "node:path";

import { ConfigError } from "./errors/config-error.js";
import { parseJsonc } from "./jsonc.js";

export const CONFIG_FILE_NAMES = [".flow.json", "flow.config.json"];

/** @type {(filePath: string) => boolean} */
export function isFile(filePath) {
	try {
		return fs.statSync(filePath).isFile();
	} catch {
		return false;
	}
}

/** @type {(dir: string) => string | null} */
function probeDirectory(dir) {
	for (const name of CONFIG_FILE_NAMES) {
		const candidate = path.join(dir, name);
		if (isFile(candidate)) return candidate;
	}

	const pkgPath = path.join(dir, "package.json");
	if (isFile(pkgPath)) {
		try {
			const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
			if (pkg && typeof pkg === "object" && "flow" in pkg && typeof pkg.flow === "object") {
				return pkgPath;
			}
		} catch {
			// Ignore broken package.json files while walking upward.
		}
	}

	return null;
}

/** @type {(startDir: string) => string | null} */
export function findConfigFile(startDir) {
	let dir = path.resolve(startDir);

	for (;;) {
		const found = probeDirectory(dir);
		if (found) return found;

		const parent = path.dirname(dir);
		if (parent === dir) return null;
		dir = parent;
	}
}

/** @type {(filePath: string) => import("./types.js").LoadedConfig} */
export function readConfigFile(filePath) {
	const absPath = path.resolve(filePath);
	if (!isFile(absPath)) throw new ConfigError(`Config file not found: ${absPath}`);

	const content = fs.readFileSync(absPath, "utf8");
	const dir = path.dirname(absPath);

	if (path.basename(absPath) === "package.json") {
		const pkg = parseJsonc(content, absPath);
		if (!pkg || typeof pkg !== "object" || !("flow" in pkg)) {
			throw new ConfigError(`package.json has no "flow" field: ${absPath}`);
		}

		return { config: pkg.flow, root: dir, filePath: absPath };
	}

	return { config: parseJsonc(content, absPath), root: dir, filePath: absPath };
}
