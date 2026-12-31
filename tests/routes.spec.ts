import { previewReservation } from "./preview-reservation";
import { test, expect, type Page } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const names = ["Our Story","The Experience","Menus","Gallery"];
const routes = ["/about","/experience","/menus","/gallery"];
const errors = new WeakMap<Page,string[]>();

test.beforeEach(({page}) => {
  const log:string[] = [];
  errors.set(page,log);
  page.on("pageerror",error => log.push(error.message));
  page.on("console",message => {
    if (message.type() === "error" || /hydration failed/i.test(message.text())) log.push(message.text());
  });
});
test.afterEach(({page}) => {
  expect(errors.get(page)).toEqual([]);
});

async function destination(page:Page, path:string) {
  const home = path === "/";
  const name = home ? "Maison" : names[routes.indexOf(path)];
  await expect(page).toHaveURL(base+path);
  await expect(page.locator("main h1")).toHaveText(path==="/about" ? "A Story Told Through Taste." : name);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page).toHaveTitle(path==="/about" ? "Our Story | Maison" : new RegExp(home ? "^Maison" : "^"+name+" — Maison"));
  await expect(page.locator("header")).toHaveCount(1);
  await expect(page.locator("footer")).toHaveCount(1);
  await expect(page.locator("#booking")).toHaveCount(1);
  const active = page.locator('header > nav [aria-current="page"]');
  if (home) await expect(active).toHaveCount(0);
  else {
    await expect(active).toHaveText(name);
    await expect(page.locator("header")).toHaveCSS("background-color","rgb(20, 20, 18)");
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
}

async function booking(page:Page) {
  await expect(page.locator("#booking")).toBeVisible();
  await previewReservation(page);
  await page.keyboard.press("Escape");
  await expect(page.locator("#booking")).toBeHidden();
  await expect(page.locator("html")).not.toHaveCSS("overflow",/hidden|clip/);
}

test("Our Story has seven named sections in narrative order at every layout width",async ({page})=>{
  await page.goto(base+"/about");
  const main = page.getByRole("main");
  await expect(main).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
  const sections = main.getByRole("region");
  await expect(sections).toHaveCount(7);
  await expect(sections.getByRole("heading")).toHaveText([
    "A Story Told Through Taste.",
    "Every great table begins with a story.",
    "Simplicity is not the absence of complexity. It is its refinement.",
    "The People Behind Maison",
    "The Art of Simplicity",
    "Rooted in Chicago. Inspired by the world.",
    "The story continues at the table.",
  ]);
  await expect(sections.nth(4).getByRole("listitem")).toHaveText([
    "The Ingredient.", "The Technique.", "The Detail.", "The Plate.",
  ]);
  await page.evaluate(()=>document.fonts.ready);
  for (const width of [320,360,390,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});

test("The Maison wordmark interrupts an active Hero scroll",async ({page})=>{
  await page.goto(base);
  const root = page.locator("html");
  await expect(root).toHaveClass(/\blenis\b/);
  await page.locator(".scroll").click();
  await page.waitForFunction(()=>scrollY > 0 && document.documentElement.classList.contains("lenis-scrolling"));
  await page.locator("header .wordmark").click();
  await expect(root).not.toHaveClass(/lenis-scrolling/);
  await expect(page).toHaveURL(base+"/");
  expect(await page.evaluate(()=>scrollY)).toBe(0);
});

test("Desktop link order, underline, active route, wordmark and carousel re-entry",async ({page})=>{
  await page.goto(base);
  const links = page.locator("header > nav a");
  await expect(links).toHaveText(names);
  await expect(page.locator("footer nav a")).toHaveText(["Home",...names]);
  const line = () => links.first().evaluate(el=>getComputedStyle(el,"::after").transform);
  await expect.poll(line).toContain("matrix(0,");
  await links.first().hover();
  await expect.poll(line).toContain("matrix(1,");
  const header = await page.locator("header").elementHandle();
  for (const [i,path] of routes.entries()) {
    await page.getByLabel("Next photograph").click();
    await expect(page.locator(".scene .current img")).toHaveAttribute("alt",/chef/);
    await expect(page.locator(".scene .current")).toHaveCSS("opacity","1");
    await links.nth(i).click();
    await destination(page,path);
    if (i===0) await page.screenshot({path:"artifacts/about-desktop.png",fullPage:true});
    await expect(page.locator(".hero")).toHaveCount(0);
    await page.locator("header").getByRole("link",{name:"Maison home"}).click();
    await destination(page,"/");
    await expect(page.locator(".count span")).toHaveText("01");
    await expect(page.locator(".scene .current img")).toHaveAttribute("alt",/candlelit/);
    expect(await header!.evaluate(node=>node.isConnected)).toBe(true);
  }
});

test("Direct visits, refresh and reservation preview on each page",async ({page})=>{
  for(const path of ["/",...routes]){
    expect((await page.goto(base+path))?.status()).toBe(200);
    await destination(page,path);
    expect((await page.reload())?.status()).toBe(200);
    await destination(page,path);
    await page.locator("header > .action").click();
    await booking(page);
    await expect(page.locator("header > .action")).toBeFocused();
  }
});

test("Exploration links, footer and browser history", async ({page})=>{
  await page.goto(base);
  await page.locator("#story .text-link").click();
  await destination(page,"/about");
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await page.locator('footer a[href="/gallery"]').click();
  await destination(page,"/gallery");
  await page.goBack();
  await destination(page,"/about");
  await page.goForward();
  await destination(page,"/gallery");
  await page.locator("footer .wordmark").click();
  await destination(page,"/");
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await page.locator("#experience .text-link").click();
  await destination(page,"/experience");
});

test.describe("Small mobile menu",()=>{
  test.use({viewport:{width:375,height:568},hasTouch:true});
  test("Home first, all destinations, active page, scroll release and reservations",async ({page})=>{
    await page.goto(base);
    const trigger = page.getByLabel("Open navigation");
    const menu = page.locator("#navigation");
    const items = menu.locator("a");
    let current = "Home";
    for(const [i,path] of [...routes,"/"].entries()){
      await trigger.tap();
      await expect(page.getByLabel("Close navigation")).toBeFocused();
      await expect(items).toHaveText(["Home",...names]);
      await expect(menu.locator('[aria-current="page"]')).toHaveText(current);
      await expect(page.locator("html")).toHaveCSS("overflow",/hidden|clip/);
      if(i===0){
        await page.waitForTimeout(950);
        await page.screenshot({path:"artifacts/menu-375-short.png"});
      }
      await menu.locator(".action").tap();
      await booking(page);
      await expect(trigger).toBeFocused();
      await trigger.tap();
      await items.nth((i+1)%5).tap();
      await destination(page,path);
      await expect(menu).toBeHidden();
      await expect(trigger).toHaveAttribute("aria-expanded","false");
      await expect(page.locator("html")).not.toHaveCSS("overflow",/hidden|clip/);
      current = names[i] ?? "Home";
    }
    await page.locator(".hero .scroll").tap();
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(400);
    await trigger.tap();
    await items.first().tap();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(base+"/");
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
    await page.setViewportSize({width:375,height:360});
    await trigger.tap();
    await menu.locator(".action").scrollIntoViewIfNeeded();
    await expect.poll(()=>menu.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
    await menu.locator(".action").tap();
    await booking(page);
  });
});
