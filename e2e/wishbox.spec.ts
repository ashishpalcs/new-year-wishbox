import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

test.describe.configure({ mode: "parallel" });
// Named statements cannot disturb the app's own connection to the local database.
const sql = postgres(process.env.E2E_DATABASE_URL!, { max: 1, prepare: true, fetch_types: false });
test.afterAll(() => sql.end());

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const openBox = (slug: string, seconds = -60) => sql`update boxes set unlock_at = now() + make_interval(secs => ${seconds}::int) where slug = ${slug}`;

/** A person needs a moment; the page takes a faster second tap for half of a double tap. */
const seal = async (page: Page, name: string) => {
  await page.waitForTimeout(600);
  await button(page, name).click();
};

/** Fails the test when a page reports an error. */
const errors: string[] = [];
const watch = (page: Page) => {
  page.on("pageerror", (e) => errors.push(e.message));
  return page;
};
test.beforeEach(({ page }) => void watch(page));
test.afterEach(() => expect(errors.splice(0)).toEqual([]));

/** Collects everything the server sends to this page. */
function record(page: Page) {
  const bodies: Promise<string>[] = [];
  page.on("response", (r) => {
    if (/html|x-component|json|plain/.test(r.headers()["content-type"] ?? "")) bodies.push(r.text().catch(() => ""));
  });
  return async () => (await Promise.all(bodies)).join("\n");
}

async function createBox(page: Page, name: string, another = false) {
  await page.goto("/create");
  if (another) await button(page, "Make another box").click();
  await page.getByLabel("Your name").fill(name);
  await page.getByText("Emerald").click();
  await button(page, "Add a line for your friends").click();
  await page.getByLabel("A line for your friends").fill("Tell me a memory");
  await button(page, "Make my wish box").click();
  const code = await page.getByTestId("code").innerText();
  await expect(page.getByRole("link", { name: "Share on WhatsApp" })).toHaveCount(0); // the code comes first
  await button(page, "I wrote it down").click();
  const share = await page.getByRole("link", { name: "Share on WhatsApp" }).getAttribute("href");
  const slug = /\/b\/([0-9a-z]{10})/.exec(decodeURIComponent(share!))![1];
  return { code, slug, path: `/b/${slug}` };
}

/** Writes a gift up to the point of sending it. */
async function writeGift(page: Page, path: string, gift: string, message: string, name?: string) {
  await page.goto(path);
  await button(page, gift).click();
  await button(page, "Next: your wish").click();
  await page.getByLabel("Your wish", { exact: true }).fill(message);
  if (name) await page.getByLabel("Your name").fill(name);
  else await page.getByRole("switch", { name: "Send without my name" }).click();
}
async function leaveGift(...args: Parameters<typeof writeGift>) {
  await writeGift(...args);
  await seal(args[0], "Seal and send");
  await expect(args[0].getByText(/Your gift is in/)).toBeVisible();
}

