// Builds ROOTS-Gabrielle-Simard-Moore.pdf from index.html using the print styles,
// as a single continuous A4-wide page.
// Usage (from the repository root):  npx playwright install chromium  (once), then  node tools/make-pdf.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(0, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });   // A4 width at 96 dpi
  await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: "networkidle" });
  await page.evaluate(async () => {           // load lazy images before printing
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager"));
    await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r))));
    await document.fonts.ready;
  });
  await page.emulateMedia({ media: "print" });
  const out = path.join(root, "ROOTS-Gabrielle-Simard-Moore.pdf");
  // one continuous page: A4 wide, as tall as the content, so nothing breaks across pages
  const height = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
  await page.pdf({ path: out, width: "210mm", height: `${height + 2}px`, printBackground: true });
  await browser.close();
  server.close();
  console.log("wrote", out, Math.round(fs.statSync(out).size / 1024) + " KB");
});
