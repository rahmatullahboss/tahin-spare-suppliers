import { pathToFileURL } from "node:url";
import { getCategoryCommercialCopy } from "../src/lib/category-commercial-copy.ts";
import { resolveCategorySeo } from "../src/lib/seo.ts";

export const COMMERCIAL_CATEGORIES = [
  ["marine-gearbox", "Marine Gearbox"],
  ["marine-propulsion-engine", "Marine Propulsion Engine"],
  ["hydraulic-deck-crane-equipment", "Hydraulic Deck Crane Equipment"],
  ["turbocharger", "Turbocharger"],
  ["marine-pump", "Marine Pump"],
  ["auxiliary-engine", "Auxiliary Engine"],
  ["marine-generator-set", "Marine Generator Set"],
  ["alternator", "Alternator"],
  ["navigation-equipment", "Navigation Equipment"],
];
function decode(s) {
  return String(s ?? "").replace(/&(amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi, (full, k) => {
    const named={amp:"&",quot:'"',apos:"'",lt:"<",gt:">",nbsp:" "};
    const key=k.toLowerCase();
    if(Object.hasOwn(named,key)) return named[key];
    const n=key.startsWith("#x")?parseInt(key.slice(2),16):Number(key.slice(1));
    return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):full;
  });
}
const clean=s=>decode(String(s??"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
function attrs(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));
}
const classHas=(a,k)=>(a.class??"").split(/\s+/).includes(k);
export function inspectCategory(html, slug, value, base="https://tahinspare.com") {
  const copy=getCategoryCommercialCopy(slug);
  if(!copy) throw Error("Missing category copy for "+slug);
  const expected=resolveCategorySeo({slug,value});
  const source=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,"");
  const metas=[...source.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]));
  const canonical=[...source.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0])).find(a=>a.rel==="canonical")?.href;
  const subtitle=[...source.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)].find(m=>classHas(attrs(m[1]),"hero-subtitle"));
  // The FAQ is a flat div in the public category route. Match its own opening tag,
  // rather than a page-wide substring or an enclosing div.
  const blocks=[...source.matchAll(/<div\b(?=[^>]*\bclass\s*=\s*["'][^"']*\bfaq-item\b[^"']*["'])[^>]*>([\s\S]*?)<\/div>/gi)].map(m=>m[1]);
  const target=blocks.find(b=>clean(b.match(/<h4\b[^>]*>([\s\S]*?)<\/h4>/i)?.[1])===clean(copy.question))??"";
  const links=[...target.matchAll(/<a\b[^>]*>/gi)].map(m=>attrs(m[0]));
  return {
    title:clean(source.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1])===clean(expected.title),
    description:metas.find(a=>a.name==="description")?.content===expected.description,
    canonical:canonical===base+"/category/"+slug,
    subtitle:clean(subtitle?.[2])===clean(copy.subtitle),
    question:!!target,
    answer:clean(target).includes(clean(copy.answer)),
    rfq:links.some(a=>a.href==="/enquiry"&&classHas(a,"category-rfq-link")),
    indexable:!metas.some(a=>(a.name==="robots"||a.name==="googlebot")&&/\bnoindex\b/i.test(a.content??"")),
  };
}
export async function checkCategoryCopy({baseUrl="https://tahinspare.com",fetchImpl=fetch,categories=COMMERCIAL_CATEGORIES}={}) {
  const base=new URL(baseUrl).origin;
  const rows=[];
  for(let i=0;i<categories.length;i+=5) {
    rows.push(...await Promise.all(categories.slice(i,i+5).map(async([slug,value])=>{
      try {
        const r=await fetchImpl(base+"/category/"+slug,{headers:{"Cache-Control":"no-cache"},redirect:"manual",signal:AbortSignal.timeout(12000)});
        const checks=inspectCategory(await r.text(),slug,value,base);
        const headerNoindex=/\bnoindex\b/i.test(r.headers.get("x-robots-tag")??"");
        return {slug,status:r.status,...checks,headerNoindex,pass:r.status===200&&!headerNoindex&&Object.values(checks).every(Boolean)};
      } catch(error) {return {slug,status:null,pass:false,error:String(error?.message??error)};}
    })));
  }
  return {observedAt:new Date().toISOString(),baseUrl:base,rows,pass:rows.length>0&&rows.every(x=>x.pass)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  checkCategoryCopy().then(report=>{console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;}).catch(error=>{console.error(error.message);process.exitCode=1;});
}
