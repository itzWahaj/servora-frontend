import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "src/lib/mockData.ts"), "utf8");

const catMatch = src.match(
  /export const initialCategories: Category\[\] = (\[[\s\S]*?\n\]);/
);
if (!catMatch) {
  console.error("Failed to parse categories");
  process.exit(1);
}

const helpersStart = src.indexOf("const sizeRegLargeXl");
const itemsStart = src.indexOf("export const initialMenuItems");
const itemsEnd = src.indexOf("\nexport const initialOrders");
if (helpersStart < 0 || itemsStart < 0 || itemsEnd < 0) {
  console.error("Failed to locate menu helpers/items");
  process.exit(1);
}

const helpersAndItems = src
  .slice(helpersStart, itemsEnd)
  .replace(/: Category\[\]/g, "")
  .replace(/: MenuItem\[\]/g, "")
  .replace(/: \[number, number, number\]/g, "")
  .replace(/: \[number, number\]/g, "")
  .replace(/: number/g, "")
  .replace(/export const initialMenuItems/, "const initialMenuItems");

const categories = Function(
  `"use strict"; return (${catMatch[1].replace(/,\s*([}\]])/g, "$1")});`
)();

const menuItems = Function(`
  "use strict";
  ${helpersAndItems}
  return initialMenuItems;
`)();

const catalog = {
  categories,
  menuItems,
  updatedAt: new Date().toISOString(),
};

const outDir = path.join(root, "data");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "menu-catalog.json"),
  JSON.stringify(catalog, null, 2)
);

console.log(
  `Wrote menu-catalog.json — ${categories.length} categories, ${menuItems.length} items`
);
