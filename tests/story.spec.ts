import { expect, test } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  const reduced = width === 375;
  test.describe(`Our Story at ${width}px`, () => {
    test.use({viewport:{width,height}, hasTouch:width < 960, reducedMotion:reduced ? "reduce" : "no-preference"});

    test("Photographs, reveal, story link and browser Back", async ({page}) => {
      const errors:string[] = [];
      page.on("console",msg => { if (msg.type()==="error") errors.push(msg.text()); });
      page.on("pageerror",error => errors.push(error.message));
      const section = page.locator("#story");
      const room = section.locator(".story-room");
      const detail = section.locator(".story-detail");
      const link = section.getByRole("link",{name:/discover our story/i});
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".controls")).toHaveCSS("opacity","1");
      const transforms = () => section.locator("img").evaluateAll(photos =>
        photos.map(photo=>getComputedStyle(photo).transform));
      const before = await transforms();
      await page.locator(".hero .scroll").click();
      if (!reduced) await expect(room).not.toHaveCSS("clip-path","none");
      await expect.poll(() => section.evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(76);
      await expect(room).toHaveCSS("clip-path","none");
      await expect(detail).toHaveCSS("opacity","1");
      await expect(link).toHaveCSS("opacity","1");
      await expect(section.locator("img")).toHaveCount(2);
      await section.locator("img").evaluateAll(images=>Promise.all(images.map(img=>(img as HTMLImageElement).decode())));
      const after = await transforms();
      if (width >= 960) {
        expect(after[0]).not.toBe(before[0]);
        expect(after[1]).not.toBe(before[1]);
      } else expect(after).toEqual(["none","none"]);
      const [main, inset, copy] = await Promise.all([room,detail,section.locator(".story-copy")].map(el=>el.boundingBox()));
      expect(inset!.x).toBeGreaterThan(main!.x);
      expect(inset!.x).toBeLessThan(main!.x+main!.width);
      expect(inset!.y).toBeLessThan(main!.y+main!.height);
      expect(inset!.x+inset!.width <= copy!.x || inset!.y+inset!.height <= copy!.y).toBe(true);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      await section.screenshot({path:`artifacts/story-${width}.png`});
      if (width < 960) await link.tap();
      else if (width === 1440) {
        await link.focus();
        await expect(link).toBeFocused();
        await page.keyboard.press("Enter");
      } else await link.click();
      await expect(page).toHaveURL(base+"/about");
      await expect(page.locator("main h1")).toHaveText("A Story Told Through Taste.");
      await page.goBack();
      await expect(page).toHaveURL(/\/(#story)?$/);
      await expect(section).toBeVisible();
      await expect(section).toBeInViewport();
      if (!reduced) await expect(room).not.toHaveCSS("clip-path","none");
      await expect(room).toHaveCSS("clip-path","none");
      await expect(link).toHaveCSS("opacity","1");
      await expect(detail).toHaveCSS("opacity","1");
      expect(errors).toEqual([]);
    });
  });
}
