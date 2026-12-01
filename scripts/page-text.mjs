import { withPage } from "./browser.mjs";

const url = process.argv[2];
if (!url) {
  console.error("usage: node scripts/page-text.mjs <url>");
  process.exit(1);
}

const text = await withPage(async (page) => {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  // FANSI 等站永遠不會 networkidle：最多等 8 秒，逾時就照現況讀，再給 React 3 秒渲染
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(3000);
  return page.evaluate(() => document.body.innerText);
});

console.log(text);
