import fs from "node:fs";
import path from "node:path";

/** @type {(dir: string) => Record<string, unknown> | null} */
export function readPackageJson(dir) {
	const filePath = path.join(dir, "package.json");
	if (!fs.existsSync(filePath)) return null;

	try {
		return JSON.parse(fs.readFileSync(filePath, "utf8"));
	} catch {
		return null;
	}
}

/** @type {(name: string) => string} */
export function toSessionName(name) {
	return name.replaceAll(/[.:\s/]+/gu, "-").replaceAll(/^-+|-+$/gu, "") || "flow";
}

/** @type {(root: string) => import("./types.js").RawWindow[]} */
export function defaultWindows(root) {
	const pkg = readPackageJson(root);
	const rawScripts = pkg ? pkg.scripts : undefined;
	const scripts = rawScripts && typeof rawScripts === "object" ? rawScripts : {};
	const dev = "dev" in scripts ? scripts.dev : undefined;

	/** @type {import("./types.js").RawWindow[]} */
	const windows = [];
	if (typeof dev === "string" && dev.trim() !== "") {
		windows.push({ name: "dev", command: "npm run dev" });
	}
	windows.push({ name: "nvim", command: "nvim ." }, { name: "pi", command: "pi" });

	return windows;
}

/** @type {(root: string) => import("./types.js").RawConfig} */
export function defaultConfig(root) {
	return {
		session: toSessionName(path.basename(root)),
		windows: defaultWindows(root),
	};
}
