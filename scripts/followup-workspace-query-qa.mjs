// Prints the exact workspace read queries for aggregate-only database acceptance.
// No database connection, credentials, writes, email records or email sending.
import { build } from "esbuild";
const bundle = await build({
  entryPoints: ["src/lib/server/followup-workspace.ts"], bundle:true, format:"esm", platform:"neutral", write:false,
  plugins:[{name:"pure-query-probe",setup(ctx){
    ctx.onResolve({filter:/\/email-followups$/},()=>({path:"message-id",namespace:"qa-stub"}));
    ctx.onLoad({filter:/.*/,namespace:"qa-stub"},()=>({contents:"export function safeMessageId(value){return typeof value==='string'&&value.startsWith('<')?value:''}",loader:"js"}));
  }}]
});
const { readFollowupWorkspace, readFollowupPreview, workspaceTabs } = await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const queries=[];
for (const tab of workspaceTabs) {
  const sql={query:async (statement,params=[])=>{queries.push({tab,statement,params});return []}};
  await readFollowupWorkspace(sql,new URLSearchParams({tab,days:"30",q:"quotation",page:"2",sort:"newest"}));
}
await readFollowupPreview({query:async(statement,params=[])=>{queries.push({tab:"preview",statement,params});return []}},"qa-source");
console.log(JSON.stringify(queries));
