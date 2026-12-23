import { filter, random } from "../../core/filter";
const api = acquireVsCodeApi(),
  $ = (id) => document.getElementById(id);
const saved = new Set(api.getState()?.saved ?? []);
let onlySaved = false;
let list = [],
  solved = new Set(),
  matches = [],
  current,
  limit = 50;
document.body.innerHTML = `
<section id="search">
<nav class="tabs"><button id="all" aria-pressed="true">Codeforces</button><button id="saved" aria-pressed="false">Saved</button></nav>
<input id="q" type="search" placeholder="Search by title or ID" aria-label="Search">
<nav><button id="filters">Filters ↓</button><button id="random">Random</button></nav>
<form hidden id="options">
<div><input aria-label="Minimum rating" type="number" id="min" placeholder="Min rating"><input aria-label="Maximum rating" type="number" id="max" placeholder="Max"></div>
<select id="tag" aria-label="Topic"><option value="">All topics</option></select>
<select id="state" aria-label="Status"><option value="">Any status</option><option>Solved</option><option>Unsolved</option></select>
<nav><button type="button" data-action="sync">Sync handle</button><button type="button" data-action="refresh">Refresh</button><button type="reset">Clear</button></nav>
</form>
<nav class="sort"><small id="count"></small><select id="sort" aria-label="Sort by"><option>Newest</option><option>Rating ↑</option><option>Rating ↓</option></select></nav><article id="results"></article><button id="more">Show more</button>
</section>
<section hidden id="detail">
<nav><button id="back">← Problems</button><button id="save">Save</button></nav><h1 id="title"></h1><small id="meta"></small>
<nav><button data-action="read">Read statement</button><button data-action="external">Codeforces ↗</button></nav>
<button data-action="html">Import saved HTML</button>
<article id="samples"></article>
<button class="primary" data-action="create">Create solution</button>
</section>
<footer><pre role="status" id="message"></pre><nav><button data-action="pdf">Open PDF</button><button data-action="run">Run active C++</button></nav></footer>`;
const send = (action) => api.postMessage({ action, id: current?.id });
document
  .querySelectorAll("[data-action]")
  .forEach((b) => (b.onclick = () => send(b.dataset.action)));
function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function select(p) {
  current = p;
  $("save").textContent = saved.has(p.id) ? "Saved ✓" : "Save";
  $("search").hidden = true;
  $("detail").hidden = false;
  $("title").textContent = p.name;
  $("meta").textContent =
    "Codeforces · " + p.id + " · " + (p.rating ?? "Unrated");
  $("samples").replaceChildren();
  $("message").textContent = "Loading samples…";
  scrollTo(0, 0);
  send("load");
}
function render() {
  matches = filter(
    list,
    solved,
    ...["q", "min", "max", "tag", "state"].map((id) => $(id).value),
  );
  if (onlySaved) matches = matches.filter((p) => saved.has(p.id));
  const order = $("sort").selectedIndex;
  if (order)
    matches.sort((a, b) =>
      a.rating && b.rating
        ? (order === 1 ? 1 : -1) * (a.rating - b.rating)
        : Number(!!b.rating) - Number(!!a.rating),
    );
  $("results").replaceChildren();
  if (!matches.length && list.length)
    $("results").textContent =
      onlySaved && !saved.size
        ? "Save a problem to find it here."
        : "No matches. Try clearing filters.";
  $("count").textContent = [
    matches.length.toLocaleString() + " problems",
    $("min").value || $("max").value
      ? ($("min").value || "0") + "–" + ($("max").value || "∞")
      : "",
    $("tag").value,
    $("state").value,
  ]
    .filter(Boolean)
    .join(" / ");
  $("random").disabled = !matches.length;
  $("more").hidden = matches.length <= limit;
  for (const p of matches.slice(0, limit)) {
    const row = node("button", "");
    row.className = "row";
    row.title = [p.name, ...p.tags].join(" · ");
    row.append(
      node("small", p.id),
      node("span", (solved.has(p.id) ? "✓ " : "") + p.name),
      node("span", p.rating ?? "–"),
    );
    row.onclick = () => select(p);
    $("results").append(row);
  }
}
$("back").onclick = () => {
  current = null;
  $("search").hidden = false;
  $("detail").hidden = true;
  $("message").textContent = "";
};
$("filters").onclick = () => {
  $("options").hidden = !$("options").hidden;
};
$("options").onsubmit = (e) => e.preventDefault();
$("options").onreset = () => setTimeout(render);
$("search").oninput = () => {
  limit = 50;
  render();
};
$("more").onclick = () => {
  limit += 50;
  render();
};
$("random").onclick = () => select(random(matches));
window.addEventListener("message", ({ data: d }) => {
  if (d.list) {
    list = d.list;
    const tag = $("tag"),
      old = tag.value;
    tag.length = 1;
    for (const t of [...new Set(list.flatMap((p) => p.tags))].sort())
      tag.add(new Option(t, t));
    tag.value = old;
  }
  if (d.solved) solved = new Set(d.solved);
  if (d.list || d.solved) render();
  if (d.id && d.id !== current?.id) return;
  if (d.message !== undefined) $("message").textContent = d.message;
  if (d.samples) {
    $("samples").replaceChildren();
    d.samples.forEach((s, i) =>
      $("samples").append(
        node("h3", "Sample " + (i + 1)),
        node("small", "Input"),
        node("pre", s.input),
        node("small", "Output"),
        node("pre", s.output),
      ),
    );
  }
});
send("ready");

for (const tab of ["all", "saved"])
  $(tab).onclick = () => {
    onlySaved = tab === "saved";
    for (const key of ["all", "saved"])
      $(key).setAttribute("aria-pressed", String(key === tab));
    render();
  };
$("save").onclick = () => {
  const id = current.id;
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  api.setState({ saved: [...saved] });
  $("save").textContent = saved.has(id) ? "Saved ✓" : "Save";
  render();
};
