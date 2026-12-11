import { test, expect } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  test(`Homepage at ${width}`, async ({page}) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => { if(msg.type() === "error") errors.push(msg.text()); });
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion: width === 375 ? "reduce" : "no-preference"});
    await page.goto(base);
    await expect(page.locator("h1")).toHaveText("Maison");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, img => {
        img.loading = "eager";
        return img.decode();
      }));
    });
    await expect(page.locator("h1")).toHaveCSS("opacity","1");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const button = (name:string) => page.getByRole("button",{name, exact:true});
    await button("Next photograph").click();
    await expect(page.locator(".controls .sr-only")).toContainText("chef");
    await button("Previous photograph").click();
    if(width < 960) {
      const trigger = button("Open navigation");
      await trigger.click();
      await expect(button("Close navigation")).toBeFocused();
      await expect(page.locator("html")).toHaveCSS("overflow", /hidden|clip/);
      await page.mouse.wheel(0,500);
      await page.waitForTimeout(250);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await trigger.click();
      await page.locator("#navigation a").first().click();
    } else {
      await page.locator("header nav a").first().click();
    }
    async function landed(id:string) {
      await expect.poll(() => page.locator(id).evaluate(el => Math.abs(el.getBoundingClientRect().top - 76))).toBeLessThan(2);
      await expect(page.locator("html")).not.toHaveClass(/lenis-scrolling/);
    }
    await landed("#story");
    await page.locator("#story a").click();
    await landed("#experience");
    await page.locator("#experience a").click();
    await landed("#menus");
    await page.locator("summary").click();
    await expect(page.getByText(/Blanc de Blancs/)).toBeVisible();
    await page.locator("summary").click();
    await page.locator("#reservations button").click();
    await button("Preview reservation").click();
    await expect(page.locator("output")).toContainText("Sample seating");
    await page.keyboard.press("Escape");
    await expect(page.locator("#reservations button")).toBeFocused();
    await page.locator("footer .wordmark").click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("#reservations > div")).toHaveCSS("opacity","1");
    await page.screenshot({path:`artifacts/maison-${width}.png`,fullPage:true});
    expect(errors).toEqual([]);
  });
}


