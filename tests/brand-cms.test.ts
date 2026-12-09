import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = async (path: string) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("brand CMS persists canonical names and custom logos", async () => {
  const [schema, brandsServer, api] = await Promise.all([
    source("src/lib/server/schema.sql"),
    source("src/lib/server/brands.ts"),
    source("src/pages/api/admin/brands.ts")
  ]);

  assert.match(schema, /CREATE TABLE IF NOT EXISTS brands/);
  assert.match(schema, /logo_url TEXT NOT NULL DEFAULT ''/);
  assert.match(schema, /logo_key TEXT NOT NULL DEFAULT ''/);
  assert.doesNotMatch(brandsServer, /syncBrandsFromProducts/);
  assert.match(brandsServer, /UPDATE products SET brand/);
  assert.match(brandsServer, /ensureBrandExists/);
  assert.match(brandsServer, /LEFT JOIN \(/);
  assert.match(api, /requireAdminRequest/);
  assert.match(api, /createBrand/);
  assert.match(api, /updateBrand/);
  assert.match(api, /deleteBrand/);
});

test("brand admin converts uploaded logos to WebP before R2 upload", async () => {
  const admin = await source("src/pages/admin/brands.astro");

  assert.match(admin, /<ImageUploader label="Brand Logo"/);
  assert.match(admin, /canvas\.toBlob\(resolve, "image\/webp", 0\.86\)/);
  assert.match(admin, /fetch\("\/api\/upload", \{ method: "POST"/);
  assert.match(admin, /Uploading logo to R2/);
  assert.match(admin, /fetch\("\/api\/admin\/brands"/);
});

test("brand edit can add a first custom logo when the brand currently has no custom logo", async () => {
  const admin = await source("src/pages/admin/brands.astro");

  assert.match(admin, /data-logo-picker-btn>Add Logo<\/button>/);
  assert.match(admin, /logoPickerBtn\?\.addEventListener\("click", \(\) => imageInput\?\.click\(\)\)/);
  assert.match(admin, /data-edit-display-logo-url=\{brand\.displayLogoUrl\}/);
  assert.match(admin, /existingDisplayLogoUrl = target\.dataset\.editDisplayLogoUrl \|\| ""/);
  assert.match(admin, /drawPreview\(existingLogoUrl \|\| existingDisplayLogoUrl\)/);
  assert.match(admin, /if \(selectedFile\) \{[\s\S]*uploadImage\(compressed\)[\s\S]*nextLogoUrl = uploaded\.url/s);
  assert.match(admin, /No logo is saved yet\. Choose an image to add one\./);
});

test("product admin uses the canonical managed brand list", async () => {
  const [productsAdmin, editor] = await Promise.all([
    source("src/pages/admin/products.astro"),
    source("src/components/admin/ContentEditor.astro")
  ]);

  assert.match(productsAdmin, /listBrands\(env\)/);
  assert.match(productsAdmin, /brands=\{brands\}/);
  assert.match(editor, /data-brand role="combobox"/);
  assert.match(editor, /role="listbox" aria-label="Brands"/);
  assert.doesNotMatch(editor, /<datalist id="brand-options">/);
  assert.match(editor, /brands\.map/);
  assert.match(editor, /\+ Add New Brand:/);
  assert.match(editor, /brandSearchKey\(name\)\.includes\(key\)/);
  assert.match(editor, /brandSearchKey\(name\) === brandSearchKey\(brandInput\.value\)/);
  assert.match(editor, /saved\?\.item\?\.brand/);
  assert.match(editor, /brandOptions\.addEventListener\("click"/);
  assert.match(editor, /event\.key === "ArrowDown"/);
  assert.match(editor, /\[data-brand-options\]\[hidden\] \{ display: none; \}/);
  assert.match(editor, /New names are added to the canonical brand list on save/);
  assert.match(editor, /href="\/admin\/brands"/);
});

test("public brand surfaces prefer CMS logo overrides and keep static fallbacks", async () => {
  const [categoryPage, brandsPage, brandPage] = await Promise.all([
    source("src/pages/category/[category].astro"),
    source("src/pages/brands.astro"),
    source("src/pages/brands/[brand].astro")
  ]);

  assert.match(categoryPage, /managedBrand\?\.displayLogoUrl/);
  assert.match(categoryPage, /getBrandLogoAsset/);
  assert.match(brandsPage, /brand\.displayLogoUrl/);
  assert.match(brandPage, /managedBrand\?\.displayLogoUrl/);
});
