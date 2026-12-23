import type { Problem } from "./index";
export function filter(
  list: Problem[],
  solved: Set<string>,
  q: string,
  min: string,
  max: string,
  tag: string,
  state: string,
) {
  const query = q.trim().toLowerCase();
  return list.filter(
    (p) =>
      (p.id + " " + p.name).toLowerCase().includes(query) &&
      (!min || Number(p.rating) >= Number(min)) &&
      (!max || Number(p.rating) <= Number(max)) &&
      (!tag || p.tags.includes(tag)) &&
      (!state || solved.has(p.id) === (state === "Solved")),
  );
}
export function random<T>(matches: T[]) {
  return matches[Math.floor(Math.random() * matches.length)];
}
