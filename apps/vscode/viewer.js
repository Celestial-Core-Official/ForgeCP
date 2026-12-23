import * as pdf from "./pdf.mjs";
pdf.GlobalWorkerOptions.workerSrc = new URL(
  "./pdf.worker.mjs",
  import.meta.url,
).href;
const main = document.querySelector("main");
window.addEventListener(
  "message",
  async (e) => {
    try {
      const doc = await pdf.getDocument({
        data: new Uint8Array(e.data),
        isEvalSupported: false,
      }).promise;
      main.replaceChildren();
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n),
          canvas = document.createElement("canvas");
        const viewport = page.getViewport({
          scale: 1500 / page.getViewport({ scale: 1 }).width,
        });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        main.append(canvas);
        await page.render({ canvasContext: canvas.getContext("2d"), viewport })
          .promise;
      }
    } catch (err) {
      main.textContent = String(err);
    }
  },
  { once: true },
);
acquireVsCodeApi().postMessage("ready");
