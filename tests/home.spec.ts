import { previewReservation } from "./preview-reservation";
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
    await page.evaluate(() => document.fonts.ready);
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
    }
    await page.locator(".hero .scroll").click();
    await expect.poll(() => page.locator("#story").evaluate(el => Math.abs(el.getBoundingClientRect().top - 76))).toBeLessThan(2);
    await expect(page.locator("html")).not.toHaveClass(/lenis-scrolling/);
    await expect(page.locator("header")).toHaveCSS("background-color","rgb(20, 20, 18)");
    await expect(page.locator("header nav [aria-current]")).toHaveCount(0);
    await page.locator("#experience").scrollIntoViewIfNeeded();
    await expect(page.getByRole("tab",{selected:true})).toContainText("Harvest");
    await page.locator("#menus").scrollIntoViewIfNeeded();
    await button("Wine pairings").click();
    await expect(page.getByText(/Blanc de Blancs/)).toBeVisible();
    await button("Wine pairings").click();
    await page.locator(".gallery-window").scrollIntoViewIfNeeded();
    await expect(page.locator(".gallery-track [aria-current]")).toContainText("Afternoon light");
    await page.locator("#reservations button").click();
    await previewReservation(page);
    await page.keyboard.press("Escape");
    await expect(page.locator("#reservations button")).toBeFocused();
    // The desktop-only photo is lazy on mobile. Wait for dismissal before decoding page images.
    await expect(page.locator("#booking img")).toHaveCount(0);
    await page.locator("footer .wordmark").click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("#reservations > div")).toHaveCSS("opacity","1");
    // Offscreen slides stay lazy. The gallery test brings each one into view and decodes it.
    await page.evaluate(() => Promise.all(Array.from(document.images)
      .filter(img => !img.closest(".gallery-track") || img.getBoundingClientRect().left < innerWidth)
      .map(img => img.decode())));
    await page.screenshot({path:`artifacts/maison-${width}.png`,fullPage:true});
    expect(errors).toEqual([]);
  });
}
