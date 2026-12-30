import fs from "node:fs";

import { handleConfig, handleInit, handleKill, handleUp } from "./cli-handlers.js";
import { parseCliArgs, stringOption } from "./cli-options.js";
import { loadConfig } from "./config.js";
import { FlowError } from "./errors/flow-error.js";
import { HELP_TEXT } from "./help.js";

/** @type {() => string} */
function readVersion() {
	const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
	return String(pkg.version);
}

/** @type {(input?: import("./types.js").RunCliInput) => number} */
export function runCli({
	argv = process.argv.slice(2),
	cwd = process.cwd(),
	env = process.env,
	stdout = process.stdout,
	stderr = process.stderr,
	tmux,
} = {}) {
	try {
		const { command, options } = parseCliArgs(argv);

		if (command === "help") {
			stdout.write(`${HELP_TEXT}\n`);
			return 0;
		}

		if (command === "version") {
			stdout.write(`${readVersion()}\n`);
			return 0;
		}

		const context = { cwd, env, stdout, stderr, tmux };
		if (command === "init") return handleInit(options, context);

		const loaded = loadConfig({
			cwd,
			configPath: stringOption(options.config),
			session: stringOption(options.session),
		});

		if (command === "config") return handleConfig(loaded, context);
		if (command === "kill") return handleKill(loaded, context);
		return handleUp(loaded, options, context);
	} catch (error) {
		if (error instanceof FlowError) {
			stderr.write(`flow: ${error.message}\n`);
			return 1;
		}

		stderr.write(
			`${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`
		);
		return 1;
	}
}
