import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getCategoryCommercialCopy } from "../src/lib/category-commercial-copy.ts";
import { resolveCategorySeo } from "../src/lib/seo.ts";

test("turbocharger enquiry covers identification and component scope without guaranteeing fitment", () => {
  const c = getCategoryCommercialCopy("turbocharger")!;
  assert.match(c.subtitle, /marine exhaust-gas turbochargers/);
  assert.match(c.answer, /HT number/);
  assert.match(c.answer, /complete turbocharger or a component/);
  assert.match(c.answer, /confirm availability, condition, fitment/i);
});
test("pump enquiry distinguishes service duty and test-pump requirements", () => {
  const c = getCategoryCommercialCopy("marine-pump")!;
  assert.match(c.answer, /flow, head or pressure/);
  assert.match(c.answer, /fuel-valve test pumps or hydraulic power units/);
  assert.match(c.answer, /connection sizes/);
});
test("auxiliary engine has marine-specific title and procurement copy", () => {
  const seo = resolveCategorySeo({slug:"auxiliary-engine",value:"Auxiliary Engine"});
  assert.match(seo.title, /^Marine Auxiliary Engine Supplier/);
  assert.ok(seo.title.length <= 70 && seo.description.length <= 160);
  const c = getCategoryCommercialCopy("auxiliary-engine")!;
  assert.match(c.answer, /driven equipment/);
  assert.match(c.answer, /alternator and electrical requirements/);
});
test("only target categories use new copy and no positive stock or certification guarantee", () => {
  for (const slug of ["turbocharger","marine-pump","auxiliary-engine"]) {
    const c = getCategoryCommercialCopy(slug)!;
    assert.doesNotMatch(Object.values(c).join(" "), /ready stock|in stock|guaranteed|fully certified|immediate dispatch/i);
  }
  for (const slug of ["spare-parts","unknown","constructor","__proto__"]) assert.equal(getCategoryCommercialCopy(slug),undefined);
});
test("category route reuses existing hero and FAQ slots, gates procurement copy on real listings", () => {
  const page = readFileSync(new URL("../src/pages/category/[category].astro",import.meta.url),"utf8");
  assert.match(page,/categoryProducts\.length > 0 \? getCategoryCommercialCopy/);
  assert.match(page,/commercialCopy\?\.subtitle/);
  assert.match(page,/commercialCopy\?\.question/);
  assert.match(page,/commercialCopy\?\.answer/);
  assert.match(page,/href="\/enquiry">Request a quotation/);
  assert.match(page,/noindex=\{categoryProducts\.length === 0\}/);
});


test("propulsion, gearbox and crane guidance requests distinct buyer evidence", () => {
  const cases = [
    {slug:"marine-gearbox",value:"Marine Gearbox",answer:/reduction ratio.*input power.*RPM.*rotation.*coupling/,meta:/reduction ratio.*engine power.*RPM/},
    {slug:"marine-propulsion-engine",value:"Marine Propulsion Engine",answer:/rated power.*RPM.*vessel duty.*rotation/,meta:/power.*RPM.*vessel duty/},
    {slug:"hydraulic-deck-crane-equipment",value:"Hydraulic Deck Crane Equipment",answer:/safe working load.*outreach.*part number.*pressure.*flow.*qualified personnel/,meta:/load or component specifications/}
  ];
  for(const item of cases) {
    const c = getCategoryCommercialCopy(item.slug)!;
    assert.match(c.answer,item.answer);
    assert.doesNotMatch(Object.values(c).join(" "), /ready stock|in stock|guaranteed|fully certified|immediate dispatch/i);
    const seo = resolveCategorySeo(item);
    assert.match(seo.description,item.meta);
    assert.ok(seo.title.length<=70 && seo.description.length<=160);
  }
});

test("marine generator, alternator and navigation procurement copy matches their distinct requirements", () => {
  const cases = [
    {slug:"marine-generator-set", value:"Marine Generator Set", answer:/kVA or kW.*voltage.*frequency.*RPM.*complete generator set/,meta:/kVA.*voltage.*frequency.*RPM/},
    {slug:"alternator", value:"Alternator", answer:/phase.*RPM.*mounting.*coupling.*excitation/,meta:/kVA.*voltage.*frequency.*mounting/},
    {slug:"navigation-equipment", value:"Navigation Equipment", answer:/part number.*revision.*supply voltage.*interfaces/,meta:/part number.*revision.*interface/}
  ];
  for (const item of cases) {
    const copy = getCategoryCommercialCopy(item.slug)!;
    const seo = resolveCategorySeo(item);
    assert.ok(copy.subtitle && copy.question && copy.answer);
    assert.match(copy.answer,item.answer);
    assert.match(seo.description,item.meta);
    assert.ok(seo.title.length<=70 && seo.description.length<=160);
    assert.doesNotMatch(Object.values(copy).join(" "), /ready stock|in stock|guaranteed|fully certified|immediate dispatch/i);
  }
});
