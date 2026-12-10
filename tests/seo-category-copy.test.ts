import test from "node:test";
import assert from "node:assert/strict";
import { inspectCategory,checkCategoryCopy,COMMERCIAL_CATEGORIES } from "../scripts/seo-category-copy.mjs";
import { getCategoryCommercialCopy } from "../src/lib/category-commercial-copy.ts";
import { resolveCategorySeo } from "../src/lib/seo.ts";

const base="https://example.test",slug="marine-generator-set",value="Marine Generator Set";
const c=getCategoryCommercialCopy(slug)!;
const seo=resolveCategorySeo({slug,value});
const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const html='<html><head><title>'+escape(seo.title)+'</title><meta content="'+escape(seo.description)+'" name="description"><link href="'+base+"/category/"+slug+'" rel="canonical"></head><body><p class="reveal hero-subtitle">'+escape(c.subtitle)+'</p><div class="faq-item reveal"><h4>'+escape(c.question)+'</h4><p>'+escape(c.answer)+' <a href="/enquiry" class="category-rfq-link">Request a quotation</a>.</p></div></body></html>';
test("all nine commercial categories have explicit source copy",()=>{
  assert.equal(COMMERCIAL_CATEGORIES.length,9);
  assert.equal(new Set(COMMERCIAL_CATEGORIES.map(x=>x[0])).size,9);
  for(const [key] of COMMERCIAL_CATEGORIES) assert.ok(getCategoryCommercialCopy(key));
});
test("commercial HTML checks attribute order and entities",()=>{
  assert.ok(Object.values(inspectCategory(html,slug,value,base)).every(Boolean));
});
test("unrelated links, script content and noindex cannot pass",()=>{
  const misplaced=html.replace('<a href="/enquiry" class="category-rfq-link">Request a quotation</a>','').replace("</body>",'<a href="/enquiry" class="category-rfq-link">Request a quotation</a></body>');
  assert.equal(inspectCategory(misplaced,slug,value,base).rfq,false);
  const fake=html.replace('<h4>'+escape(c.question)+'</h4>','<h4>Other question</h4>').replace("</body>",'<script>'+escape(c.question)+'</script></body>');
  assert.equal(inspectCategory(fake,slug,value,base).question,false);
  assert.equal(inspectCategory(html.replace("</head>",'<meta content="noindex,follow" name="googlebot"></head>'),slug,value,base).indexable,false);
});
test("checker fails HTTP errors, missing copy and X-Robots-Tag noindex",async()=>{
  const options={baseUrl:base,categories:[[slug,value]]};
  assert.equal((await checkCategoryCopy({...options,fetchImpl:async()=>new Response(html)})).pass,true);
  assert.equal((await checkCategoryCopy({...options,fetchImpl:async()=>new Response(html,{status:503})})).pass,false);
  assert.equal((await checkCategoryCopy({...options,fetchImpl:async()=>new Response(html,{headers:{"X-Robots-Tag":"noindex"}})})).pass,false);
  assert.equal((await checkCategoryCopy({...options,fetchImpl:async()=>{throw Error("network")}})).pass,false);
});
