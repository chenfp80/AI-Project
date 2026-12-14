'use strict';
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {reply,replyFormat}=require('./assistant.js');

const port = Number(process.env.GUODE_PORT || '8895');
const hostname = '127.0.0.1';
const origin = 'http://'+hostname+':'+port;
const model = process.env.GUODE_MODEL?.trim();
const apiKey = process.env.OPENAI_API_KEY?.trim();
const localUrl = process.env.GUODE_LOCAL_MODEL_URL ? new URL(process.env.GUODE_LOCAL_MODEL_URL) : null;
if (localUrl && (localUrl.protocol !== 'http:' || localUrl.hostname !== '127.0.0.1' || localUrl.username || localUrl.password)) {
  throw new Error('GUODE_LOCAL_MODEL_URL must point to an HTTP service on 127.0.0.1');
}
const providerName = model && (localUrl ? 'local' : apiKey ? 'openai' : null);
const enabled = Boolean(providerName);
const responsesUrl = process.env.GUODE_RESPONSES_URL || 'https://api.openai.com/v1/responses';
const html = readFileSync(join(__dirname,'index.html'));

function json(response,status,value) {
  response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  response.end(JSON.stringify(value));
}
async function body(request){
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes>96000) return null;
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return null; }
}
async function askLocal(instructions,input,plainText){
  const format = plainText ? {max_tokens:240,repeat_penalty:1.12} : {max_tokens:540,response_format:{type:'json_schema',json_schema:replyFormat}};
  const provider = await fetch(localUrl,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,messages:[{role:'system',content:instructions},...input],temperature:0.2,...format}),
    signal:AbortSignal.timeout(110000)
  });
  if (!provider.ok) throw new Error('Local model returned '+provider.status);
  const payload = await provider.json();
  if (plainText && payload.choices?.[0]?.finish_reason==='length') throw new Error('Incomplete family draft');
  return payload.choices?.[0]?.message?.content?.trim();
}

async function askOpenAI(instructions,input,plainText){
  const provider = await fetch(responsesUrl,{
    method:'POST',
    headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
    body:JSON.stringify({model,instructions,input,store:false,max_output_tokens:1600,...(!plainText?{text:{format:replyFormat}}:{})}),
    signal:AbortSignal.timeout(110000)
  });
  if (!provider.ok) throw new Error('Provider returned '+provider.status);
  const payload = await provider.json();
  const content = payload.output?.filter(entry=>entry.type==='message').flatMap(entry=>entry.content||[])||[];
  const output = content.filter(part=>part.type==='output_text').map(part=>part.text).join('').trim();
  if (!output && !plainText && content.some(part=>part.type==='refusal')) return JSON.stringify({answer:'该问题请联系机构的工作人员核实。',refs:[],canTask:false});
  return output;
}

const server = createServer(async(request,response)=>{
  const path = request.url?.split('?')[0];
  if (request.method==='GET' && (path==='/'||path==='/index.html')) {
    response.writeHead(200,{
      'Content-Type':'text/html; charset=utf-8',
      'X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    });
    response.end(html);
  } else if (request.method==='GET' && path==='/api/config') {
    json(response,200,{enabled,provider:providerName||null,model:enabled?model:null});
  } else if (request.method==='POST' && path==='/api/chat') {
    if (request.headers.origin!==origin || !request.headers['content-type']?.startsWith('application/json')) {
      json(response,403,{error:'same_origin_required'});
      return;
    }
    if (!enabled) {json(response,503,{error:'model_not_configured'});return;}
    try {
      const result = await reply(await body(request),{model,generate:localUrl ? askLocal : askOpenAI});
      if (!result) {json(response,400,{error:'invalid_request'});return;}
      json(response,200,result);
    } catch (error) {
      console.error('Model request failed:',error.message);
      json(response,502,{error:'model_unavailable'});
    }
  } else {
    response.writeHead(404).end();
  }
});
server.listen(port,hostname,()=>console.log(origin+' — '+(enabled?model+' ('+providerName+')':'本地演示模式')));

