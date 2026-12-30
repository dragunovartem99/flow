import { FlowError } from "./flow-error.js";

export class TmuxError extends FlowError {
	/** @param {string} message - Error message */
	constructor(message) {
		super(message);
		this.name = "TmuxError";
	}
}
