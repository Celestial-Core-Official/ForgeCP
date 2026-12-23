import { test } from "node:test";
import assert from "node:assert/strict";
import { statement, url } from "./index";
test("extracts all sample pairs and preserves line boundaries", () => {
  const pair =
    '<div class="input"><pre><div class="test-example-line">2</div><div class="test-example-line">1 2</div></pre></div><div class="output"><pre>a<br>b</pre></div>';
  const sample = { input: "2\n1 2\n", output: "a\nb\n" };
  assert.deepEqual(
    statement(
      '<div class="problem-statement"><div class="sample-test">' +
        pair.repeat(2) +
        "</div></div>",
    ).samples,
    [sample, sample],
  );
  assert.throws(() => statement("Just a moment"));
  assert.equal(
    url("123D2"),
    "https://codeforces.com/problemset/problem/123/D2",
  );
  assert.throws(() => url("../"));
});
import { filter, random } from "./filter";
test("shuffle respects rating, topic, query and accepted history", () => {
  const list = ["4A", "4B", "4C"].map((id, i) => ({
    id,
    name: "Example",
    rating: 800 + i * 100,
    tags: ["math"],
  }));
  const result = filter(
    list,
    new Set(["4A"]),
    "example",
    "800",
    "900",
    "math",
    "Unsolved",
  );
  assert.deepEqual(result, [list[1]]);
  assert.equal(random(result), list[1]);
});