test("make a box, collect gifts, wait, then open them", async ({ page, browser }, info) => {
  const shot = (p: Page, n: string) => p.screenshot({ path: info.outputPath(`${n}.png`), fullPage: true });
  await page.goto("/");
  await shot(page, "home");
  const { code, slug, path } = await createBox(page, "Asha");
  await shot(page, "ready");

  const friend = watch(await (await browser.newContext()).newPage());
  await leaveGift(friend, path, "Lantern", "sealed-one <b>bold</b>", "Ravindra");
  await leaveGift(friend, path, "Letter", "sealed-two");
  const visitorSaw = record(friend);
  await friend.goto(path);
  await expect(friend.getByText("2 gifts inside")).toBeVisible();
  await expect(friend.getByText("2 of these gifts are yours.")).toBeVisible();
  await expect(friend.getByText("We kept your card.")).toHaveCount(0);
  await friend.waitForTimeout(1500);
  await shot(friend, "visitor");
  expect(await visitorSaw()).not.toMatch(/sealed-|Ravindra/);

  // Return in a different browser, with the private link the owner sent to themselves
  const owner = watch(await (await browser.newContext()).newPage());
  const ownerSaw = record(owner);
  await owner.goto(`/open#${code.toLowerCase()}`);
  await expect(owner).toHaveURL("/open"); // the code does not stay in the address
  await button(owner, "Open my box").click();
  await expect(owner.getByText("2 gifts inside")).toBeVisible();
  await button(owner, /Lantern, gift 1/).click();
  await expect(owner.getByText("Not until midnight")).toBeVisible();
  await shot(owner, "sealed");
  expect(await ownerSaw()).not.toMatch(/sealed-|Ravindra/);

  await openBox(slug);
  await owner.reload();
  await expect(owner.getByText("Happy New Year, Asha!")).toBeVisible();
  let asked = 0;
  owner.on("request", (r) => void (r.method() === "POST" && asked++));
  await button(owner, "Open the first gift").click();
  const card = owner.getByRole("dialog", { name: "A gift from your wish box" });
  await expect(card.getByTestId("message")).toHaveText("sealed-one <b>bold</b>");
  await expect(card.getByText("From Ravindra")).toBeVisible();
  await owner.waitForTimeout(3000);
  expect(asked).toBe(1); // an open gift is fetched once, not again and again
  await owner.screenshot({ path: info.outputPath("message.png") });
  await card.getByRole("button", { name: "Love it" }).click();
  await expect(card.getByText(/Sent: Love it/)).toBeVisible();
  await card.getByRole("button", { name: "Open the next gift" }).click();
  await expect(card.getByTestId("message")).toHaveText("sealed-two");
  await expect(card.getByText("Anonymous")).toBeVisible();
  await card.getByRole("button", { name: "More" }).click();
  await card.getByRole("button", { name: "Delete this card" }).click();
  await card.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(button(owner, /Letter, gift/)).toHaveCount(0);
  await expect(button(owner, "Lantern, gift 1, opened")).toBeVisible();
  await shot(owner, "opened");

  await owner.getByRole("link", { name: "Keep all my wishes" }).click();
  await expect(owner.getByRole("heading", { name: /Asha.s wishes for 20\d\d/ })).toBeVisible();
  await expect(owner.getByText("sealed-one <b>bold</b>")).toBeVisible();

  // The answer waits on the friend's phone
  await friend.goto(path);
  await expect(friend.getByText(/Asha opened your card: Love it/)).toBeVisible();

  await owner.goto("/my-box");
  await button(owner, "Box settings").click();
  await button(owner, "Delete my box").click();
  await button(owner, "Delete it").click();
  await expect(owner).toHaveURL("/");
  await friend.goto(path);
  await expect(friend.getByText("We could not find this box")).toBeVisible();
});

test("midnight comes while the pages are open", async ({ page, browser }, info) => {
  test.setTimeout(100_000);
  const { slug, path } = await createBox(page, "Meera");
  const friend = watch(await (await browser.newContext()).newPage());
  await leaveGift(friend, path, "Kite", "sealed-until-zero", "Kabir");
  await openBox(slug, 20);
  const seen = record(page);
  await Promise.all([page.goto("/my-box"), friend.goto(path)]);
  await page.waitForTimeout(6000);
  expect(await seen()).not.toMatch(/sealed-|Kabir/);
  await page.screenshot({ path: info.outputPath("counting.png") });
  await expect(button(page, "Open the first gift").first()).toBeVisible({ timeout: 45_000 });
  await page.screenshot({ path: info.outputPath("midnight.png") });
  await expect(friend.getByText(/Meera can open the gifts now/)).toBeVisible();
  await friend.screenshot({ path: info.outputPath("friend.png") });
  await button(page, "Open the first gift").first().click();
  await expect(page.getByTestId("message")).toHaveText("sealed-until-zero");
});

