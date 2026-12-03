// Page data lookup for the catch-all route.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const directory = join(process.cwd(), "content", "site");
const routes = JSON.parse(await readFile(join(directory, "routes.json"), "utf8"));

export function routeKey(pathname, searchParams) {
  const path = decodeURIComponent(pathname).replace(/\/+$/, "") + "/";
  const id = searchParams.get("id");
  return routes[id ? `${path}?id=${id}` : path] ?? null;
}

export async function loadPage(key) {
  return JSON.parse(await readFile(join(directory, "pages", `${key}.json`), "utf8"));
}
