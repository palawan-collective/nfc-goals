// Puts this version online: updates the live database, builds and publishes, and loads Cayo Coco.
//
//   npm run go-live
//
// GitHub runs it after every push (.github/workflows/ci.yml), with the Cloudflare key in the secret CLOUDFLARE_API_TOKEN. There it
// loads Cayo Coco only the first time, and prints no link to the dashboard, because everyone can read the log. Run on a computer, it
// uses the Cloudflare login of that computer and ends with such a link.
import { execFileSync, execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const site = "https://x.merqato.digital";
const slug = "cayo-coco-island-glamping";
const inGitHub = Boolean(process.env.GITHUB_ACTIONS);

const run = (script) => execSync(`npm run ${script}`, { stdio: "inherit" });

function query(sql) {
  const wrangler = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
  const output = execFileSync(process.execPath, [wrangler, "d1", "execute", "merqato-one", "--remote", "--yes", "--json", "--command", sql], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  return JSON.parse(output)[0].results;
}

/** A key can open several accounts, and Cloudflare then asks which one to use: it is the one with this database. */
async function chooseAccount() {
  const key = process.env.CLOUDFLARE_API_TOKEN.trim();
  const ask = async (path) => (await fetch(`https://api.cloudflare.com/client/v4${path}`, { headers: { authorization: `Bearer ${key}` } })).json();
  const database = readFileSync("wrangler.toml", "utf8").match(/database_id = "(.+)"/)[1];
  const accounts = (await ask("/accounts?per_page=50")).result ?? [];
  if (!accounts.length) throw new Error("Cloudflare did not accept the key in the secret CLOUDFLARE_API_TOKEN. Make a new one and save it again.");
  for (const { id } of accounts) {
    if (!(await ask(`/accounts/${id}/d1/database/${database}`)).success) continue;
    Object.assign(process.env, { CLOUDFLARE_API_TOKEN: key, CLOUDFLARE_ACCOUNT_ID: id });
    return;
  }
  throw new Error("The key works, but not for the database of merqato.digital. Make it with the Cloudflare login that has merqato.digital.");
}

function updateDatabase() {
  try {
    run("db:migrate:live");
  } catch (cause) {
    // Wrangler does not know about files that were run by hand. It runs them again and stops at the first column that is already there.
    const tables = Object.fromEntries(query("SELECT name, sql FROM sqlite_master WHERE name IN ('orders', 'menu_items')").map((table) => [table.name, table.sql]));
    const done = [
      /\bcategory\b/.test(tables.orders) && "0002_operations.sql",
      /\bcost\b/.test(tables.menu_items) && "0003_costs_and_rooms.sql",
    ].filter(Boolean);
    if (!done.length) throw cause;
    console.log(`Already in the database: ${done.join(", ")}. Going on with the rest.`);
    query(`INSERT OR IGNORE INTO d1_migrations (name) VALUES ${done.map((name) => `('${name}')`).join(", ")}`);
    run("db:migrate:live");
  }
}

async function untilOnline() {
  const [script] = readFileSync("dist/index.html", "utf8").match(/assets\/index-[\w-]+\.js/);
  for (let tries = 0; !(await (await fetch(site)).text()).includes(script); tries += 1) {
    if (tries === 24) throw new Error(`${site} still shows an older version.`);
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

async function main() {
  if (process.env.CLOUDFLARE_API_TOKEN) await chooseAccount();
  updateDatabase();
  run("deploy");
  if (!inGitHub) return run("load:cayo-coco");

  await untilOnline();
  if (!(await (await fetch(`${site}/api/public/${slug}`)).json()).data) run("load:cayo-coco");
  // The team's link to the dashboard ends in a key that is written nowhere here. This is its fingerprint, which cannot be turned back into it.
  const [now, inTenYears] = [0, 3650].map((days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString());
  query(`INSERT OR IGNORE INTO sessions (token_hash, user_id, expires_at, created_at) SELECT '${process.env.DASHBOARD_LINK_HASH}', user_id, '${inTenYears}', '${now}' FROM business_members WHERE role = 'owner' AND user_id IS NOT NULL AND business_id = (SELECT id FROM businesses WHERE slug = '${slug}') ORDER BY created_at LIMIT 1`);
  console.log(`\nOnline: ${site}/g/${slug}`);
}

main().catch((cause) => {
  console.error(cause.message);
  process.exitCode = 1;
});
