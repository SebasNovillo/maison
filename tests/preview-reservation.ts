import { expect, type Page } from "@playwright/test";

// Always choose a future service day, even if today's dinner service is over.
export async function previewReservation(page:Page) {
  const modal = page.locator("#booking");
  await modal.getByLabel("Next month").click();
  await modal.locator(".date-grid button:enabled").first().click();
  await modal.getByRole("button",{name:"Continue"}).click();
  await modal.locator(".booking-times button:enabled").first().click();
  await modal.getByRole("button",{name:"Continue"}).click();
  await modal.getByRole("button",{name:"Confirm demo reservation"}).click();
  await expect(modal).toContainText("Demo only. No actual booking has been made.");
}
