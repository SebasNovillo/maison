import { test, expect } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const menu = [
  ["Gougère", "Comté, black pepper", "gougere"],
  ["Lake trout", "Leek, Champagne beurre blanc", "trout"],
  ["Celeriac", "Hazelnut, brown butter", "celeriac"],
  ["Duck breast", "Sour cherry, sauce poivrade", "duck"],
  ["Poached pear", "Pear sorbet, almond tuile", "pear"],
];

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  test.describe("Tasting menu at " + width, () => {
    const touch = width <= 768;
    const reduced = width === 375;
    test.use({viewport:{width,height}, hasTouch:touch, reducedMotion:reduced ? "reduce" : "no-preference"});

    test("Courses, wine pairings, transitions and browser Back", async ({page}) => {
      const section = page.locator("#menus");
      const heading = section.getByRole("heading",{level:2});
      const radios = section.getByRole("radio");
      const pairing = section.getByRole("button",{name:"Wine pairings"});
      const wines = section.locator("#wines");
      const link = section.getByRole("link",{name:/discover our menus/i});
      const frame = section.locator(".dish-frame");
      const caption = section.locator(".dish-caption");
      const choose = (i:number) => touch ? radios.nth(i).tap() : radios.nth(i).click();
      const check = async (i:number) => {
        const [name, ingredients, id] = menu[i];
        await expect(radios.nth(i)).toBeChecked();
        await expect(caption.locator("h3")).toHaveText(name);
        await expect(caption.locator("p")).toHaveText(ingredients);
        await expect(caption.locator("span")).toHaveText("0"+(i+1)+" / 05");
        const photo = frame.getByRole("img");
        await expect(photo).toHaveAttribute("src",new RegExp(id+"[.]"));
        await expect(photo).toHaveCSS("opacity","1");
        await expect(caption).toHaveCSS("opacity","1");
        await expect(section.locator("label:has(:checked) svg")).toHaveCSS("opacity","1");
        await expect(section.locator("label:not(:hover):not(:has(:checked)) svg").first()).toHaveCSS("opacity","0");
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      };
      await page.goto(base);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.locator("h1")).toHaveCSS("opacity","1");
      await expect(heading).toHaveCSS("opacity",reduced ? "1" : "0.4");
      await section.scrollIntoViewIfNeeded();
      await expect(link).toHaveCSS("opacity","1");
      await frame.locator("img").evaluateAll(images=>Promise.all(images.map(img=>(img as HTMLImageElement).decode())));
      await check(0);
      const capture = async (id:string) => {
        await page.mouse.move(0,0);
        await section.screenshot({
          path:"artifacts/tasting-"+width+"-"+id+".png",
          style:"header, .skip { visibility:hidden !important }",
        });
      };
      await capture("gougere");
      const geometry = () => section.evaluate(el=>Array.from(el.querySelectorAll(".dish-frame,label,.text-link"),node=>{
        const rect = node.getBoundingClientRect();
        return [rect.x,Math.round(rect.top-el.getBoundingClientRect().top),rect.width,rect.height];
      }));
      const initial = await geometry();
      for (const i of [1,2,3,4]) {
        await choose(i);
        if (i === 1) {
          const transitions = await section.evaluate(el=>{
            const opacity = (selector:string) => Number(getComputedStyle(el.querySelector(selector)!).opacity);
            return [opacity(".dish-current"),opacity(".dish-caption"),opacity("label:has(:checked) svg"),opacity(".dish-previous")];
          });
          expect(transitions[3]).toBe(1);
          for (const value of transitions.slice(0,3)) {
            if (reduced) expect(value).toBe(1);
            else expect(value).toBeLessThan(1);
          }
        }
        await check(i);
        expect(await geometry()).toEqual(initial);
        if (width === 1440) await capture(menu[i][2]);
      }
      for (const i of [3,0,2,1,4,0,3,3]) await choose(i);
      await check(3);
      if (!touch) {
        await radios.first().hover();
        await expect(section.locator("label").first().locator("svg")).toHaveCSS("opacity","0.45");
        await check(3);
      }
      await radios.nth(3).press("ArrowUp");
      await expect(radios.nth(2)).toBeFocused();
      await check(2);
      await expect(pairing).toHaveAttribute("aria-expanded","false");
      await expect(wines).toHaveCSS("height","0px");
      if (touch) await pairing.tap();
      else await pairing.press("Enter");
      await expect(pairing).toHaveAttribute("aria-expanded","true");
      await expect(pairing.locator("svg")).toHaveCSS("transform",/matrix/);
      await expect(wines).toHaveCSS("opacity","1");
      await wines.scrollIntoViewIfNeeded();
      await expect(wines.getByText(/Champagne Blanc de Blancs.*Sauternes/)).toBeInViewport();
      await check(2);
      await choose(1);
      await check(1);
      await expect(pairing).toHaveAttribute("aria-expanded","true");
      if (width === 1440 || width === 390) await capture("wine");
      await pairing.press("Space");
      await expect(pairing).toHaveAttribute("aria-expanded","false");
      await expect(wines).toHaveCSS("height","0px");
      await expect(pairing.locator("svg")).toHaveCSS("transform","none");
      await check(1);
      if (touch) await link.tap();
      else if (width === 1920) await link.press("Enter");
      else await link.click();
      await expect(page).toHaveURL(base+"/menus");
      await page.goBack();
      await expect(page).toHaveURL(base+"/");
      await choose(4);
      await check(4);
      await choose(0);
      await check(0);
    });
  });
}
