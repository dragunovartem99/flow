import { populateSession } from "./populate.js";

/** @type {import("./types.js").StartSessionFn} */
export const startSession = ({
	tmux,
	plan,
	fresh = false,
	detached = false,
	switchClient = false,
}) => {
	if (fresh && tmux.hasSession(plan.session)) tmux.killSession(plan.session);

	let created = false;
	if (!tmux.hasSession(plan.session)) {
		populateSession({ tmux, plan });
		created = true;
	}

	if (detached) return { session: plan.session, created, attached: false, exitCode: 0 };

	const exitCode = tmux.attach(plan.session, { switchClient });
	return { session: plan.session, created, attached: true, exitCode };
};

/** @type {import("./types.js").StopSessionFn} */
export const stopSession = ({ tmux, session }) => {
	if (!tmux.hasSession(session)) return false;
	tmux.killSession(session);
	return true;
};