test("a gift survives a lost signal and a reload, and arrives once", async ({ page, browser, context }) => {
  const { slug, path } = await createBox(page, "Dev");
  const friendContext = await browser.newContext();
  const friend = watch(await friendContext.newPage());
  await writeGift(friend, path, "Cake", "still here", "Tara");
  // The phone's own back button goes one step back, and nothing is lost
  await friend.goBack();
  await expect(friend.getByRole("heading", { name: "Choose a card" })).toBeVisible();
  await friend.goForward();
  await expect(friend.getByLabel("Your wish", { exact: true })).toHaveValue("still here");
  await friendContext.setOffline(true);
  await seal(friend, "Seal and send");
  await expect(friend.getByText(/Your card is safe on this phone/)).toBeVisible();
  await friendContext.setOffline(false);
  await friend.reload();
  await expect(friend.getByText("We kept your card.")).toBeVisible();
  await expect(friend.getByLabel("Your wish", { exact: true })).toHaveValue("still here");

  // The gift arrives, but the answer gets lost on the way back
  await friend.route(`**${path}`, async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fetch();
    await route.abort();
  });
  await seal(friend, "Seal and send");
  await expect(button(friend, "Try again")).toBeVisible();
  await friend.unroute(`**${path}`);
  await button(friend, "Try again").click();
  await expect(friend.getByText(/Your gift is in/)).toBeVisible();
  const count = async () => (await sql`select count(*)::int as n from gifts g join boxes b on b.id = g.box_id where b.slug = ${slug}`)[0].n;
  expect(await count()).toBe(1);

  // An owner without a signal keeps the page
  await page.goto("/my-box");
  await context.setOffline(true);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.waitForTimeout(500);
  await expect(page.getByText("1 gift inside")).toBeVisible();
  await context.setOffline(false);

  await friend.reload();
  await button(friend, "Take it back").click();
  await button(friend, "Yes, take it out of the box").click();
  await expect(friend.getByText(/No gifts yet/)).toBeVisible();
  expect(await count()).toBe(0);
});

test("a drawn card arrives with its photo and voice", async ({ page, browser }, info) => {
  test.setTimeout(75_000);
  const { slug, path } = await createBox(page, "Nani");
  const friend = watch(await (await browser.newContext({ permissions: ["microphone"] })).newPage());
  await friend.goto(path);
  await button(friend, "Star").or(button(friend, "Lantern")).first().click();
  await button(friend, "Make it mine").click();
  await button(friend, "Draw").click();
  const paper = (await friend.getByRole("img", { name: /Draw on it/ }).boundingBox())!;
  await friend.mouse.move(paper.x + 30, paper.y + 60);
  await friend.mouse.down();
  await friend.mouse.move(paper.x + 90, paper.y + 110, { steps: 8 });
  await friend.mouse.up();
  await button(friend, "Next: your wish").click();
  await friend.getByLabel("Your wish", { exact: true }).fill("Look what I drew");
  await friend.getByLabel("Your name").fill("Chintu");
  const png = await friend.screenshot();
  await friend.locator("input[type=file]").setInputFiles({ name: "us.png", mimeType: "image/png", buffer: png });
  await expect(button(friend, /Your photo/)).toBeVisible();
  await button(friend, "Say it in your voice").click();
  await friend.waitForTimeout(3000);
  await button(friend, "Stop recording").click();
  await expect(button(friend, "Record again")).toBeVisible();
  await seal(friend, "Seal and send");
  await expect(friend.getByText(/Your gift is in/)).toBeVisible();

  const [{ card }] = await sql`select card from gifts g join boxes b on b.id = g.box_id where b.slug = ${slug}`;
  expect(card.custom.strokes.length).toBe(1);
  await openBox(slug);
  await page.goto("/my-box");
  await button(page, "Open the first gift").click();
  await expect(page.getByTestId("message")).toHaveText("Look what I drew");
  await expect(button(page, "Photo from Chintu. Show it large")).toBeVisible();
  await button(page, /^Play: Voice wish from Chintu, \d+ seconds?$/).click();
  await expect(button(page, /^Pause: Voice wish/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("extras.png") });
});

