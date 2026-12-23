import * as v from "vscode";
import { join } from "node:path";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import {
  accepted,
  catalog,
  download,
  judge,
  Problem,
  statement,
  template,
  url,
} from "@forgecp/core";
const { window: w, workspace: ws } = v;
export function activate(ctx: v.ExtensionContext) {
  const assets = v.Uri.joinPath(ctx.extensionUri, "dist");
  const options = { enableScripts: true, localResourceRoots: [assets] };
  function page(web: v.Webview, file: string, body = "") {
    const nonce = randomBytes(16).toString("hex");
    const base = web.asWebviewUri(assets);
    web.html = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}' ${web.cspSource}; worker-src blob: ${web.cspSource}; connect-src ${web.cspSource}; style-src ${web.cspSource} 'unsafe-inline'; img-src data: blob:"><link rel="stylesheet" href="${base}/style.css"></head><body>${body}<script type="module" nonce="${nonce}" src="${base}/${file}.js"></script></body></html>`;
  }
  let sidebar: v.Webview | undefined;
  const send = (data: object) => sidebar?.postMessage(data);
  const status = (message: string) => send({ message });
  async function run() {
    const d = w.activeTextEditor?.document;
    if (
      !ws.isTrusted ||
      !d ||
      d.uri.scheme !== "file" ||
      !d.fileName.endsWith(".cpp") ||
      !(await d.save())
    )
      throw Error("Open a saved C++ file in a trusted folder.");
    status("Running " + d.fileName.split(/[\\/]/).pop() + "…");
    const result = await judge(d.fileName, d.fileName.slice(0, -4) + ".json");
    status(result.report);
    if (!sidebar || !result.passed)
      w.showInformationMessage(
        result.passed ? "Samples passed" : "Sample mismatch. See ForgeCP.",
      );
  }
  const error = (e: unknown) => {
    status(String(e));
    if (!sidebar) w.showErrorMessage(String(e));
  };
  ctx.subscriptions.push(
    v.commands.registerCommand("forgecp.run", () => run().catch(error)),
    w.registerWebviewViewProvider(
      "forgecp.browser",
      {
        resolveWebviewView(view) {
          const web = (sidebar = view.webview);
          web.options = options;
          let list: Problem[] = ctx.globalState.get("catalog", []);
          const loaded = new Map<string, ReturnType<typeof statement>>();
          view.onDidDispose(() => {
            if (sidebar === web) sidebar = undefined;
          });
          web.onDidReceiveMessage(async (m) => {
            try {
              if (m.action === "ready" || m.action === "refresh") {
                send({ solved: ctx.globalState.get("solved", []), list });
                if (
                  m.action === "refresh" ||
                  !list.length ||
                  Date.now() - ctx.globalState.get("time", 0) > 3600000
                ) {
                  status("Updating Codeforces…");
                  list = await catalog();
                  send({ list, message: "" });
                  await ctx.globalState.update("catalog", list);
                  await ctx.globalState.update("time", Date.now());
                }
                return;
              }
              if (m.action === "sync") {
                const h = await w.showInputBox({
                  prompt:
                    "Public Codeforces handle · leave blank to clear history",
                });
                if (h === undefined) return;
                const solved = h.trim() ? await accepted(h.trim()) : [];
                await ctx.globalState.update("solved", solved);
                send({ solved, message: solved.length + " accepted problems" });
                return;
              }
              if (m.action === "run") return await run();
              if (m.action === "pdf") {
                const file = (
                  await w.showOpenDialog({
                    filters: { PDF: ["pdf"] },
                    canSelectMany: false,
                  })
                )?.[0];
                if (!file) return;
                const data = await ws.fs.readFile(file);
                const panel = w.createWebviewPanel(
                  "forgecp.pdf",
                  "Statement",
                  v.ViewColumn.Beside,
                  { ...options, retainContextWhenHidden: true },
                );
                panel.webview.onDidReceiveMessage(() =>
                  panel.webview.postMessage(data),
                );
                page(panel.webview, "viewer", "<main>Loading PDF…</main>");
                return;
              }
              const id = m.id;
              if (!list.some((p) => p.id === id)) return;
              const link = url(id);
              if (m.action === "external")
                return await v.env.openExternal(v.Uri.parse(link));
              if (m.action === "html") {
                const file = (
                  await w.showOpenDialog({ filters: { HTML: ["html", "htm"] } })
                )?.[0];
                if (!file) return;
                loaded.set(id, statement(await readFile(file.fsPath, "utf8")));
              }
              if (!loaded.has(id)) loaded.set(id, await download(id));
              const data = loaded.get(id)!;
              send({ id, samples: data.samples, message: "" });
              if (m.action === "read") {
                const doc = await ws.openTextDocument({
                  content: data.text,
                  language: "plaintext",
                });
                await w.showTextDocument(doc, v.ViewColumn.Beside);
              }
              if (m.action === "create") {
                const root = ws.workspaceFolders?.[0]?.uri;
                if (!ws.isTrusted || root?.scheme !== "file")
                  throw Error("Open a trusted local folder first.");
                if (!data.samples.length)
                  throw Error("No matching sample pairs found.");
                const dir = join(root.fsPath, "CF" + id);
                await mkdir(dir, { recursive: true });
                for (const [name, value] of [
                  ["main.json", JSON.stringify(data.samples, null, 2)],
                  ["main.cpp", template],
                ]) {
                  try {
                    await writeFile(join(dir, name), value, { flag: "wx" });
                  } catch (e: any) {
                    if (e.code !== "EEXIST") throw e;
                  }
                }
                await w.showTextDocument(v.Uri.file(join(dir, "main.cpp")));
                status("Opened CF" + id + " · existing files preserved");
              }
            } catch (e) {
              error(e);
            }
          });
          page(web, "browser");
        },
      },
      { webviewOptions: { retainContextWhenHidden: true } },
    ),
  );
}
