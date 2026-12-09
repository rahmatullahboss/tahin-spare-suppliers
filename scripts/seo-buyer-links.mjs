import { pathToFileURL } from "node:url";

export const BUYER_LINK_GROUPS = [
  ["spare-parts", "/blog/marine-spare-parts-identification-checklist"],
  ["auxiliary-engine", "/blog/reconditioned-marine-engine-buying-checklist"],
  ["marine-pump", "/blog/marine-spare-parts-identification-checklist"],
  ["marine-gearbox", "/blog/marine-gearbox-identification-checklist"],
  ["turbocharger", "/blog/how-to-identify-marine-turbocharger"],
];

function anchors(html) {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/gi)].map(m => m[1].replace(/&amp;/g, "&"));
}

function canonical(html) {
  return html.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/i)?.[1];
}

export function productPaths(html) {
  return [...new Set(anchors(html).filter(x => /^\/products\/[a-z0-9-]+$/.test(x)))];
}

export function paginationPaths(html, category) {
  return [...new Set(anchors(html).map(x => x.split("#")[0]).filter(x =>
    x.startsWith(category+"?page=") && /^[1-9][0-9]{0,2}$/.test(x.slice(category.length+6)) &&
    Number(x.slice(category.length+6)) <= 84
  ))];
}

export function checkProductBuyerLinks(html, slug, guide) {
  const id = slug === "turbocharger" ? "turbocharger-buyer-heading" : "additional-buyer-heading-" + slug;
  const block = html.match(new RegExp('<section\\b[^>]*aria-labelledby="'+id+'"[\\s\\S]*?<\\/section>','i'))?.[0] ?? "";
  const links = anchors(block);
  return { section: Boolean(block), category: links.includes("/category/"+slug), guide: links.includes(guide) };
}

export async function checkBuyerLinks({baseUrl="https://tahinspare.com", fetchImpl=fetch, groups=BUYER_LINK_GROUPS}={}) {
  const base = new URL(baseUrl).origin;
  const cache = new Map();
  const load = path => {
    if (!cache.has(path)) cache.set(path, (async()=>{
      try {
        const r=await fetchImpl(base+path,{headers:{"Cache-Control":"no-cache"},redirect:"manual",signal:AbortSignal.timeout(15000)});
        const html=await r.text();
        return {path,status:r.status,html,canonical:canonical(html)===base+path};
      } catch(error) {return {path,status:null,html:"",canonical:false,error:String(error?.message??error)};}
    })());
    return cache.get(path);
  };
  const results=[];
  for (const [slug,guide] of groups) {
    const category="/category/"+slug;
    const root=await load(category);
    const queue=[category,...paginationPaths(root.html,category)];
    const visited=new Set();
    const products=new Set();
    const pages=[];
    while(queue.length && visited.size<84) {
      const path=queue.shift();
      if(visited.has(path)) continue;
      visited.add(path);
      const page=await load(path);
      pages.push({path,status:page.status,canonical:page.canonical,guide:anchors(page.html).includes(guide),error:page.error});
      for(const p of productPaths(page.html)) products.add(p);
      for(const p of paginationPaths(page.html,category)) if(!visited.has(p)&&!queue.includes(p)) queue.push(p);
    }
    const rows=[];
    const paths=[...products];
    for(let i=0;i<paths.length;i+=6){
      for(const p of await Promise.all(paths.slice(i,i+6).map(load))){
        rows.push({path:p.path,status:p.status,canonical:p.canonical,...checkProductBuyerLinks(p.html,slug,guide),error:p.error});
      }
    }
    const article=await load(guide);
    results.push({slug,pages,unvisitedPages:queue.filter(x=>!visited.has(x)),guide:{path:guide,status:article.status,canonical:article.canonical,category:anchors(article.html).includes(category),error:article.error},rows});
  }
  const uniqueProductCount=new Set(results.flatMap(g=>g.rows.map(r=>r.path))).size;
  const pass=results.every(g=>g.pages.length>0&&!g.unvisitedPages.length&&g.pages.every(p=>p.status===200&&p.canonical&&p.guide)&&g.guide.status===200&&g.guide.canonical&&g.guide.category&&g.rows.length>0&&g.rows.every(r=>r.status===200&&r.canonical&&r.section&&r.category&&r.guide));
  return {generatedAt:new Date().toISOString(),baseUrl:base,uniqueProductCount,assignmentCount:results.reduce((n,g)=>n+g.rows.length,0),pass,groups:results};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  checkBuyerLinks().then(report=>{console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;}).catch(error=>{console.error(error.message);process.exitCode=1;});
}
