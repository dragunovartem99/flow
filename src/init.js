import fs from "node:fs";
import path from "node:path";

import { isFile } from "./config-file.js";
import { defaultConfig } from "./default-config.js";
import { FlowError } from "./errors/flow-error.js";

/** @type {(dir: string) => boolean} */
function ensurePackageScript(dir) {
	const pkgPath = path.join(dir, "package.json");
	if (!isFile(pkgPath)) return false;

	const content = fs.readFileSync(pkgPath, "utf8");
	const pkg = JSON.parse(content);
	if (pkg.scripts && typeof pkg.scripts.flow === "string") return false;

	pkg.scripts = { ...pkg.scripts, flow: "flow" };
	const indent = content.match(/^(\t| +)\S/mu)?.[1] ?? "\t";
	fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, indent)}\n`);
	return true;
}

/** @type {(options?: { cwd?: string, configPath?: string, force?: boolean }) => { filePath: string, addedScript: boolean }} */
export function initProject({ cwd = process.cwd(), configPath, force = false } = {}) {
	const filePath = path.resolve(cwd, configPath ?? ".flow.json");
	if (!force && fs.existsSync(filePath)) {
		throw new FlowError(`Config already exists: ${filePath} (use --force to overwrite)`);
	}

	const root = path.dirname(filePath);
	fs.mkdirSync(root, { recursive: true });
	fs.writeFileSync(filePath, `${JSON.stringify(defaultConfig(root), null, "\t")}\n`);

	return { filePath, addedScript: ensurePackageScript(cwd) };
}
