import { stringOption } from "./cli-options.js";
import { resolveSessionName } from "./config.js";
import { initProject } from "./init.js";
import { buildPlan } from "./plan.js";
import { startSession, stopSession } from "./session.js";
import { createTmux } from "./tmux.js";

/** @type {(context: import("./types.js").CommandContext) => import("./types.js").TmuxClient} */
function clientFor(context) {
	return context.tmux ?? createTmux({ env: context.env });
}

/** @type {import("./types.js").InitHandler} */
export const handleInit = (options, context) => {
	const configPath = stringOption(options.config);
	const result = initProject({ cwd: context.cwd, configPath, force: Boolean(options.force) });
	context.stderr.write(`Created ${result.filePath}\n`);
	if (result.addedScript) context.stderr.write('Added "flow" script to package.json\n');
	return 0;
};

/** @type {import("./types.js").LoadedHandler} */
export const handleKill = (loaded, context) => {
	const session = resolveSessionName(loaded.config, loaded.root);
	const killed = stopSession({ tmux: clientFor(context), session });
	context.stderr.write(
		killed ? `Killed session "${session}"\n` : `Session "${session}" is not running\n`
	);
	return 0;
};

/** @type {import("./types.js").LoadedHandler} */
export const handleConfig = (loaded, context) => {
	const plan = buildPlan({ config: loaded.config, root: loaded.root });
	context.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
	return 0;
};

/** @type {import("./types.js").UpHandler} */
export const handleUp = (loaded, options, context) => {
	const plan = buildPlan({ config: loaded.config, root: loaded.root });
	const detached = Boolean(options.detached);

	if (!loaded.filePath) {
		context.stderr.write("No config found, using default layout (run flow init to save one)\n");
	}
	if (!detached) context.stderr.write(`Opening session "${plan.session}"...\n`);

	const result = startSession({
		tmux: clientFor(context),
		plan,
		fresh: Boolean(options.fresh),
		detached,
		switchClient: Boolean(context.env.TMUX),
	});

	if (detached) {
		const state = result.created ? "Created" : "Reusing existing";
		context.stderr.write(`${state} session "${result.session}"\n`);
	}

	return result.exitCode;
};
