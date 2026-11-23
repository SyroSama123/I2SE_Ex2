import test from "node:test";
import assert from "node:assert/strict";
import { documentDirection, blockDirection, splitBidi } from "../client/src/bidi.js";

test("documentDirection recognizes Hebrew-dominant and English text", () => {
  assert.equal(documentDirection(["שלום עולם", "עברית"]), "rtl");
  assert.equal(documentDirection(["Hello world", "Computer Science"]), "ltr");
  assert.equal(documentDirection(["", "123"]), "ltr");
});

test("blockDirection switches direction for mixed-language text blocks", () => {
  assert.equal(blockDirection("שלום Hello", "rtl"), "rtl");
  assert.equal(blockDirection("English only", "rtl"), "ltr");
  assert.equal(blockDirection("עברית בלבד", "ltr"), "rtl");
});

test("splitBidi isolates Latin tokens and preserves text", () => {
  const parts = splitBidi("הפעל את API עם O(n log n)", "rtl");
  assert.ok(parts.some((part) => part.text.includes("API") && part.dir === "ltr"));
  assert.ok(parts.some((part) => part.text.includes("O(n log n)") && part.dir === "ltr"));
  assert.equal(splitBidi("Plain English", "ltr").map((part) => part.text).join(""), "Plain English");
});
