import { test } from "node:test";
import assert from "node:assert/strict";
import { judge } from "./core";
test("compares samples ignoring trailing newline", async () =>
  assert.equal(
    (await judge("examples/sum.cpp", "examples/sum.json")).passed,
    true,
  ));
test("shows a mismatch against a reference", async () =>
  assert.deepEqual(
    await judge("examples/bug.cpp", "examples/sum.json", "examples/sum.cpp"),
    {
      passed: false,
      report: "PASS 1\nWA 2\nInput\n7 2\nExpected\n9\nReceived\n5",
    },
  ));
