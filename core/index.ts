import { parse } from "node-html-parser";
export { judge } from "./core";
export type Problem = {
  id: string;
  name: string;
  tags: string[];
  rating?: number;
};
type Raw = {
  contestId: number;
  index: string;
  name: string;
  tags: string[];
  rating?: number;
};
const id = (p: Raw) => String(p.contestId) + p.index;
async function api(path: string) {
  const response = await fetch("https://codeforces.com/api/" + path, {
    signal: AbortSignal.timeout(20000),
  });
  const data = (await response.json()) as any;
  if (data.status !== "OK")
    throw Error(data.comment || "Codeforces unavailable");
  return data.result;
}
export async function catalog(): Promise<Problem[]> {
  return (await api("problemset.problems")).problems
    .map((p: Raw) => ({
      id: id(p),
      name: p.name,
      tags: p.tags,
      rating: p.rating,
    }))
    .filter((p: Problem) => /^\d+[A-Z]\d*$/.test(p.id));
}
export async function accepted(handle: string): Promise<string[]> {
  const rows = await api("user.status?handle=" + encodeURIComponent(handle));
  return [
    ...new Set<string>(
      rows
        .filter((r: any) => r.verdict === "OK")
        .map((r: any) => id(r.problem)),
    ),
  ];
}
export function url(id: string) {
  const match = /^(\d+)([A-Z]\d*)$/.exec(id);
  if (!match) throw Error("Invalid problem ID");
  return (
    "https://codeforces.com/problemset/problem/" + match[1] + "/" + match[2]
  );
}
export function statement(html: string) {
  const root = parse(html, {
    blockTextElements: { script: true, style: true, noscript: true },
  }).querySelector(".problem-statement");
  if (!root)
    throw Error(
      "Statement unavailable. Open in browser and import saved HTML.",
    );
  root.querySelectorAll("script,style").forEach((n) => n.remove());
  root.querySelectorAll("br").forEach((n) => n.replaceWith("\n"));
  const read = (kind: string) =>
    root.querySelectorAll(".sample-test ." + kind + " pre").map((pre) => {
      const rows = pre.querySelectorAll(".test-example-line");
      return (
        (rows.length ? rows.map((r) => r.text).join("\n") : pre.text)
          .replace(/\r/g, "")
          .trimEnd() + "\n"
      );
    });
  const inputs = read("input"),
    outputs = read("output");
  return {
    text: root.structuredText,
    samples:
      inputs.length === outputs.length
        ? inputs.map((input, i) => ({ input, output: outputs[i] }))
        : [],
  };
}
export async function download(id: string) {
  const res = await fetch(url(id), { signal: AbortSignal.timeout(12000) });
  return statement(await res.text());
}
export const template = `#if __has_include(<bits/stdc++.h>)
#include <bits/stdc++.h>
#else
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
#endif

using namespace std;

int main()
{
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

}
`;
