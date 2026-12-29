// Self-update of an unpacked copy: when to reload.
import {test} from "node:test";
import assert from "node:assert/strict";
import {decide} from "../../src/js/self_update.ts";

test("reloads only for another version, seen twice, at a quiet moment", () => {
	assert.equal(decide("1.0.0", "1.0.0", "", false), "nothing");
	assert.equal(decide("1.0.0", "1.0.1", "", false), "wait", "the folder may still be being written");
	assert.equal(decide("1.0.0", "1.0.1", "1.0.1", true), "wait", "transcribing, or a page is open");
	assert.equal(decide("1.0.0", "1.0.1", "1.0.1", false), "reload");
	assert.equal(decide("1.0.0", "1.0.2", "1.0.1", false), "wait", "changed again since");
	assert.equal(decide("1.0.1", "1.0.0", "1.0.0", false), "reload", "a version taken back");
});
