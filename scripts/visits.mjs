import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
const since=process.argv[2]||'24h';
if(!/^[1-9]\d*(m|h|d)$/.test(since))throw Error('Use a duration such as 1h, 24h or 7d.');
const metrics={};
for(const [key,path] of Object.entries({siteOpen:'open',sitePlay:'play',mirrorOpen:'pages-open',mirrorPlay:'pages-play'})) {
  metrics[key]={metric:'vercel.request.count',aggregation:'count',filter:'requestPath:"/signals/'+path+'.txt"'};
}
const data={metrics,filter:'environment:production AND requestMethod:GET AND httpStatus:200'};
const params=['metrics','--since',since,'--json','--data',JSON.stringify(data)];
if(process.env.VERCEL_PROJECT)params.push('--project',process.env.VERCEL_PROJECT);
if(process.env.VERCEL_SCOPE)params.push('--scope',process.env.VERCEL_SCOPE);
// Passing JSON through cmd.exe changes its quoting. Use the installed Node entry on Windows.
const windows=process.platform==='win32';
let binary='vercel';
if(windows) {
  const located=spawnSync('where.exe',['vercel.cmd'],{encoding:'utf8'}).stdout.trim().split(/\r?\n/)[0];
  const root=resolve(dirname(located),'node_modules/vercel');
  if(!existsSync(root+'/package.json'))throw Error('Install the Vercel CLI with npm before querying.');
  const cli=JSON.parse(readFileSync(root+'/package.json','utf8')).bin;
  binary=process.execPath;
  params.unshift(resolve(root,typeof cli==='string'?cli:cli.vercel));
}
const result=spawnSync(binary,params,{encoding:'utf8'});
if(result.error||result.status!==0) {
  console.error(result.stderr||result.stdout||'Install the Vercel CLI and sign in to the project.');
  process.exit(1);
}
const {summary,query}=JSON.parse(result.stdout);
if(!Array.isArray(summary))throw Error('Unexpected response from Vercel.');
const counts=summary[0]??{};
function report(name,opens,starts) {
  return {source:name,opens,starts,startsPer100Opens:opens?+(starts*100/opens).toFixed(1):null};
}
const {siteOpen=0,sitePlay=0,mirrorOpen=0,mirrorPlay=0}=counts;
console.log(JSON.stringify({window:query.timeRange,events:[
  report('Vercel',siteOpen,sitePlay),report('GitHub Pages',mirrorOpen,mirrorPlay),
  report('Total',siteOpen+mirrorOpen,sitePlay+mirrorPlay)
]},null,2));
