# ForgeCP 0.1.0

Open **ForgeCP** in the VS Code Activity Bar. Search Codeforces by ID or title. Under Filters choose a rating range, topic or solved status. Sync handle fetches public accepted submissions on demand. Shuffle picks from the entire filtered list.

Select a problem to fetch samples. Read statement opens a text view. For formatted documents use Open PDF with a local PDF. If Codeforces challenges the request, open Codeforces in your browser and save the problem page as HTML, then import that file in the corresponding detail view.

Create solution writes CF<ID>/main.cpp and main.json in the first workspace folder, preserving existing files. Run active C++ saves and compiles the active file and checks its adjacent JSON suite. Use a trusted local folder and a C++23 compiler on PATH (c++ or CXX). Programs run without sandboxing. Comparison ignores whitespace and uses a two-second timeout per case. Interactive and special-checker problems may give misleading verdicts.

## Development

Use Node 22 and npm. Run `npm ci`, then `npm test`. Press F5 to launch the extension host or run `npm run vsix` for a local installer. Core and VS Code are separate workspaces. CLI and website are reserved for later.

The original differential test harness remains available after building via `node dist/core/cli.js examples/bug.cpp examples/sum.json examples/sum.cpp`.
