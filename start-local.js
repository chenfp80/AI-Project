'use strict';
const {spawn} = require('node:child_process');
const {closeSync,existsSync,openSync} = require('node:fs');
const {join,resolve,dirname} = require('node:path');

const platformUrl = 'http://127.0.0.1:8895';
const modelUrl = 'http://127.0.0.1:8896';
const modelName = 'Qwen3-4B-Instruct-2507';
const flags = new Set(process.argv.slice(2));
const runtimeFlag = process.argv.indexOf('--runtime');
const runtime = runtimeFlag===-1 ? join(__dirname,'runtime') : resolve(process.argv[runtimeFlag+1]);
const sleep = ms=>new Promise(done=>setTimeout(done,ms));

async function serviceJson(url){
  try {
    const response = await fetch(url,{signal:AbortSignal.timeout(1200)});
    return response.ok ? await response.json() : null;
  } catch { return null; }
}
async function modelReady(){
  const result = await serviceJson(modelUrl+'/v1/models');
  return result?.data?.some(entry=>entry.id===modelName)===true;
}
function start(name,program,args,cwd,env=process.env){
  const out = openSync(join(runtime,name+'.stdout.log'),'a');
  const err = openSync(join(runtime,name+'.stderr.log'),'a');
  let child;
  try {
    child = spawn(program,args,{cwd,env,detached:true,windowsHide:true,stdio:['ignore',out,err]});
  } finally {
    closeSync(out);
    closeSync(err);
  }
  child.on('error',error=>console.error(name+': '+error.message));
  child.unref();
  return child;
}
async function waitReady(child,check,seconds){
  const deadline = Date.now()+seconds*1000;
  while (Date.now()<deadline) {
    if (await check()) return true;
    if (!child.pid || child.exitCode!==null || child.signalCode!==null) return false;
    await sleep(400);
  }
  return false;
}
async function startModel(){
  if (await modelReady()) return;
  const file = join(runtime,'qwen3-4b-q4km.gguf');
  if (!existsSync(file)) throw new Error('Model file not found: '+file+'. See README.md.');
  const runner = join(runtime,'llama-cpu','llama-server.exe');
  if (!existsSync(runner)) throw new Error('llama-server.exe not found: '+runner+'. See README.md.');
  const child = start('llama-cpu',runner,['-m',file,'--alias',modelName,'--host','127.0.0.1','--port','8896','--ctx-size','8192','--parallel','1','--threads','8','--n-gpu-layers','0','--jinja'],dirname(runner));
  if (await waitReady(child,modelReady,60)) return;
  if (child.pid && child.exitCode===null && child.signalCode===null) child.kill();
  throw new Error('The model backend did not start. Check llama-cpu.stderr.log in '+runtime+'.');
}
async function startPlatform(){
  const configUrl = platformUrl+'/api/config';
  const matches = config=>config?.provider==='local'&&config.model===modelName;
  const existing = await serviceJson(configUrl);
  if (matches(existing)) return;
  if (existing) throw new Error('Port 8895 is already serving a different configuration.');
  const env = {...process.env,GUODE_PORT:'8895',GUODE_MODEL:modelName,GUODE_LOCAL_MODEL_URL:modelUrl+'/v1/chat/completions'};
  const child = start('platform',process.execPath,['server.js'],__dirname,env);
  if (!(await waitReady(child,async()=>matches(await serviceJson(configUrl)),12))) throw new Error('The platform did not start. Check platform.stderr.log in '+runtime+'.');
}
async function main(){
  await startModel();
  await startPlatform();
  console.log(platformUrl+'/  ('+modelName+')');
  if (!flags.has('--no-browser')) {
    const browser = spawn('explorer.exe',[platformUrl+'/'],{detached:true,windowsHide:true,stdio:'ignore'});
    browser.on('error',error=>console.error(error.message));
    browser.unref();
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
