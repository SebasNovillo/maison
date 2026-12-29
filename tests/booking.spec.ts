import { test, expect, type Page } from "@playwright/test";

const base = process.env.MAISON_URL ?? "http://127.0.0.1:3000";
const evening = new Date("2026-02-19T01:15:00Z"); // Wednesday at 7:15 PM in Chicago
async function openPreview(page:Page) {
  await page.goto(base);
  await expect(page.locator("h1")).toHaveCSS("opacity","1");
  await page.clock.setFixedTime(evening);
  const trigger = page.locator(".hero .action");
  await trigger.click();
  return trigger;
}

function luminance(rgb:string) {
  const [r,g,b] = rgb.match(/\d+/g)!.map(channel=>{
    const value = Number(channel)/255;
    return value <= 0.04045 ? value/12.92 : ((value+0.055)/1.055)**2.4;
  });
  return 0.2126*r + 0.7152*g + 0.0722*b;
}

for (const [width,height] of [[360,740],[375,812],[390,844],[768,1024],[1280,560],[1440,900],[1920,1080]]) {
  test.describe("Reservation at "+width,()=>{
    const touch = width<=768;
    test.use({viewport:{width,height},hasTouch:touch,timezoneId:"Asia/Tokyo",reducedMotion:width===375 ? "reduce":"no-preference"});
    test("Calendar through confirmation, focus, bounds and reset",async({page})=>{
      const errors:string[] = [];
      page.on("pageerror",e=>errors.push(e.message));
      const trigger = await openPreview(page);
      const modal = page.getByRole("dialog",{name:"Reservation demo"});
      const button = (name:string)=>modal.getByRole("button",{name,exact:true});
      const activate = (name:string)=>touch ? button(name).tap() : button(name).click();
      const shot = async (name:string)=>{
        await page.mouse.move(0,0);
        await expect(modal.locator(".booking-content")).toHaveCSS("opacity","1");
        if (name !== "confirmed") {
          const background = await modal.evaluate(el=>getComputedStyle(el).backgroundColor);
          const colors = await modal.locator(".booking-progress :is(li,span)").evaluateAll(nodes=>
            nodes.map(el=>getComputedStyle(el).color));
          expect(colors).toHaveLength(6);
          for (const color of colors) {
            const ratio = (luminance(background)+0.05)/(luminance(color)+0.05);
            expect(ratio, name+" progress "+color+" on "+background).toBeGreaterThanOrEqual(4.6);
          }
        }
        expect(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
        expect(await modal.locator(".booking-panel").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
        await page.screenshot({path:"artifacts/booking-"+width+"-"+name+".png",animations:"disabled"});
      };
      await expect(button("Close reservation")).toBeFocused();
      await expect(modal.getByRole("heading")).toHaveText("Your evening.");
      await expect(button("Continue")).toBeDisabled();
      await expect(modal.locator(".party-controls")).toHaveText("2 guests");
      await expect(modal.locator("[aria-current=step]")).toContainText("Evening");
      await expect(modal.locator(".month-controls")).toHaveText("February 2026");
      await expect(button("Previous month")).toBeDisabled();
      await expect(button("Tuesday, February 17, 2026")).toBeDisabled();
      await expect(button("Wednesday, February 18, 2026")).toHaveAttribute("aria-current","date");
      await expect(button("Sunday, February 22, 2026")).toBeDisabled();
      await expect(button("Monday, February 23, 2026")).toBeDisabled();
      await page.keyboard.press("Shift+Tab");
      await expect(modal.locator(":focus")).toHaveCount(1);
      await page.keyboard.press("Tab");
      await expect(button("Close reservation")).toBeFocused();
      if (width===375) {
        expect(await modal.evaluate(el=>getComputedStyle(el,"::backdrop").transitionDuration)).toBe("0s");
        expect(await modal.evaluate(el=>el.getAnimations({subtree:true}).some(a=>Number(a.effect?.getTiming().duration)>0))).toBe(false);
      }
      if (width===1280) expect(await modal.locator(".booking-panel").evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
      await activate("Remove guest");
      await expect(button("Remove guest")).toBeDisabled();
      await expect(modal.locator(".party-controls")).toHaveText("1 guest");
      for(let i=1;i<8;i++) await activate("Add guest");
      await expect(button("Add guest")).toBeDisabled();
      await expect(modal.locator(".party-controls")).toHaveText("8 guests");
      for(let i=8;i>2;i--) await activate("Remove guest");
      for(let i=0;i<3;i++) await activate("Next month");
      await expect(button("Next month")).toBeDisabled();
      await expect(button("Tuesday, May 19, 2026")).toBeEnabled();
      await expect(button("Wednesday, May 20, 2026")).toBeDisabled();
      for(let i=0;i<3;i++) await activate("Previous month");
      await button("Wednesday, February 18, 2026").focus();
      await page.keyboard.press("ArrowRight");
      const selected = "Thursday, February 19, 2026";
      await expect(button(selected)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(button(selected)).toHaveAttribute("aria-pressed","true");
      await expect(button("Continue")).toBeEnabled();
      if (!touch) await modal.locator("img").evaluate((img:HTMLImageElement)=>img.decode());
      await shot("date");
      await activate("Continue");
      await expect(modal.locator("[aria-current=step]")).toContainText("Table");
      await expect(modal.locator(".booking-times button")).toHaveText([
        "5:30 PM","6:00 PM","6:30 PM","7:00 PM","7:30 PM","8:00 PM","8:30 PM","9:00 PM","9:30 PM",
      ]);
      await expect(button("Continue")).toBeDisabled();
      await expect(button("7:00 PM")).toBeDisabled();
      await activate("7:30 PM");
      await expect(button("7:30 PM")).toHaveAttribute("aria-pressed","true");
      await shot("time");
      await activate("Continue");
      await expect(modal.locator("[aria-current=step]")).toContainText("Review");
      const summary = modal.locator("dd");
      await expect(summary).toHaveText([selected,"7:30 PM · Chicago time","2 guests"]);
      await activate("Back");
      await expect(button("7:30 PM")).toHaveAttribute("aria-pressed","true");
      await activate("Back");
      await expect(button(selected)).toHaveAttribute("aria-pressed","true");
      await activate("Add guest");
      await activate("Continue");
      await expect(button("7:30 PM")).toBeDisabled();
      await expect(button("Continue")).toBeDisabled();
      await activate("8:00 PM");
      await activate("Back");
      await activate("Friday, February 20, 2026");
      await activate("Continue");
      await expect(button("8:00 PM")).toBeDisabled();
      await expect(button("Continue")).toBeDisabled();
      await activate("8:30 PM");
      await activate("Continue");
      await expect(summary).toHaveText(["Friday, February 20, 2026","8:30 PM · Chicago time","3 guests"]);
      await shot("review");
      const requests:string[] = [];
      page.on("request",request=>{
        if (["fetch","xhr"].includes(request.resourceType()) || request.method()!=="GET") requests.push(request.url());
      });
      await activate("Confirm demo reservation");
      await expect(modal.getByRole("heading")).toHaveText("An evening awaits.");
      await expect(modal).toContainText("Demo only. No actual booking has been made.");
      await expect(summary).toHaveText(["Friday, February 20, 2026","8:30 PM · Chicago time","3 guests"]);
      await shot("confirmed");
      expect(requests).toEqual([]);
      await activate("Back to Maison");
      await expect(trigger).toBeFocused();
      await expect(modal).toBeHidden();
      await trigger.press("Enter");
      await expect(button("Continue")).toBeDisabled();
      await expect(modal.locator(".party-controls")).toHaveText("2 guests");
      await expect(modal.locator("[aria-pressed=true]")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      expect(errors).toEqual([]);
    });
  });
}

test("Chicago same-day availability, expired review and sold-out evening", async({page})=>{
  await openPreview(page);
  const modal = page.locator("#booking");
  const button = (name:string)=>modal.getByRole("button",{name,exact:true});
  await button("Wednesday, February 18, 2026").click();
  await button("Continue").click();
  await expect(button("7:00 PM")).toBeDisabled();
  await expect(button("7:30 PM")).toBeEnabled();
  await button("7:30 PM").click();
  await button("Continue").click();
  await page.clock.setFixedTime(new Date("2026-02-19T03:40:00Z"));
  await button("Confirm demo reservation").click();
  await expect(modal.getByRole("alert")).toContainText("passed");
  await button("Back").click();
  await expect(modal.locator(".booking-times button:enabled")).toHaveCount(0);
  await expect(modal.getByRole("status")).toContainText("No times remain");
  await button("Back").click();
  await button("Thursday, February 19, 2026").click();
  await button("Continue").click();
  await expect(button("5:30 PM")).toBeEnabled();
});
