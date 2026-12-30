import { ConfigError } from "./errors/config-error.js";

const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/u;

/** @type {(value: unknown) => value is Record<string, unknown>} */
export function isObject(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @type {(condition: unknown, label: string, message: string) => void} */
export function check(condition, label, message) {
	if (!condition) throw new ConfigError(`${label}: ${message}`);
}

/** @type {(value: unknown, label: string) => void} */
function checkEnv(value, label) {
	if (value === undefined) return;
	check(isObject(value), label, "must be an object of string values");
	if (!isObject(value)) return;

	for (const [key, val] of Object.entries(value)) {
		check(ENV_KEY.test(key), `${label}.${key}`, "invalid environment variable name");
		check(typeof val === "string", `${label}.${key}`, "must be a string");
	}
}

/** @type {(obj: Record<string, unknown>, label: string) => void} */
export function checkPaneFields(obj, label) {
	if (obj.command !== undefined) {
		check(typeof obj.command === "string", `${label}.command`, "must be a string");
	}

	if (obj.cwd !== undefined) {
		const valid = typeof obj.cwd === "string" && obj.cwd.trim() !== "";
		check(valid, `${label}.cwd`, "must be a non-empty string");
	}

	checkEnv(obj.env, `${label}.env`);
}

/** @type {(pane: unknown, label: string) => void} */
export function checkPane(pane, label) {
	check(isObject(pane), label, "must be an object");
	if (!isObject(pane)) return;

	checkPaneFields(pane, label);

	if (pane.split !== undefined) {
		const valid = pane.split === "horizontal" || pane.split === "vertical";
		check(
			valid,
			`${label}.split`,
			'must be "horizontal" (left/right) or "vertical" (top/bottom)'
		);
	}

	if (pane.size !== undefined) {
		const valid = typeof pane.size === "number" && pane.size > 0 && pane.size < 100;
		check(valid, `${label}.size`, "must be a percentage between 1 and 99");
	}
}
