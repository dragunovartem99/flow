import { describe, expect, it } from "vitest";

import { ConfigError } from "../src/errors/config-error.js";
import { parseJsonc, stripJsonComments } from "../src/jsonc.js";

describe("stripJsonComments", () => {
	it("strips line and block comments while keeping positions intact", () => {
		const input = [
			"{",
			"\t// session comment",
			'\t"session": "demo", /* inline */',
			'\t"url": "https://example.com/a//b"',
			"}",
		].join("\n");
		const output = stripJsonComments(input);

		expect(output.length).toBe(input.length);
		expect(output.split("\n").length).toBe(5);
		expect(parseJsonc(output, "test")).toEqual({
			session: "demo",
			url: "https://example.com/a//b",
		});
	});

	it("keeps comment markers and escaped quotes inside strings", () => {
		const input = String.raw`{ "note": "/* not */ // \"quote\"", "ok": true }`;
		expect(parseJsonc(input, "inline")).toEqual({ note: '/* not */ // "quote"', ok: true });
	});
});

describe("parseJsonc", () => {
	it("throws ConfigError with the file label on broken JSON", () => {
		expect(() => parseJsonc("{ broken", "/tmp/.flow.json")).toThrowError(ConfigError);
		expect(() => parseJsonc("{ broken", "/tmp/.flow.json")).toThrowError(
			/\/tmp\/\.flow\.json/u
		);
	});
});
