import * as vscode from "vscode";
import { judge } from "./core";
export function activate(context: vscode.ExtensionContext) {
  const log = vscode.window.createOutputChannel("ForgeCP");
  context.subscriptions.push(
    log,
    vscode.commands.registerCommand("forgecp.run", async () => {
      const doc = vscode.window.activeTextEditor?.document;
      if (
        !vscode.workspace.isTrusted ||
        !doc ||
        doc.uri.scheme !== "file" ||
        !doc.fileName.endsWith(".cpp") ||
        doc.isDirty
      )
        return vscode.window.showErrorMessage(
          "Open a saved .cpp file in a trusted workspace.",
        );
      const suite = doc.fileName.slice(0, -4) + ".json";
      log.clear();
      log.show(true);
      log.appendLine("Running " + suite);
      try {
        log.appendLine((await judge(doc.fileName, suite)).report);
      } catch (e) {
        log.appendLine(String(e));
      }
    }),
  );
}
