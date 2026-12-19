import { test, expect } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  test.describe("Dinner invitation at " + width, () => {
    const touch = width <= 768;
    const reduced = width === 375;
    test.use({viewport:{width,height}, hasTouch:touch, reducedMotion:reduced ? "reduce" : "no-preference"});

    test("Entrance, image coverage, scrolling and repeated reservations", async ({page}) => {
      const section = page.locator("#reservations");
      const room = section.locator(".dinner-room");
      const image = room.locator("img");
      const button = section.getByRole("button",{name:"Reserve a Table"});
      const dialog = page.locator("#booking");
      const service = section.locator(".dinner-service");
      const errors:string[] = [];
      page.on("pageerror",error=>errors.push(error.message));
      await page.goto(base);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.locator("h1")).toHaveCSS("opacity","1");
      await expect(section.getByRole("heading")).toHaveText("Join us for dinner.");
      await expect(section).toContainText("An evening worth slowing down for.");
      await expect(service).toContainText("Tuesday – Saturday · 5:30–10:00 PM");
      await expect(service.locator("small")).toHaveText("Demo only · No bookings are taken");
      await expect(service).toHaveCSS("opacity",reduced ? "1" : "0.45");

      const geometry = () => section.evaluate(el=>{
        const box = el.getBoundingClientRect();
        const picture = el.querySelector("img")!.getBoundingClientRect();
        return {
          width:box.width,height:box.height,top:Math.round(box.y+scrollY),
          covers:picture.top <= box.top && picture.bottom >= box.bottom &&
            picture.left <= box.left && picture.right >= box.right,
        };
      });
      const before = await geometry();
      expect(before.covers).toBe(true);
      const transform = () => room.evaluate(el=>getComputedStyle(el).transform);
      const initial = await transform();
      const samples = await section.evaluate(async el=>{
        el.scrollIntoView({block:"center"});
        const values = [];
        const label = el.querySelector(".label")!;
        const info = el.querySelector(".dinner-service")!;
        for(let i=0;i<20;i++) {
          await new Promise(requestAnimationFrame);
          values.push([Number(getComputedStyle(label).opacity),Number(getComputedStyle(info).opacity)]);
        }
        return values;
      });
      if (reduced) expect(samples.every(([a,b])=>a===1 && b===1)).toBe(true);
      else expect(samples.some(([a,b])=>a>b && b<1)).toBe(true);
      await expect(service).toHaveCSS("opacity","1");
      await image.evaluate((img:HTMLImageElement)=>img.decode());
      expect(await geometry()).toEqual(before);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      if (touch) expect(await transform()).toBe("none");
      else expect(await transform()).not.toBe(initial);
      await expect(button).toBeInViewport({ratio:1});
      expect(await button.evaluate(el=>{
        const b=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
      })).toBe(true);
      await section.screenshot({path:"artifacts/dinner-"+width+".png"});

      for (const activation of ["pointer","Enter","Space"]) {
        if (activation === "pointer") {
          if (touch) await button.tap();
          else {
            await button.hover();
            await expect(button.locator("svg")).toHaveCSS("transform",/matrix/);
            await button.click();
          }
        } else {
          await button.press(activation);
        }
        await expect(dialog).toBeVisible();
        await expect(page.locator("dialog[open]")).toHaveCount(1);
        await expect(page.locator("html")).toHaveCSS("overflow",/hidden|clip/);
        if (activation === "pointer") {
          await page.screenshot({path:"artifacts/dinner-modal-"+width+".png"});
          await dialog.getByRole("button",{name:"Preview reservation"}).click();
          await expect(dialog.locator("output")).toContainText("Sample seating");
          await dialog.getByRole("button",{name:"Close reservation"}).click();
        } else await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(button).toBeFocused();
        await expect(page.locator("html")).not.toHaveCSS("overflow",/hidden|clip/);
      }
      await expect(button).toHaveCSS("outline-style","solid");
      await page.mouse.move(0,0);
      const middle = await transform();
      const position = await page.evaluate(()=>scrollY);
      await page.mouse.wheel(0,260);
      await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(position+50);
      await expect(page.locator("html")).not.toHaveClass(/lenis-scrolling/);
      if (!touch) expect(await transform()).not.toBe(middle);
      expect(await geometry()).toEqual(before);
      await expect(page.locator("footer")).toBeInViewport();
      await page.screenshot({path:"artifacts/dinner-footer-"+width+".png"});
      expect(errors).toEqual([]);
    });
  });
}
