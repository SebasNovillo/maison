import { expect, test } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const stages = [
  ["Harvest","morning’s delivery","harvest","Fresh herbs"],
  ["Craft","leeks slowly","kitchen","A chef"],
  ["Service","your pace","service","Warm wall lamps"],
];

for (const [width,height] of [[375,812],[390,844],[768,1024],[1440,900],[1920,1080]]) {
  const touch = width < 960;
  const reduced = width === 375;

  test.describe(`The Experience at ${width}px`, () => {
    test.use({viewport:{width,height},hasTouch:touch,reducedMotion:reduced ? "reduce" : "no-preference"});

    test("Culinary stages, keyboard, motion, rapid input and return", async ({page}) => {
      test.setTimeout(60000);
      const errors:string[] = [];
      page.on("console",message => { if (message.type()==="error") errors.push(message.text()); });
      page.on("pageerror",error => errors.push(error.message));
      await page.goto(base);
      const root = page.locator("#experience");
      const tabs = root.getByRole("tab");
      const line = root.locator(".stage-line");
      const photo = root.locator(".stage-photos");
      const panel = root.getByRole("tabpanel");
      const cta = root.getByRole("link",{name:/discover the experience/i});
      await expect(tabs).toHaveText(["01Harvest","02Craft","03Service"]);
      await page.evaluate(()=>document.fonts.ready);
      await root.evaluate(el=>el.scrollIntoView());
      await root.locator("img").evaluateAll(list=>Promise.all(list.map(img=>(img as HTMLImageElement).decode())));
      await expect(cta).toHaveCSS("opacity","1");
      await expect(photo).toHaveCSS("clip-path","none");
      await expect(root.locator("h2")).toBeVisible();

      const layout = () => root.evaluate(section => {
        const top = section.getBoundingClientRect().top;
        return [section,...section.querySelectorAll("h2,.stage-tabs,.stage-photos,.stage-copy,.text-link")].map(el=>{
          const r = el.getBoundingClientRect();
          return [r.x,r.y-top,r.width,r.height].map(Math.round);
        });
      });
      const original = await layout();
      const choose = async (i:number) => touch ? tabs.nth(i).tap() : tabs.nth(i).click();
      async function verify(i:number) {
        const [name,copy,image,alt] = stages[i];
        const tab = tabs.nth(i);
        await expect(root.getByRole("tab",{selected:true})).toContainText(name);
        await expect(panel).toHaveAttribute("id",`chapter-0${i+1}`);
        await expect(panel).toContainText(copy);
        await expect(panel).toHaveCSS("opacity","1");
        const picture = photo.getByRole("img");
        await expect(picture).toHaveAttribute("alt",new RegExp(alt));
        await expect(picture).toHaveAttribute("src",new RegExp(image));
        await expect(photo.locator(".stage-active")).toHaveCSS("opacity","1");
        await expect.poll(async () => Math.abs((await tab.boundingBox())!.x-(await line.boundingBox())!.x)).toBeLessThan(1);
        expect(await layout()).toEqual(original);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
        if (width === 1440 || width === 390) {
          await page.mouse.move(0,0);
          await root.screenshot({path:`artifacts/experience-${width}-${name.toLowerCase()}.png`});
        }
      }
      await verify(0);
      if (width === 768 || width === 1920 || reduced) await root.screenshot({path:`artifacts/experience-${width}.png`});
      const start = (await line.boundingBox())!;
      await choose(1);
      const frame = await root.evaluate(async section => {
        const get = (selector:string) => section.querySelector(selector)!;
        const samples = [];
        for (let n=0;n<18;n++) {
          await new Promise(requestAnimationFrame);
          samples.push({
            x:get(".stage-line").getBoundingClientRect().x,
            photo:Number(getComputedStyle(get(".stage-active")).opacity),
            old:Number(getComputedStyle(get(".stage-previous")).opacity),
            copy:Number(getComputedStyle(get('[role="tabpanel"][aria-hidden="false"]')).opacity),
          });
        }
        return samples;
      });
      if (reduced) {
        expect(frame.every(f=>f.photo===1 && f.copy===1 && f.old===0)).toBe(true);
        await expect(root.locator(".stage-track")).toHaveCSS("transform","none");
      } else {
        expect(frame.some(f=>f.photo>0 && f.photo<1 && f.old===1)).toBe(true);
        expect(frame.some(f=>f.copy>0 && f.copy<1)).toBe(true);
        expect(frame.some(f=>f.x>start.x && f.x<start.x+start.width)).toBe(true);
      }
      await verify(1);
      await choose(2);
      await verify(2);
      await choose(0);
      await expect(panel).toContainText(stages[0][1]);
      for (const index of [2,1,2,0,2,1]) await choose(index);
      await expect(panel).toContainText(stages[1][1]);
      await expect(photo.locator(".stage-active")).toHaveCSS("opacity","1");
      await expect(photo.getByRole("img")).toHaveAttribute("src",/kitchen/);
      await tabs.nth(1).focus();
      for(const [key,index] of [["End",2],["ArrowRight",0],["ArrowLeft",2],["Home",0]] as const) {
        await page.keyboard.press(key);
        await expect(tabs.nth(index)).toBeFocused();
        await expect(tabs.nth(index)).toHaveAttribute("aria-selected","true");
        await expect(panel).toContainText(stages[index][1]);
      }
      if (touch) await cta.tap();
      else if (width===1440) await cta.press("Enter");
      else await cta.click();
      await expect(page).toHaveURL(base+"/experience");
      await expect(page.locator("main h1")).toHaveText("The Experience");
      await page.goBack();
      await expect(page).toHaveURL(base+"/");
      await root.evaluate(el=>el.scrollIntoView());
      await expect(cta).toHaveCSS("opacity","1");
      for(const index of [1,2,0]) {
        await choose(index);
        await expect(panel).toContainText(stages[index][1]);
        await expect(photo.getByRole("img")).toHaveAttribute("src",new RegExp(stages[index][2]));
        await expect(photo.locator(".stage-active")).toHaveCSS("opacity","1");
      }
      expect(errors).toEqual([]);
    });
  });
}
