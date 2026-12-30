import path from "node:path";

import { findConfigFile, readConfigFile } from "./config-file.js";
import { defaultConfig, toSessionName } from "./default-config.js";
import { ConfigError } from "./errors/config-error.js";

/** @type {(options?: { cwd?: string, configPath?: string, session?: string }) => import("./types.js").LoadedConfig} */
export function loadConfig({ cwd = process.cwd(), configPath, session } = {}) {
	const resolvedCwd = path.resolve(cwd);
	const filePath = configPath
		? path.resolve(resolvedCwd, configPath)
		: findConfigFile(resolvedCwd);
	const loaded = filePath ? readConfigFile(filePath) : null;

	const baseConfig = loaded ? loaded.config : defaultConfig(resolvedCwd);
	const root = loaded ? loaded.root : resolvedCwd;
	const config = session === undefined ? baseConfig : { ...baseConfig, session };

	return { config, root, filePath: loaded ? loaded.filePath : null };
}

/** @type {(config: import("./types.js").RawConfig, root: string) => string} */
export function resolveSessionName(config, root) {
	if (!config || typeof config !== "object" || Array.isArray(config)) {
		throw new ConfigError("Config must be an object");
	}

	if (config.session === undefined) return toSessionName(path.basename(root));
	if (typeof config.session !== "string" || config.session.trim() === "") {
		throw new ConfigError("session: must be a non-empty string");
	}

	return config.session;
}
