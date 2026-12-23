# ForgeCP

Run a C++ solution against local samples in VS Code, or compare it with a brute-force solution from the terminal.

## Catch a wrong answer

Use Node.js 22+, npm and a C++23 compiler. Set `CXX` to a GCC or Clang executable if `c++` isn't on your PATH. Only run code you trust. Programs run on your machine without a sandbox.

```sh
npm ci
npm test
node dist/cli.js examples/bug.cpp examples/sum.json examples/sum.cpp
```

The example subtracts instead of adding. The first case hides the bug because the second number is zero.

```text
PASS 1
WA 2
Input
7 2
Expected
9
Received
5
```

## Run your own cases

Save this as `main.json` next to `main.cpp`.

```json
[{"input":"7 2\n","output":"9\n"}]
```

- **VS Code** — Open the repository, run `npm run build` and press F5. In the development window open a saved C++ file and choose **ForgeCP: Run C++ Samples**. The Output panel shows the verdicts.
- **Terminal** — Run `node dist/cli.js main.cpp main.json`. Append `brute.cpp` to compute expected answers from a reference instead. In that mode the output field is optional.

Whitespace between tokens is ignored. Every case gets a fresh process, two seconds and a 1 MiB output buffer per stream. Exit codes are 0 for success, 1 for a mismatch and 2 for an error.

## Contributing

Start with [the runner](src/core.ts) and [its integration tests](src/core.test.ts). Include a small reproducible case with changes to verdicts. Run `npm test` before opening a PR.

Planned work includes Codeforces and Szkopuł imports, seeded test generation and shrinking failing inputs. This development build is available from source.

[Celestial Core](https://github.com/Celestial-Core-Official) · Maintained by [@Dzolat](https://github.com/Dzolat) · [MIT](LICENSE)
