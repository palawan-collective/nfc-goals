// Puts Cayo Coco's real content into a MerQato database, through the site's own API.
//
//   npm run load:cayo-coco                             the live site
//   npm run load:cayo-coco -- http://127.0.0.1:8787    the Worker on this computer
//
// It asks for the email and password of the account that will run Cayo Coco, and creates that account if it is new.
// EMAIL, PASSWORD and OWNER_NAME in the environment answer the questions beforehand.
//
// Loaded: profile, Wi-Fi, menu, offers, payment methods, QR/NFC displays, rooms with their photos, activities, directions and review scores.
// Left out: everything the sample made up, which is orders, bookings, feedback, loyalty, staff, stock, room rates and what items cost.
//
// Running it again adds only what is missing. It never changes what is already there.
import { createInterface } from "node:readline/promises";
import { build } from "vite";

const site = (process.argv[2] || "https://x.merqato.digital").replace(/\/+$/, "");
const ALREADY_LOADED = "Cayo Coco is already on this site. Use the email and password of the account that runs it.";
let cookie = "";

async function call(method, path, body) {
  let response;
  try {
    response = await fetch(`${site}/api${path}`, { method, headers: { "content-type": "application/json", cookie }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error(`Could not reach ${site}.`);
  }
  const session = response.headers.getSetCookie()[0];
  if (session) cookie = session.split(";")[0];
  const result = await response.json().catch(() => ({ error: `${site} did not answer as expected (${response.status}).` }));
  if (!response.ok || result.error) throw Object.assign(new Error(result.error || `Request failed (${response.status}).`), { status: response.status });
  return result;
}

async function ask(name, question) {
  if (process.env[name]) return process.env[name];
  if (!process.stdin.isTTY) throw new Error(`Set ${name}, or run this in a terminal.`);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question(question);
  prompt.close();
  return answer.trim();
}

async function openAccount(alreadyLoaded) {
  const email = await ask("EMAIL", "Email for Cayo Coco's account: ");
  const password = await ask("PASSWORD", "Password (at least 8 characters): ");
  try {
    await call("POST", "/auth/signin", { email, password });
  } catch (cause) {
    if (cause.status !== 401) throw cause;
    if (alreadyLoaded) throw new Error(ALREADY_LOADED);
    try {
      await call("POST", "/auth/signup", { email, password, name: await ask("OWNER_NAME", "No account has that email and password yet. To create it, type the owner's name: ") });
    } catch (failure) {
      throw failure.status === 409 ? new Error(`${email} already has an account, and that is not its password.`) : failure;
    }
  }
  return email;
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
  const email = await openAccount(alreadyLoaded);
  const open = (await call("GET", "/owner")).businesses.find((business) => business.slug === profile.slug);
  if (alreadyLoaded && !open) throw new Error(ALREADY_LOADED);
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
  console.log(`Guest page: ${site}/g/${business.slug}`);
  console.log(`Dashboard:  ${site}/dashboard (sign in as ${email})`);
  if (!open) console.log("To fill in from the dashboard: room rates and unit counts, payment account details, stock.");
}

main().catch((cause) => {
  console.error(cause.message);
  process.exitCode = 1;
});
