// Puts Cayo Coco's real content into a MerQato database, through the site's own API.
//
//   npm run load:cayo-coco                             the live site
//   npm run load:cayo-coco -- http://127.0.0.1:8787    the Worker on this computer
//
// It asks nothing. On a site with sign-in it prints a link that opens the dashboard without one, for the master admin's account.
// EMAIL in the environment names another account. The account, if it is new, and the link go straight into the database, so this
// takes the same Cloudflare access as publishing. Each run makes a new link, and the earlier ones keep working.
//
// Loaded: profile, Wi-Fi, menu, offers, payment methods, QR/NFC displays, rooms with their photos, activities, directions and review scores.
// Left out: everything the sample made up, which is orders, bookings, feedback, loyalty, staff, stock, room rates and what items cost.
//
// Running it again adds only what is missing. It never changes what is already there.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const site = (process.argv[2] || "https://x.merqato.digital").replace(/\/+$/, "");
const email = (process.env.EMAIL || "agent@merqato.digital").trim().toLowerCase();
const inGitHub = Boolean(process.env.GITHUB_ACTIONS);
let cookie = "";

async function call(method, path, body) {
  let response;
  try {
    response = await fetch(`${site}/api${path}`, { method, headers: { "content-type": "application/json", cookie }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error(`Could not reach ${site}.`);
  }
  const result = await response.json().catch(() => ({ error: `${site} did not answer as expected (${response.status}).` }));
  if (!response.ok || result.error) throw Object.assign(new Error(result.error || `Request failed (${response.status}).`), { status: response.status });
  return result;
}

/** Creates the account if it is new, and a link that signs in to it for ten years. In GitHub the link is only for this script, so a day is enough. */
function makeLink() {
  const key = randomBytes(32).toString("hex");
  const quote = (value) => `'${value.replaceAll("'", "''")}'`;
  const created = quote(new Date().toISOString());
  const expires = quote(new Date(Date.now() + (inGitHub ? 1 : 3650) * 24 * 60 * 60 * 1000).toISOString());
  const wrangler = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
  const database = ["127.0.0.1", "localhost"].includes(new URL(site).hostname) ? "--local" : "--remote";
  const statements = [
    `INSERT OR IGNORE INTO users (id, email, name, password_hash, created_at) VALUES (${quote(randomUUID())}, ${quote(email)}, 'MerQato', '', ${created})`,
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) SELECT ${quote(createHash("sha256").update(key).digest("hex"))}, id, ${expires}, ${created} FROM users WHERE email = ${quote(email)}`,
  ];
  try {
    execFileSync(process.execPath, [wrangler, "d1", "execute", "merqato-one", database, "--yes", "--command", statements.join("; ")], { stdio: "inherit" });
  } catch {
    throw new Error("Could not write to the database. The lines above say why.");
  }
  cookie = `merqato_session=${key}`;
  return `${site}/api/open/${key}`;
}

async function readContent() {
  const { output } = await build({ configFile: false, logLevel: "error", build: { ssr: "src/merqato/demo.ts", write: false } });
  const { createDemoData } = await import(`data:text/javascript,${encodeURIComponent(output[0].code)}`);
  return createDemoData();
}

async function main() {
  // An older version has no place for room texts and directions and would drop them without a word. Right after publishing, it can answer for a moment.
  const isOlder = async () => (await fetch(`${site}/api/activity`).catch(() => null))?.status === 404;
  for (let tries = 0; await isOlder(); tries += 1) {
    if (tries === 0) console.log(`Waiting for ${site} to switch to the new version…`);
    if (tries === 18) throw new Error(`${site} still runs an older version. Publish this one with "npm run deploy", then run "npm run load:cayo-coco" again.`);
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  const content = await readContent();
  console.log(`Loading ${content.business.name} into ${site}`);
  const { id: _sampleId, ...profile } = content.business;
  const alreadyLoaded = !(await call("GET", `/slug-available?slug=${profile.slug}`)).available;
  const noLogin = (await call("GET", "/session")).session?.user.noLogin;
  const dashboard = noLogin ? `${site}/dashboard` : makeLink();
  const open = (await call("GET", "/owner")).businesses.find((business) => business.slug === profile.slug);
  if (alreadyLoaded && !open) throw new Error(`Cayo Coco is already on this site, and ${email} does not run it. Set EMAIL to the account that does.`);
  const business = open ?? (await call("POST", "/businesses", { business: profile, paymentMethods: profile.paymentMethods })).business;
  const { data } = await call("GET", `/owner?business=${business.id}`);

  const added = [];
  const addMissing = async (label, path, key, items, existing) => {
    const missing = items
      .map((item, index) => ({ ...item, id: `cayo-coco-${path}-${index + 1}`, businessId: business.id }))
      .filter((item) => !existing.some((entry) => entry.id === item.id));
    for (const item of missing) await call("PUT", `/${path}/${item.id}`, { [key]: item });
    if (missing.length) added.push(`${missing.length} ${label}`);
  };
  await addMissing("menu items", "menu", "item", content.menu.map(({ cost: _sampleCost, ...item }) => item), data.menu);
  await addMissing("offers", "promotions", "promotion", content.promotions, data.promotions);
  await addMissing("displays", "tags", "tag", content.tags, data.tags);
  await addMissing("room types", "rooms", "room", content.rooms.map(({ name, highlight, imageUrl, description, details }) => ({ name, highlight, imageUrl, description, details, units: 1, nightlyRate: 0, nightlyCost: 0 })), data.rooms);

  console.log(open && !added.length ? "Already complete. Nothing changed." : `Added: ${[!open && "the business", ...added].filter(Boolean).join(", ")}.`);
  if (!open) console.log("To fill in from the dashboard: room rates and unit counts, payment account details, stock.");
  console.log(`\nGuest page: ${site}/g/${business.slug}`);
  if (inGitHub) return; // Everyone can read this log.
  console.log(`Cayo Coco:  ${site}/cayo-coco (enter the shared access code)`);
  console.log(`Dashboard:  ${dashboard}`);
  if (!noLogin) console.log("            This link opens it without a login, on any phone or computer. Keep it.");
}

main().catch((cause) => {
  console.error(cause.message);
  process.exitCode = 1;
});
