// Browser fixture for the actual product brand picker markup, script and CSS.
// Run: npm exec --yes --package=playwright -- node scripts/smoke-brand-picker-browser.mjs
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { delimiter, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const bin = process.env.PATH.split(delimiter).find(p => existsSync(join(p, "../playwright/index.mjs")));
assert.ok(bin, "Run through npm exec with playwright");
const { chromium } = await import(pathToFileURL(resolve(bin, "../playwright/index.mjs")));
const source = await readFile(new URL("../src/components/admin/ContentEditor.astro", import.meta.url), "utf8");
const markup = source.slice(source.indexOf('<label for="product-brand">'), source.indexOf('<small class="field-hint">New names'));
const logic = source.slice(source.indexOf('    const brandPicker ='), source.indexOf('    let selectedFile = null;'));
const css = source.split("<style is:global>")[1].split("</style>")[0];
const brands = [{name:"Mitsubishi"}, {name:"Sulzer"}, {name:"Wärtsilä"}, {name:"Yanmar"}];
const browser = await chromium.launch({headless:true, executablePath:existsSync("/usr/bin/google-chrome")?"/usr/bin/google-chrome":undefined,args:["--no-sandbox"]});
try {
  for (const mobile of [true, false]) {
    const page = await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on("pageerror", e => errors.push(e.message));
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style><main class="admin-main"><form><div class="field">'+markup+'</div><input id="outside"></form></main><script>const editor=document.querySelector("main"),form=editor.querySelector("form"),brands='+JSON.stringify(brands)+';'+logic+'</script>');
    const input=page.locator("[data-brand]"), list=page.locator("[data-brand-options]"), options=page.getByRole("option");
    const activate=async locator=>mobile?locator.tap():locator.click();
    await activate(input);
    assert.equal(await options.count(), 4);
    await input.fill("W");
    assert.equal(await page.getByRole("option",{name:"Wärtsilä",exact:true}).count(),1);
    await activate(page.getByRole("option",{name:"Wärtsilä",exact:true}));
    assert.equal(await input.inputValue(),"Wärtsilä");
    assert.equal(await list.isVisible(),false);
    await input.fill("wartsila");
    assert.deepEqual(await options.allTextContents(),["Wärtsilä"]);
    await activate(page.locator("#outside"));
    assert.equal(await input.inputValue(),"Wärtsilä");
    await activate(input);
    await input.fill("Hyundai");
    await activate(page.getByRole("option",{name:"+ Add New Brand: Hyundai",exact:true}));
    assert.equal(await input.inputValue(),"Hyundai");
    await activate(page.locator("[data-brand-toggle]"));
    assert.equal(await options.count(),5);
    await input.focus();
    await input.fill("Sul");
    await input.press("ArrowDown");
    await input.press("Enter");
    assert.equal(await input.inputValue(),"Sulzer");
    assert.equal(await list.isVisible(),false);
    await activate(input);
    await input.press("Escape");
    assert.equal(await list.isVisible(),false);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS "+(mobile?"mobile touch":"desktop keyboard")+" fixture: all brands, accent-insensitive search, select, new brand, dismissal, no overflow.");
  }
} finally {await browser.close();}
