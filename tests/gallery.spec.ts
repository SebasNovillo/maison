import { test, expect } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const captions = ["Afternoon light","At the pass","The finishing touch","From the cellar","Set for the evening","After dusk"];

test("Gallery button names include the action and complete numbered caption", async ({page}) => {
  await page.goto(base);
  const buttons = page.locator(".gallery-track button");
  await expect(buttons).toHaveCount(captions.length);
  for (const [index, title] of captions.entries()) {
    const button = buttons.nth(index);
    const caption = String(index+1).padStart(2,"0")+" "+title;
    await expect(button.locator(".gallery-caption")).toHaveText(caption);
    await expect(button).toHaveAccessibleName("Enlarge "+caption);
  }
});

for (const [width,height] of [[360,740],[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  test.describe("Gallery at "+width, () => {
    const touch = width <= 768;
    test.use({ viewport:{width,height}, hasTouch:touch, reducedMotion:width === 375 ? "reduce" : "no-preference" });

    test("Finite snaps, gestures, fullscreen controls and history", async ({page}) => {
      const errors:string[] = [];
      page.on("pageerror", e=>errors.push(e.message));
      const gallery = page.locator("#gallery");
      const previous = gallery.locator(".gallery-heading button").first();
      const next = gallery.locator(".gallery-heading button").last();
      const items = gallery.locator(".gallery-track button");
      const dialog = gallery.getByRole("dialog");
      const close = dialog.getByRole("button",{name:"Close photograph"});
      const check = async (i:number) => {
        const item = items.nth(i);
        await expect(item).toHaveAttribute("aria-current","true");
        await expect(item).toContainText(captions[i]);
        await expect(gallery.locator(".gallery-heading [aria-live]")).toContainText("0"+(i+1)+" / 06");
        // Check the horizontal snap independently of how much of the tall section fits vertically.
        await expect.poll(()=>item.evaluate(el=>{
          const slide = el.getBoundingClientRect();
          const viewport = el.closest(".gallery-window")!.getBoundingClientRect();
          return slide.left >= viewport.left-1 && slide.right <= viewport.right+1;
        })).toBe(true);
        await expect(item.locator(".gallery-caption")).toHaveCSS("opacity","1");
        await expect.poll(()=>gallery.locator(".gallery-progress").evaluate(el=>
          el.children[0].getBoundingClientRect().width/el.getBoundingClientRect().width)).toBeCloseTo((i+1)/6,2);
        await item.locator("img").evaluate((image:HTMLImageElement)=>image.decode());
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      };
      const shot = async (name:string) => {
        await page.mouse.move(0,0);
        await gallery.screenshot({path:"artifacts/gallery-"+width+"-"+name+".png",style:"header,.skip {visibility:hidden!important}"});
      };
      await page.goto(base);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.locator("h1")).toHaveCSS("opacity","1");
      await gallery.locator(".gallery-foot").scrollIntoViewIfNeeded();
      await expect(gallery.locator(".gallery-foot")).toHaveCSS("opacity","1");
      await gallery.evaluate(el=>el.scrollIntoView());
      await expect(gallery.locator(".gallery-window")).toHaveCSS("opacity","1");
      await expect(items).toHaveCount(6);
      await expect(previous).toBeDisabled();
      await check(0);
      await shot("start");
      await expect(items.nth(2).locator(".gallery-caption")).toHaveCSS("opacity","0");

      const session = await page.context().newCDPSession(page);
      async function swipe(x:number,y:number,dx:number,dy=0) {
        await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
        for (let i=1;i<=12;i++) await session.send("Input.dispatchTouchEvent",{
          type:"touchMove",touchPoints:[{x:x+dx*i/12,y:y+dy*i/12}],
        });
        await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      }
      const rect = (await items.first().boundingBox())!;
      const x = rect.x + rect.width*.85, y = rect.y + rect.height*.5;
      if (touch) await swipe(x,y,-rect.width*.76);
      else {
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x-rect.width*.74,y,{steps:15});
        await page.mouse.up();
      }
      await expect(items.first()).not.toHaveAttribute("aria-current","true");
      await expect(dialog).toBeHidden();
      await expect(previous).toBeEnabled();
      for (let i=0;i<5 && await previous.isEnabled();i++) await previous.click();
      await check(0);
      for (let i=1;i<6;i++) {
        if (touch) await next.tap();
        else await next.click();
        await check(i);
      }
      await expect(next).toBeDisabled();
      if (width === 1440) await shot("end");
      for (let i=0;i<4;i++) await previous.click();
      await check(1);
      await items.nth(1).focus();
      await page.keyboard.press("ArrowRight");
      await check(2);
      await expect(items.nth(2)).toBeFocused();
      if (touch) await items.nth(2).tap();
      else await page.keyboard.press("Enter");
      await expect(close).toBeFocused();
      await expect(dialog.locator("p")).toHaveText(captions[2]);
      await expect(page.locator("html")).toHaveCSS("overflow",/hidden|clip/);
      const top = await page.evaluate(()=>scrollY);
      await page.mouse.wheel(0,380);
      await page.keyboard.press("Tab");
      await expect(dialog.locator(":focus")).toHaveCount(1);
      if (touch) await swipe(width*.8,height/2,-width*.55);
      else await page.keyboard.press("ArrowRight");
      await expect(dialog.locator("p")).toHaveText(captions[3]);
      await dialog.getByLabel("Previous gallery image").click();
      await expect(dialog.locator("p")).toHaveText(captions[2]);
      await dialog.getByRole("img").evaluate((image:HTMLImageElement)=>image.decode());
      expect(await page.evaluate(()=>scrollY)).toBe(top);
      await page.screenshot({path:"artifacts/gallery-"+width+"-viewer.png",animations:"disabled"});
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(items.nth(2)).toBeFocused();
      await expect(page.locator("html")).not.toHaveCSS("overflow",/hidden|clip/);
      await items.nth(2).click();
      await close.click();
      await expect(dialog).toBeHidden();
      await gallery.getByRole("link").click();
      await expect(page).toHaveURL(base+"/gallery");
      await page.goBack();
      await expect(page).toHaveURL(base+"/");
      await gallery.evaluate(el=>el.scrollIntoView());
      await expect(gallery.locator(".gallery-window")).toHaveCSS("opacity","1");
      await next.click();
      await check(1);
      await gallery.locator(".gallery-window").evaluate(el=>el.scrollIntoView({block:"center"}));
      await expect(items.nth(1)).toBeInViewport({ratio:.9});
      if (touch) {
        const box = (await items.nth(1).boundingBox())!;
        const initial = await page.evaluate(()=>scrollY);
        await swipe(width/2,box.y+box.height*.6,2,-140);
        await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(initial+20);
      }
      expect(errors).toEqual([]);
    });
  });
}
