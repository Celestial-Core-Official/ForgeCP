import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

function execute(
  file: string,
  args: string[],
  input = "",
  timeout = 2000,
): Promise<string> {
  return new Promise((ok, fail) => {
    const child = execFile(
      file,
      args,
      { timeout, killSignal: "SIGKILL", maxBuffer: 1048576 },
      (err, out, stderr) => {
        if (err)
          fail(
            new Error(
              err.killed
                ? "Time limit or termination: " + file
                : stderr || err.message,
            ),
          );
        else ok(out);
      },
    );
    child.stdin?.on("error", (e) => {
      if ((e as NodeJS.ErrnoException).code !== "EPIPE") fail(e);
    });
    child.stdin?.end(input);
  });
}
export async function judge(source: string, suite: string, reference?: string) {
  const cases: unknown = JSON.parse(await readFile(suite, "utf8"));
  if (
    !Array.isArray(cases) ||
    !cases.length ||
    cases.some(
      (c) =>
        typeof c?.input !== "string" ||
        (!reference && typeof c.output !== "string"),
    )
  )
    throw Error("Provide a nonempty JSON array of input/output strings.");
  const dir = await mkdtemp(join(tmpdir(), "forgecp-"));
  async function compile(path: string, name: string) {
    const exe = join(dir, name + (process.platform === "win32" ? ".exe" : ""));
    await execute(
      process.env.CXX || "c++",
      ["-std=c++23", "-O2", resolve(path), "-o", exe],
      "",
      30000,
    );
    return (input: string) => execute(exe, [], input);
  }
  try {
    const run = await compile(source, "solution");
    const brute = reference ? await compile(reference, "reference") : undefined;
    const tokens = (s: string) => s.trim().replace(/\s+/g, " ");
    const lines: string[] = [];
    let passed = true;
    for (const [i, c] of cases.entries()) {
      const expected = brute ? await brute(c.input) : c.output;
      const actual = await run(c.input);
      const same = tokens(actual) === tokens(expected);
      passed &&= same;
      lines.push(
        same
          ? "PASS " + (i + 1)
          : [
              "WA " + (i + 1),
              "Input",
              c.input.trimEnd(),
              "Expected",
              expected.trimEnd(),
              "Received",
              actual.trimEnd(),
            ].join("\n"),
      );
    }
    return { passed, report: lines.join("\n") };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
