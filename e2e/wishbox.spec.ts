import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

test.describe.configure({ mode: "parallel" });
// Named statements cannot disturb the app's own connection to the local database.
const sql = postgres(process.env.E2E_DATABASE_URL!, { max: 1, prepare: true, fetch_types: false });
test.afterAll(() => sql.end());

/** Collects everything the server sends to this page. */
function record(page: Page) {
  const bodies: Promise<string>[] = [];
  page.on("response", (r) => {
    if (/html|x-component|json|plain/.test(r.headers()["content-type"] ?? "")) bodies.push(r.text().catch(() => ""));
  });
  return async () => (await Promise.all(bodies)).join("\n");
}

async function createBox(page: Page, name: string) {
  await page.goto("/create");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel(/Greeting/).fill("Tell me a memory");
  await page.getByText("Emerald").click();
  await page.getByRole("button", { name: "Make my wish box" }).click();
  const code = await page.getByTestId("code").innerText();
  await expect(page.getByRole("link", { name: "Share on WhatsApp" })).toHaveCount(0);
  await page.getByLabel("I have saved my code").check();
  const link = await page.getByText(/\/b\/[0-9a-z]{10}$/).innerText();
  return { code, path: new URL(link).pathname };
}

async function leaveGift(page: Page, path: string, gift: string, message: string, name?: string, own = false) {
  await page.goto(path);
  await page.getByText(gift, { exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  if (own) {
    await page.getByRole("button", { name: "Make my own" }).click();
    await page.getByRole("button", { name: "Add Heart" }).click();
    await page.getByRole("button", { name: "Bigger" }).click();
    const face = (await page.getByRole("group", { name: "Your card" }).boundingBox())!;
    await page.getByRole("button", { name: "Draw", exact: true }).click();
    await page.mouse.move(face.x + 40, face.y + 200);
    await page.mouse.down();
    await page.mouse.move(face.x + 90, face.y + 230, { steps: 5 });
    await page.mouse.move(face.x + 200, face.y + 190, { steps: 5 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Words", exact: true }).click();
  } else await page.getByTitle("Diya light").click();
  await page.getByLabel("Words on the cover").fill("sealed-title");
  await page.getByText("Street Parade", { exact: true }).last().click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel("Message inside").fill(message);
  if (name) await page.getByLabel("Your name").fill(name);
  else await page.getByLabel("Send anonymously").check();
  await page.getByRole("button", { name: "Send gift" }).click();
  await expect(page.getByText(/Your gift is in/)).toBeVisible();
}

test("make a box, collect gifts, wait, then open them", async ({ page, browser }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = (p: Page, n: string) => p.screenshot({ path: info.outputPath(`${n}.png`), fullPage: true });
  await page.goto("/");
  await shot(page, "home");
  const { code, path } = await createBox(page, "Asha");
  await shot(page, "ready");

  const friendContext = await browser.newContext();
  const friend = await friendContext.newPage();
  await leaveGift(friend, path, "Lantern", "sealed-one <b>bold</b>", "Ravindra", true);
  await leaveGift(friend, path, "Letter", "sealed-two");
  const visitorSaw = record(friend);
  await friend.goto(path);
  await expect(friend.getByText("2 gifts inside")).toBeVisible();
  await friend.waitForTimeout(2500);
  await shot(friend, "visitor");
  expect(await visitorSaw()).not.toMatch(/sealed-|Ravindra/);

  // Return in a different browser, using the code only
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  owner.on("pageerror", (e) => errors.push(e.message));
  const ownerSaw = record(owner);
  await owner.goto("/open");
  await owner.getByLabel("Private code").fill(code.toLowerCase());
  await owner.getByRole("button", { name: "Open my box" }).click();
  await expect(owner.getByRole("timer")).toBeVisible();
  await owner.getByRole("button", { name: /Lantern, gift 1/ }).click();
  await expect(owner.getByText("This card is sealed until midnight on New Year.")).toBeVisible();
  await owner.getByRole("button", { name: "Close" }).click();
  await expect(owner.getByRole("button", { name: /Letter, gift 2/ })).toBeVisible();
  await shot(owner, "sealed");
  expect(await ownerSaw()).not.toMatch(/sealed-|Ravindra/);

  await sql`update boxes set unlock_at = now() - interval '1 minute' where slug = ${path.split("/").pop()!}`;
  await owner.reload();
  await expect(owner.getByText("Happy New Year, Asha!")).toBeVisible();
  await owner.getByRole("button", { name: /Lantern, gift 1/ }).click();
  await expect(owner.getByTestId("message")).toHaveText("sealed-one <b>bold</b>");
  await expect(owner.getByText("From Ravindra")).toBeVisible();
  await expect(owner.getByText("sealed-title")).toBeHidden(); // the cover has swung open
  await expect(owner.locator("dialog polyline")).toHaveCount(1); // the drawing arrived
  await owner.waitForTimeout(600);
  await owner.screenshot({ path: info.outputPath("message.png") });
  await owner.getByRole("button", { name: "Close" }).click();
  await expect(owner.getByRole("button", { name: /Lantern, gift 1, opened/ })).toBeVisible();
  await shot(owner, "opened");

  await owner.getByRole("button", { name: /Letter, gift 2/ }).click();
  await owner.getByRole("button", { name: "Delete this gift" }).click();
  await owner.getByRole("button", { name: "Delete for good?" }).click();
  await expect(owner.getByRole("button", { name: /Letter, gift/ })).toHaveCount(0);

  await owner.getByRole("button", { name: "Delete my box" }).click();
  await owner.getByRole("button", { name: "Delete my box" }).last().click();
  await expect(owner).toHaveURL("/");
  await friend.goto(path);
  await expect(friend.getByText("We could not find this box")).toBeVisible();
  expect(errors).toEqual([]);
  await friendContext.close();
  await ownerContext.close();
});

test("a wrong code or a forged session gets nothing", async ({ page, context }) => {
  await page.goto("/open");
  await page.getByLabel("Private code").fill("AAAA-BBBB-CCCC");
  await page.getByRole("button", { name: "Open my box" }).click();
  await expect(page.getByText(/No box matches that code/)).toBeVisible();
  await context.addCookies([{ name: "wishbox_owner", value: "00000000-0000-0000-0000-000000000000.bad", url: "http://localhost:3177" }]);
  await page.goto("/my-box");
  await expect(page.getByText("Enter your code to see your box")).toBeVisible();
});

test("shared links have a preview image and stay out of search", async ({ page, request }, info) => {
  const { path } = await createBox(page, "Meera");
  const html = await (await request.get(path, { headers: { "user-agent": "WhatsApp/2.23" } })).text();
  expect(html).toMatch(/<meta name="robots" content="noindex/);
  expect(html).toContain("Meera’s wish box".replace("’", "&#x27;"));
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  const res = await request.get(new URL(image!.replaceAll("&amp;", "&")).pathname);
  expect(res.headers()["content-type"]).toBe("image/png");
  (await import("node:fs")).writeFileSync(info.outputPath("preview.png"), await res.body());
});
