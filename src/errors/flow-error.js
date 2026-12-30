export class FlowError extends Error {
	/** @param {string} message - Error message */
	constructor(message) {
		super(message);
		this.name = "FlowError";
	}
}
