import { ConfigError } from "./errors/config-error.js";

/** @type {(text: string) => string} */
export function stripJsonComments(text) {
	let out = "";
	let inString = false;
	let escaped = false;
	let inLine = false;
	let inBlock = false;

	for (let i = 0; i < text.length; i += 1) {
		const char = text[i];
		const next = text[i + 1];

		if (inLine) {
			inLine = char !== "\n";
			out += char === "\n" ? "\n" : " ";
			continue;
		}
		if (inBlock) {
			inBlock = !(char === "*" && next === "/");
			out += inBlock && char !== "\n" ? " " : inBlock ? "\n" : "  ";
			if (!inBlock) i += 1;
			continue;
		}
		if (inString) {
			out += char;
			if (char === '"' && !escaped) inString = false;
			escaped = !escaped && char === "\\";
			continue;
		}

		if (char === '"') {
			inString = true;
			out += char;
		} else if (char === "/" && next === "/") {
			inLine = true;
			out += "  ";
			i += 1;
		} else if (char === "/" && next === "*") {
			inBlock = true;
			out += "  ";
			i += 1;
		} else out += char;
	}

	return out;
}

/** @type {(text: string, label: string) => any} */
export function parseJsonc(text, label) {
	try {
		return JSON.parse(stripJsonComments(text));
	} catch (error) {
		const detail = error instanceof Error ? error.message : String(error);
		throw new ConfigError(`Invalid JSON in ${label}: ${detail}`);
	}
}
