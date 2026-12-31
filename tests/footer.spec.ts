import { expect, test } from "@playwright/test";
import { previewReservation } from "./preview-reservation";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const routes = ["/about","/experience","/menus","/gallery","/"];
const labels = ["Our Story","The Experience","Menus","Gallery","Home"];

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  test.describe("Footer at "+width,()=>{
    const touch = width<=768, reduced = width===375;
    test.use({viewport:{width,height},hasTouch:touch,reducedMotion:reduced ? "reduce" : "no-preference"});

    test("Reveal, spacing, reservation preview, return to top and routes",async({page})=>{
      const errors:string[] = [];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",msg=>{if(msg.type()==="error") errors.push(msg.text());});
      const footer = page.getByRole("contentinfo");
      const brand = footer.locator(".foot-brand");
      const reserve = footer.getByRole("button",{name:"Reserve a Table"});
      const top = footer.getByRole("button",{name:"Back to top"});
      await page.goto(base);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.locator("h1")).toHaveCSS("opacity","1");
      await expect(brand).toHaveCSS("opacity",reduced ? "1" : "0.55");
      const frames = await footer.evaluate(async el=>{
        el.scrollIntoView({block:"end"});
        const values = [];
        for(let frame=0;frame<18;frame++) {
          await new Promise(requestAnimationFrame);
          values.push([".foot-brand",".foot-social"].map(selector=>
            Number(getComputedStyle(el.querySelector(selector)!).opacity)));
        }
        return values;
      });
      if (reduced) expect(frames.flat().every(n=>n===1)).toBe(true);
      else expect(frames.some(([first,last])=>first>last && first<1)).toBe(true);
      await expect(brand).toHaveCSS("opacity","1");
      await expect(footer.locator(".foot-social")).toHaveCSS("opacity","1");
      await expect(footer.locator(".wordmark")).toHaveText("Maison");
      await expect(footer.locator(".foot-grid > *")).toHaveCount(4);
      const credits = footer.locator(".foot-grid + .credits");
      await expect(credits).toHaveCSS("border-top-width","1px");
      const gap = await credits.evaluate(bar=>{
        const groups = Array.from(bar.previousElementSibling!.children);
        return bar.getBoundingClientRect().top - Math.max(...groups.map(group=>group.getBoundingClientRect().bottom));
      });
      expect(gap).toBeGreaterThanOrEqual(24);
      expect(gap).toBeLessThanOrEqual(57);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      await expect(footer.locator("nav a")).toHaveText(["Home",...labels.slice(0,4)]);
      await footer.screenshot({path:"artifacts/footer-"+width+".png",style:"header,.skip {visibility:hidden!important}"});

      const story = footer.getByRole("link",{name:"Our Story"});
      const underline = ()=>story.evaluate(node=>getComputedStyle(node,"::after").transform);
      if (!touch) {
        await expect.poll(underline).toContain("matrix(0,");
        await story.hover();
        await expect.poll(underline).toContain("matrix(1,");
        await reserve.hover();
        await expect(reserve.locator("svg")).toHaveCSS("transform",/matrix/);
        await page.mouse.move(0,0);
      }
      await story.focus();
      await page.keyboard.press("Tab");
      const experience = footer.getByRole("link",{name:"The Experience"});
      await expect(experience).toBeFocused();
      await expect(experience).toHaveCSS("outline-style","solid");
      if(touch) await reserve.tap();
      else await reserve.press("Enter");
      await expect(page.locator("dialog[open]")).toHaveId("booking");
      await previewReservation(page);
      await page.getByRole("button",{name:"Back to Maison"}).click();
      await expect(reserve).toBeFocused();
      await expect(page.locator("#booking")).toBeHidden();

      await top.scrollIntoViewIfNeeded();
      const from = await page.evaluate(()=>scrollY);
      if (touch) await top.tap();
      else await top.press("Space");
      if (!reduced) await expect.poll(()=>page.evaluate(start=>scrollY>0 && scrollY<start,from),{intervals:[16,32,64]}).toBe(true);
      await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
      expect(from).toBeGreaterThan(height);
      await expect(page.locator("header .wordmark")).toBeFocused();
      await expect(page).toHaveURL(base+"/");

      for (const [index,route] of routes.entries()) {
        const link = footer.getByRole("link",{name:labels[index], exact:true});
        if (touch) await link.tap();
        else await link.click();
        await expect(page).toHaveURL(base+route);
        const heading = route==="/about" ? "A Story Told Through Taste." : labels[index];
        await expect(page.locator("main h1")).toHaveText(route==="/" ? "Maison" : heading);
        await expect(link).toHaveAttribute("aria-current","page");
        if (route==="/about") {
          await top.click();
          await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
          await expect(page).toHaveURL(base+route);
        }
      }
      expect(errors).toEqual([]);
    });
  });
}

test("Static footer works without JavaScript",async({browser})=>{
  const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    await page.goto(base);
    const footer = page.locator("footer");
    await expect(footer.locator(".foot-brand")).toHaveCSS("opacity","1");
    const notice = footer.locator("noscript p");
    await expect(notice).toBeVisible();
    expect(await notice.innerText()).toBe("Enable JavaScript to preview a reservation.");
    await expect(footer.locator(".action")).toBeHidden();
    await footer.locator(".foot-top").click();
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
    await footer.locator('a[href="/about"]').click();
    await expect(page.locator("main h1")).toHaveText("A Story Told Through Taste.");
  } finally {
    await page.close();
  }
});
