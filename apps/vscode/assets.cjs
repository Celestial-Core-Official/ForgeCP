const fs = require("fs");
for (const name of ["pdf", "pdf.worker"])
  fs.copyFileSync(
    require.resolve("pdfjs-dist/build/" + name + ".min.mjs"),
    "dist/" + name + ".mjs",
  );
require("esbuild").buildSync({
  entryPoints: ["browser.js"],
  bundle: true,
  outfile: "dist/browser.js",
});
for (const file of ["style.css", "viewer.js"])
  fs.copyFileSync(file, "dist/" + file);
