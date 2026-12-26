import { test, expect, type Page } from "@playwright/test";

const url = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const photos = ["candle","sauce","wine"];
const errors = new WeakMap<Page,string[]>();

test.beforeEach(async ({page}) => {
  const messages:string[] = [];
  errors.set(page,messages);
  page.on("pageerror",error => messages.push(error.message));
  page.on("console",message => { if (message.type() === "error") messages.push(message.text()); });
});
test.afterEach(async ({page}) => {
  expect(errors.get(page)).toEqual([]);
});

async function start(page:Page) {
  await page.goto(url);
  await page.locator(".scene img").evaluateAll(images =>
    Promise.all(images.map(img => (img as HTMLImageElement).decode())));
  await expect(page.locator(".controls")).toHaveCSS("opacity","1");
}

async function visibleSlide(page:Page,index:number) {
  const layers = page.locator(".scene > div");
  await expect(page.locator(".count")).toBeVisible();
  await expect(page.locator(".count span")).toHaveText("0"+(index+1));
  await expect(layers.nth(index).locator("img")).toHaveAttribute("src",new RegExp(photos[index]));
  await expect(layers.nth(index).locator("img")).toBeInViewport();
  for (let i=0; i<3; i++) {
    await expect(layers.nth(i)).toHaveCSS("opacity",i===index ? "1" : "0");
  }
}

test("Manual slides, rapid input, keyboard and wraparound", async ({page}) => {
  await start(page);
  const next = page.getByRole("button",{name:"Next photograph"});
  const back = page.getByRole("button",{name:"Previous photograph"});
  await visibleSlide(page,0);
  await next.click();
  await visibleSlide(page,1);
  await back.click();
  await visibleSlide(page,0);
  await back.click();
  await visibleSlide(page,2);
  await next.click();
  await visibleSlide(page,0);
  await next.click({clickCount:7});
  await visibleSlide(page,1);
  await next.press("ArrowRight");
  await visibleSlide(page,2);
  await next.press("ArrowLeft");
  await visibleSlide(page,1);
});

test("Autoplay resets on navigation and respects pause and resume", async ({page}) => {
  test.setTimeout(60000);
  await start(page);
  await page.locator(".hero .text-link").click();
  await expect(page).toHaveURL(url+"/menus");
  await expect(page.locator("main h1")).toHaveText("Menus");
  await page.locator("header .wordmark").click();
  await expect(page).toHaveURL(url+"/");
  await visibleSlide(page,0);
  await expect(page.locator(".count span")).toHaveText("02",{timeout:9000});
  await visibleSlide(page,1);
  await page.waitForTimeout(3200);
  await page.getByLabel("Next photograph").click();
  await visibleSlide(page,2);
  await page.waitForTimeout(3300);
  await visibleSlide(page,2);
  await page.getByLabel("Pause slideshow").click();
  await page.waitForTimeout(7500);
  await visibleSlide(page,2);
  await page.getByLabel("Resume slideshow").click();
  await expect(page.locator(".count span")).toHaveText("01",{timeout:9000});
  await visibleSlide(page,0);
});

test("Header appearance, scroll indicator and reservations", async ({page}) => {
  await start(page);
  const header = page.locator("header");
  const transparent = "rgba(0, 0, 0, 0)";
  await page.mouse.wheel(0,260);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(180);
  await expect(header).toHaveCSS("background-color",transparent);
  await page.locator(".scroll").click();
  await expect.poll(()=>page.locator("#story").evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(76);
  await expect(header).toHaveCSS("background-color","rgb(20, 20, 18)");
  await expect(header.locator("nav [aria-current]")).toHaveCount(0);
  await header.locator(".wordmark").click();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  await expect(header).toHaveCSS("background-color",transparent);
  for (const button of [header.locator(".action"),page.locator(".hero .action")]) {
    await button.click();
    await expect(page.locator("#booking")).toBeVisible();
    await page.getByLabel("Close reservation").click();
    await expect(button).toBeFocused();
  }
});

test.describe("Touch navigation",()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true});
  test("Scroll's right edge scrolls to Our Story without pausing playback",async ({page})=>{
    await page.setViewportSize({width:360,height:740});
    await start(page);
    const scroll = await page.locator(".scroll").boundingBox();
    const playback = await page.getByLabel("Pause slideshow").boundingBox();
    if (!scroll || !playback) throw new Error("Hero controls must be visible");
    const right = scroll.x + scroll.width;
    expect(right).toBeLessThan(playback.x);
    await page.touchscreen.tap(right - 2,scroll.y + scroll.height / 2);
    await expect.poll(()=>page.locator("#story").evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(76);
    await expect(page.getByLabel("Pause slideshow")).toBeVisible();
  });

  test("Mobile menu hands focus to booking and restores scroll",async ({page})=>{
    await start(page);
    const trigger = page.getByLabel("Open navigation");
    await trigger.tap();
    await expect(page.getByLabel("Close navigation")).toBeFocused();
    await page.waitForTimeout(900);
    await page.screenshot({path:"artifacts/hero-menu-390.png"});
    await page.locator("#navigation .action").tap();
    await expect(page.locator("#navigation")).not.toBeVisible();
    await expect(page.locator("#booking")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.tap();
    await page.locator('#navigation a[href="/menus"]').tap();
    await expect(page).toHaveURL(url+"/menus");
    await expect(page.locator("main h1")).toHaveText("Menus");
    await expect(page.locator("#navigation")).not.toBeVisible();
    await page.mouse.wheel(0,200);
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(100);
    await expect(page.locator("html")).not.toHaveClass(/lenis-scrolling/);
    const position = await page.evaluate(()=>scrollY);
    await trigger.tap();
    await page.getByLabel("Close navigation").tap();
    await expect(trigger).toBeFocused();
    await expect(page.locator("html")).not.toHaveCSS("overflow",/hidden|clip/);
    expect(await page.evaluate(()=>scrollY)).toBe(position);
  });

  test("Reduced motion disables autoplay and preserves touch and vertical scrolling",async ({page})=>{
    await page.emulateMedia({reducedMotion:"reduce"});
    await start(page);
    await expect(page.locator(".playback")).toBeHidden();
    await page.waitForTimeout(7500);
    await visibleSlide(page,0);
    await page.getByLabel("Previous photograph").tap();
    await visibleSlide(page,2);
    const session = await page.context().newCDPSession(page);
    async function swipe(dx:number,dy:number) {
      await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:290,y:480}]});
      for (let i=1;i<=10;i++) {
        await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:290+dx*i/10,y:480+dy*i/10}]});
      }
      await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    }
    await swipe(-180,10);
    await visibleSlide(page,0);
    await swipe(5,-200);
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(50);
    await expect(page.locator(".count span")).toHaveText("01");
  });
});
