import { expect, test } from "@playwright/test";
import { previewReservation } from "./preview-reservation";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const routes = ["/about","/experience","/menus","/gallery","/"];
const labels = ["Our Story","The Experience","Menus","Gallery","Home"];

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  test.describe("Footer at "+width,()=>{
    const touch = width<=768, reduced = width===375;
    test.use({viewport:{width,height},hasTouch:touch,reducedMotion:reduced ? "reduce" : "no-preference"});

    test("Reveal, signature, reservation preview, return to top and routes",async({page})=>{
      const errors:string[] = [];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",msg=>{if(msg.type()==="error") errors.push(msg.text());});
      const footer = page.getByRole("contentinfo");
      const signature = footer.locator(".foot-signature");
      const reserve = footer.getByRole("button",{name:"Reserve a Table"});
      const top = footer.getByRole("button",{name:"Back to top"});
      await page.goto(base);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.locator("h1")).toHaveCSS("opacity","1");
      await expect(signature).toHaveCSS("opacity",reduced ? "1" : "0.35");
      const frames = await footer.evaluate(async el=>{
        el.scrollIntoView({block:"end"});
        const values = [];
        for(let frame=0;frame<18;frame++) {
          await new Promise(requestAnimationFrame);
          values.push([".foot-brand",".foot-social",".foot-signature"].map(selector=>
            Number(getComputedStyle(el.querySelector(selector)!).opacity)));
        }
        return values;
      });
      if (reduced) expect(frames.flat().every(n=>n===1)).toBe(true);
      else expect(frames.some(([first,last,mark])=>first>last && mark>.35 && mark<1)).toBe(true);
      await expect(signature).toHaveCSS("opacity","1");
      await expect(footer.locator(".foot-social")).toHaveCSS("opacity","1");
      expect(await signature.locator("text").evaluate((el:SVGTextElement)=>{
        // SVG getBBox includes font descent even for capitals. Measure the ink of each letter.
        const ctx=document.createElement("canvas").getContext("2d")!;
        const style=getComputedStyle(el);
        ctx.font=style.fontSize+" "+style.fontFamily;
        return el.getEndPositionOfChar(el.getNumberOfChars()-1).x>1100 && Array.from(el.textContent!).every((letter,i)=>{
          const {x,y}=el.getStartPositionOfChar(i);
          const ink=ctx.measureText(letter);
          return x-ink.actualBoundingBoxLeft>=0 && x+ink.actualBoundingBoxRight<=1200 &&
            y-ink.actualBoundingBoxAscent>=0 && y+ink.actualBoundingBoxDescent<=190;
        });
      })).toBe(true);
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
        await expect(page.locator("main h1")).toHaveText(route==="/" ? "Maison" : labels[index]);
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
    await expect(footer.locator(".foot-signature")).toHaveCSS("opacity","1");
    const notice = footer.locator("noscript p");
    await expect(notice).toBeVisible();
    expect(await notice.innerText()).toBe("Enable JavaScript to preview a reservation.");
    await expect(footer.locator(".action")).toBeHidden();
    await footer.locator(".foot-top").click();
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
    await footer.locator('a[href="/about"]').click();
    await expect(page.locator("main h1")).toHaveText("Our Story");
  } finally {
    await page.close();
  }
});
