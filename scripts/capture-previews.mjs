/**
 * Captura el hero de cada proyecto desde su liveUrl y regenera public/<slug>-preview.webp.
 * Uso: npm run capture-previews            (todos)
 *      npm run capture-previews -- forvex  (solo los slugs indicados)
 * Requiere el navegador de Playwright: npx playwright install chromium
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { chromium } from "playwright";
import sharp from "sharp";

const contentDir = join(process.cwd(), "content");
const publicDir = join(process.cwd(), "public");
// Igual a imageConfig.projectPreview (lib/imageConfig.ts).
const width = 1000;
const height = 625;
const only = process.argv.slice(2);

const projects = [];
for (const file of await readdir(contentDir)) {
  if (!file.endsWith(".mdx")) continue;
  const slug = file.replace(/\.mdx$/, "");
  if (only.length && !only.includes(slug)) continue;
  const { data } = matter(await readFile(join(contentDir, file), "utf8"));
  if (data.liveUrl) projects.push({ slug, url: data.liveUrl });
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: Math.round((1440 * height) / width) },
  reducedMotion: "reduce",
});

for (const { slug, url } of projects) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  const png = await page.screenshot();
  await sharp(png)
    .resize({ width, height, fit: "cover", position: "top" })
    .webp({ quality: 75, effort: 6 })
    .toFile(join(publicDir, `${slug}-preview.webp`));
  console.log(`${slug}: ${url}`);
}

await browser.close();
