import { parseArgs } from "node:util";

import { FlowError } from "./errors/flow-error.js";

const COMMANDS = new Set(["up", "init", "kill", "config", "help"]);

/** @type {(value: string | boolean | undefined) => string | undefined} */
export function stringOption(value) {
	return typeof value === "string" ? value : undefined;
}

/** @type {(argv: string[]) => { command: string, options: Record<string, string | boolean | undefined> }} */
export function parseCliArgs(argv) {
	let parsed;

	try {
		parsed = parseArgs({
			args: argv,
			allowPositionals: true,
			strict: true,
			options: {
				config: { type: "string", short: "c" },
				session: { type: "string", short: "s" },
				fresh: { type: "boolean" },
				detached: { type: "boolean", short: "d" },
				force: { type: "boolean" },
				help: { type: "boolean", short: "h" },
				version: { type: "boolean", short: "v" },
			},
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		throw new FlowError(`${message} (run "flow --help" for usage)`);
	}

	const { positionals, values } = parsed;
	const [first, extra] = positionals;

	if (values.help) return { command: "help", options: values };
	if (values.version) return { command: "version", options: values };
	if (extra !== undefined || (first !== undefined && !COMMANDS.has(first))) {
		throw new FlowError(`Unknown command or extra argument: ${positionals.join(" ")}`);
	}

	return { command: first ?? "up", options: values };
}
