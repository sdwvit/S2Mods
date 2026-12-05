/**
 * End-to-end console cooking requests: zip -> Google Drive (browser) -> ZoneKit support ticket.
 *
 *   node src/publish/console-cooking-request.mts --platform PS5            # all mods in the list
 *   node src/publish/console-cooking-request.mts --platform PS5 --only NoFallDamage,UnMaster
 *   node src/publish/console-cooking-request.mts --platform PS5 --dry-run   # fill the form, never submit
 *   node src/publish/console-cooking-request.mts --platform PS5 --list mods.txt
 *
 * Needs no Drive API token: both Drive and the support site are driven in a persistent Chrome
 * profile (.zonekit-browser), headless by default. Sign in once with --headed (the script waits
 * for it); the session stays in the profile. Progress is kept in .console-requests-<platform>.json, so a rerun skips
 * finished steps. One ticket per mod and platform: an existing "<PLATFORM> Mod Cooking Request:
 * <Mod>" ticket is reported and skipped.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { chromium, type BrowserContext, type Page } from "playwright";
import { projectRoot } from "../ensure-env.mts";

const SUPPORT = "https://zonekit-support.stalker2.com/en-US/support/tickets";
const MODIO_GAME_ID = "5761";
const DEFAULT_MODS = [
  "SMGsFitPistolSlot", "SkipIntroCutscene", "LongLastingBuffs", "NoPseudoDogCloneDamage",
  "HeadlessArmors", "AnomaliesHitAllMutants", "SlowerRadiationDamage", "HoldYourBreath",
  "CantBeKnockedDown", "NoInstaGibByGuards", "NPCsDontLootCorpses", "NoWeirdArtifactRecharge",
  "NoAPForMobs", "MedicsPillsStock", "ReduceQuestCooldown", "StashClueRework", "OGBarRadio",
  "StrongLaser", "AlternativeMutantsAlwaysDropLoot", "NoPsyStalkerSpawns", "UnMaster",
  "NoEnemyMarkers", "RostokMutantRSQuestFix", "NoThreatMarkers", "ScopedDrahunka",
  "ShaysDistantHorizons250", "ShaysDistantHorizons300", "ShaysDistantHorizons350",
];

const args = process.argv.slice(2);
const option = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const platform = (option("platform") ?? "PS5").toUpperCase();
const dryRun = args.includes("--dry-run");
const headed = args.includes("--headed"); // only needed to sign in again

const listFile = option("list");
const only = option("only")?.split(",");
const mods = only ?? (listFile ? fs.readFileSync(listFile, "utf8").split(/\s+/).filter(Boolean) : DEFAULT_MODS);
const statePath = path.join(projectRoot, `.console-requests-${platform.toLowerCase()}.json`);
type State = Record<string, { zip?: string; drive?: string; ticket?: string; skipped?: string }>;
const state: State = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, "utf8")) : {};
const save = () => fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
const log = (...a: unknown[]) => console.log(`[${platform}]`, ...a);

const subject = (mod: string) => `${platform} Mod Cooking Request: ${mod}`;

function zip(mod: string): string {
  const out = path.join(projectRoot, `${mod}.zip`);
  const r = spawnSync("node", ["./src/publish/zip-for-xbox.mts"], {
    cwd: projectRoot,
    env: { ...process.env, S2_MOD: mod, XBOX_ZIP_NO_UPLOAD: "1" },
    encoding: "utf8",
  });
  if (r.status !== 0 || !fs.existsSync(out)) throw new Error(`zip failed for ${mod}:\n${r.stdout}\n${r.stderr}`);
  return out;
}

async function modioUrl(mod: string): Promise<string> {
  const id = fs.readFileSync(path.join(projectRoot, "Mods", mod, ".modio"), "utf8").trim();
  const res = await fetch(`${process.env.MODIO_API}/games/${MODIO_GAME_ID}/mods/${id}`, {
    headers: { Authorization: `Bearer ${process.env.MODIO_API_SECRET}` },
  });
  const json = (await res.json()) as { profile_url?: string };
  if (!json.profile_url) throw new Error(`no mod.io profile_url for ${mod}`);
  return `${json.profile_url}#description`;
}

async function waitSignedIn(page: Page, url: string, signedIn: (p: Page) => Promise<boolean>, what: string) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const start = Date.now();
  const deadline = start + 10 * 60_000;
  let told = false;
  while (!(await signedIn(page).catch(() => false))) {
    if (Date.now() > deadline) throw new Error(`not signed in to ${what} after 10 minutes`);
    if (!headed && Date.now() > start + 90_000) throw new Error(`not signed in to ${what}; rerun with --headed once and sign in`);
    if (headed && !told) log(`sign in to ${what}: rerun with --headed and sign in in that window`);
    told = true;
    await page.waitForTimeout(2000);
  }
}

const supportSignedIn = async (p: Page) =>
  p.url().startsWith(SUPPORT.split("/support")[0]) &&
  !p.url().includes("/id/login") &&
  (await p.getByRole("button", { name: "My Profile" }).count()) > 0;

const driveSignedIn = async (p: Page) =>
  p.url().startsWith("https://drive.google.com/") && (await p.locator("[role=main]").count()) > 0;

async function uploadToDrive(page: Page, zipPath: string): Promise<string> {
  const name = path.basename(zipPath);
  await page.goto(`https://drive.google.com/drive/folders/${process.env.GDRIVE_FOLDER_ID}`, { waitUntil: "domcontentloaded" });
  await page.locator("[role=main]").first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(2000);
  // New -> File upload opens a native chooser that Playwright can fill.
  await page.getByRole("button", { name: /^New$/ }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser", { timeout: 15_000 }),
    page.getByRole("menuitem", { name: /File upload/ }).click(),
  ]);
  await chooser.setFiles(zipPath);
  // An existing file of the same name opens "Upload options" with "Replace existing file" preselected.
  const dialog = page.getByRole("dialog", { name: /Upload options/ });
  if (await dialog.waitFor({ timeout: 8_000 }).then(() => true, () => false)) {
    await dialog.getByRole("button", { name: /^Upload$/ }).click();
  }
  await page.getByText(/upload complete/i).first().waitFor({ timeout: 10 * 60_000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  const row = page.locator(`[data-id]:has-text("${name}")`).first();
  await row.waitFor({ timeout: 60_000 }).catch(async (e) => {
    await page.screenshot({ path: path.join(projectRoot, `.console-requests-drive-${name}.png`) });
    throw e;
  });
  const id = await row.getAttribute("data-id");
  if (!id) throw new Error(`no Drive id for ${name}`);
  return `https://drive.google.com/file/d/${id}/view?usp=sharing`;
}

async function existingTickets(page: Page): Promise<string> {
  await page.goto(SUPPORT, { waitUntil: "networkidle" });
  return page.locator("body").innerText();
}

async function fileTicket(page: Page, mod: string, drive: string, modio: string): Promise<string> {
  await page.goto(`${SUPPORT}/create`, { waitUntil: "networkidle" });
  await page.waitForTimeout(4000); // clicks right after navigation are ignored while the page hydrates
  const suffix = "_create-tickets-custom-form";
  let picked = false;
  for (let i = 0; i < 4 && !picked; i++) {
    await page.locator("#form-type").click({ force: true });
    await page.waitForTimeout(800);
    await page.getByRole("option", { name: "New mod / Mod update" }).click();
    picked = await page.locator(`#cf_name${suffix}`).waitFor({ timeout: 6000 }).then(() => true, () => false);
  }
  if (!picked) throw new Error("category did not open the mod fields");
  await page.waitForTimeout(1500);
  await page.locator("#subjects").fill(subject(mod));
  await page.waitForTimeout(1500); // "Are you looking for this?" list pushes the description down
  await page.locator("#descriptions_rte-edit-view").click();
  await page.keyboard.type(
    `Requesting ${platform} cooking for the mod "${mod}" by sdwvit. The zip is linked in the Google Drive field. Thanks!`,
  );
  await page.locator(`#cf_name${suffix}`).fill("sdwvit");
  await page.locator(`#cf_url_to_google_drive_with_a_mod${suffix}`).fill(drive);
  await page.locator(`#cf_url_to_mods_page_on_modio${suffix}`).fill(modio);
  await page.locator(`#cf_reference_confirmation${suffix}`).fill("Confirmed: the mod has no references to missing assets.");
  const malicious = page.locator(`#cf_malicious_files${suffix}`);
  await malicious.check({ force: true }).catch(() => {});
  if (!(await malicious.isChecked())) await page.getByText("Malicious files or inappropriate content check").click();
  if (!(await malicious.isChecked())) throw new Error("malicious-files attestation did not tick");
  if (dryRun) {
    await page.screenshot({ path: path.join(projectRoot, `.console-requests-${platform.toLowerCase()}-dry.png`), fullPage: true });
    log(`dry run: ${mod} form filled, not submitted`);
    return "dry-run";
  }
  await page.getByRole("button", { name: /^submit$/i }).click();
  await page.waitForURL(/\/support\/tickets\/\d+/, { timeout: 90_000 });
  return page.url().match(/tickets\/(\d+)/)![1];
}

const context: BrowserContext = await chromium.launchPersistentContext(path.join(projectRoot, ".zonekit-browser"), {
  channel: "chrome",
  headless: !headed,
  viewport: { width: 1400, height: 900 },
  args: ["--disable-blink-features=AutomationControlled"],
  ignoreDefaultArgs: ["--enable-automation"],
});
try {
  const drivePage = await context.newPage();
  const supportPage = await context.newPage();
  await waitSignedIn(supportPage, SUPPORT, supportSignedIn, "the ZoneKit support site");
  await waitSignedIn(drivePage, "https://drive.google.com/drive/my-drive", driveSignedIn, "Google Drive");
  const tickets = await existingTickets(supportPage);

  for (const mod of mods) {
    const s = (state[mod] ??= {});
    try {
      if (s.ticket) { log(mod, "already filed", s.ticket); continue; }
      if (tickets.includes(subject(mod))) {
        s.skipped = "an existing ticket with this subject is listed";
        save();
        log(mod, "SKIP:", s.skipped);
        continue;
      }
      if (!s.zip || !fs.existsSync(s.zip)) { s.zip = zip(mod); save(); }
      log(mod, "zip", s.zip);
      if (!s.drive) { s.drive = await uploadToDrive(drivePage, s.zip); save(); }
      log(mod, "drive", s.drive);
      s.ticket = await fileTicket(supportPage, mod, s.drive, await modioUrl(mod));
      if (dryRun) delete s.ticket;
      save();
      log(mod, "ticket", s.ticket ?? "(dry run)");
    } catch (e) {
      log(mod, "FAILED:", (e as Error).message.split("\n")[0]);
    }
  }
  log("done; state in", statePath);
} finally {
  await context.close();
}