test("a card of its own travels by its link", async ({ page, browser }, info) => {
  await page.goto("/card");
  // Even when everything is filled in already, a double tap must not seal the card unseen
  await page.evaluate(() => localStorage.setItem("wishbox_name", JSON.stringify("Vivek")));
  await page.reload();
  await button(page, "Next: your wish").dblclick();
  await expect(page.getByLabel("Your name")).toHaveValue("Vivek");
  await page.getByLabel(/Who is it for/).fill("Dadi");
  await page.getByLabel("Your wish", { exact: true }).fill("Come home soon");
  await page.getByLabel("Your name").fill("Vivek");
  await seal(page, "Seal my card");
  await expect(page.getByRole("heading", { name: "Your card is ready" })).toBeVisible();
  const path = (await page.getByRole("link", { name: "Open it myself" }).getAttribute("href"))!;

  const dadi = watch(await (await browser.newContext()).newPage());
  await dadi.goto(path);
  await expect(dadi.getByRole("heading", { name: "A New Year card for Dadi" })).toBeVisible();
  await dadi.waitForTimeout(1000);
  await dadi.screenshot({ path: info.outputPath("envelope.png") });
  await button(dadi, "Open the envelope").click();
  await expect(dadi.getByTestId("message")).toHaveText("Come home soon");
  await expect(dadi.getByText("From Vivek")).toBeVisible();
  await dadi.getByRole("link", { name: "Send one back" }).click();
  await button(dadi, "Next: your wish").click();
  await expect(dadi.getByLabel(/Who is it for/)).toHaveValue("Vivek");

  await button(page, "Delete this card").click();
  await button(page, "Yes, delete it for everyone").click();
  await dadi.goto(path);
  await expect(dadi.getByText("This card is not here any more")).toBeVisible();
});

test("an old tab cannot delete another box of the same phone", async ({ page, context }) => {
  const first = await createBox(page, "Asha");
  await page.goto("/my-box");
  await button(page, "Box settings").click();
  await page.route("**/api/my-box", (route) => route.abort()); // the tab has not noticed yet
  const other = watch(await context.newPage());
  const second = await createBox(other, "Zed", true);
  await button(page, "Delete my box").click();
  await button(page, "Delete it").click();
  await expect(page.getByText("Enter your private code again to do this.")).toBeVisible();
  const left = await sql`select slug from boxes where slug in (${first.slug}, ${second.slug})`;
  expect(left.length).toBe(2);
});

test("a wrong code or a forged session gets nothing", async ({ page, context, request }) => {
  await page.goto("/open");
  await page.getByLabel("Private code").fill("AAAA-BBBB-CCCC");
  await button(page, "Open my box").click();
  await expect(page.getByText(/No box matches that code/)).toBeVisible();
  await context.addCookies([{ name: "wishbox_owner", value: "00000000-0000-0000-0000-000000000000.bad", url: "http://localhost:3177" }]);
  await page.goto("/my-box");
  await expect(page.getByText("Use the private code you saved")).toBeVisible();
  expect((await request.get("/api/my-box")).status()).toBe(401);
  expect((await request.get("/api/gift/00000000-0000-4000-8000-000000000000/photo")).status()).toBe(404);
});

test("shared links have a preview image and stay out of search", async ({ page, request }, info) => {
  const { path } = await createBox(page, "Meera");
  const look = async (address: string) => {
    const html = await (await request.get(address, { headers: { "user-agent": "WhatsApp/2.23" } })).text();
    expect(html).toMatch(/<meta name="robots" content="noindex/);
    expect(html).toContain("Meera&#x27;s wish box");
    const image = new URL(/property="og:image" content="([^"]+)"/.exec(html)![1].replaceAll("&amp;", "&"));
    const res = await request.get(image.pathname + image.search);
    expect(res.headers()["content-type"]).toBe("image/jpeg");
    const body = await res.body();
    expect(body.length).toBeLessThan(300_000); // WhatsApp leaves out larger ones
    return { at: image.pathname, body };
  };
  // Drawn by the owner's phone a moment after the box is made
  await expect.poll(async () => (await look(path)).at, { timeout: 20_000 }).toBe(`/api/box/${path.split("/").pop()}/preview`);
  writeFileSync(info.outputPath("preview.jpg"), (await look(path)).body);
});
