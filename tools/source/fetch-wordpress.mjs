// Fetch current WordPress HTML for every audit route, one request at a time.
// Output: source/wordpress/{index.json, <hash>.html}. Desktop and mobile UA are
// stored separately because WordPress serves different markup to phones.
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import routeList from "./routes.json" with { type: "json" };

const origin = "https://nafsihealth.com";
const agents = {
  desktop: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0 Safari/537.36",
  mobile: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The list includes two unknown URLs: WordPress answers them with its themed
// 410 "Page not found" page, which the site serves for every unknown path.
const only = process.argv.slice(2);
const paths = only.length ? only : routeList;
import { readFile } from "node:fs/promises";
const index = only.length ? JSON.parse(await readFile("source/wordpress/index.json", "utf8")) : {};
await mkdir("source/wordpress", { recursive: true });
for (const path of paths) {
  index[path] = {};
  for (const [device, agent] of Object.entries(agents)) {
    let response, body;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        response = await fetch(origin + encodeURI(path).replace(/%25/g, "%"), { headers: { "user-agent": agent }, redirect: "manual" });
        body = await response.text();
        if (response.status < 500) break;
      } catch {}
      await sleep(2000 * (attempt + 1));
    }
    const hash = createHash("sha1").update(body ?? "").digest("hex").slice(0, 20);
    await writeFile(`source/wordpress/${hash}.html`, body ?? "");
    index[path][device] = { status: response?.status, file: `${hash}.html`, location: response?.headers.get("location") ?? undefined };
    await sleep(400);
  }
  console.log(index[path].desktop.status, index[path].mobile.status, index[path].desktop.file === index[path].mobile.file ? "same" : "differs", path);
}
await writeFile("source/wordpress/index.json", JSON.stringify(index, null, 2));
