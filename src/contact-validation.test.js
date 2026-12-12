import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidEmail, validateContactFields, MESSAGE_MAX } from "./contact-validation.js";

const ok = { name: "Ada", email: "ada@example.com", message: "Hello" };

test("accepts a normal submission", () => {
	assert.equal(validateContactFields(ok), null);
});

test("rejects non-string fields instead of throwing", () => {
	for (const bad of [123, true, {}, ["a"], null]) {
		assert.match(validateContactFields({ ...ok, name: bad }), /must be text|required/);
		assert.match(validateContactFields({ ...ok, email: bad }), /must be text|required/);
		assert.match(validateContactFields({ ...ok, message: bad }), /must be text|required/);
	}
});

test("rejects blank and whitespace-only fields", () => {
	assert.match(validateContactFields({ ...ok, name: "   " }), /required/);
	assert.match(validateContactFields({ ...ok, message: "" }), /required/);
});

test("email: rejects list, display-name and quote characters", () => {
	for (const bad of ["a@b.com,c@d.com", "a@b.com;c@d.com", "<a@b.com>", 'a"b@c.com', "a@b.com>", "a b@c.com", "a@@b.com", "a@b"]) {
		assert.equal(isValidEmail(bad), false, bad);
	}
});

test("email: still accepts ordinary addresses", () => {
	for (const good of ["ada@example.com", "first.last+tag@sub.example.co.uk"]) {
		assert.equal(isValidEmail(good), true, good);
	}
});

test("message limit is 4000 and matches the form", async () => {
	assert.equal(MESSAGE_MAX, 4000);
	assert.equal(validateContactFields({ ...ok, message: "x".repeat(4000) }), null);
	assert.match(validateContactFields({ ...ok, message: "x".repeat(4001) }), /too long/);
	const { readFile } = await import("node:fs/promises");
	const form = await readFile(new URL("./components/ContactForm.astro", import.meta.url), "utf8");
	assert.match(form, new RegExp(`maxlength="${MESSAGE_MAX}"`));
});
