import {reply,replyFormat} from './assistant.js';

const model = 'Qwen 3.8 27B';
const modelId = '@cf/qwen/qwen3.8-27b';
const limit = 24000;
const {name,strict,schema}=replyFormat;

function json(data,status=200){
  return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}

async function readChat(request){
  let size=0;
  const decoder=new TextDecoder();
  let input='';
  for await (const chunk of request.body||[]) {
    size += chunk.byteLength;
    if (size>limit) return null;
    input += decoder.decode(chunk,{stream:true});
  }
  try {return JSON.parse(input+decoder.decode());} catch {return null;}
}

async function inference(env,instructions,input,plainText){
  const parameters={
    messages:[{role:'system',content:instructions},...input],
    stream:false,
    store:false,
    temperature:0.2,
    reasoning_effort:'low',
    chat_template_kwargs:{enable_thinking:false},
    max_completion_tokens:plainText?550:1000,
  };
  if (!plainText) parameters.response_format={type:'json_schema',json_schema:{name,strict,schema}};
  const result=await env.AI.run(modelId,parameters);
  const choice=result.choices?.[0];
  if(choice?.finish_reason==='length') throw new Error('Incomplete cloud response');
  const answer=choice?.message?.content ?? result.response;
  if(typeof answer!=='string') {
    if(!plainText && answer && typeof answer==='object') return JSON.stringify(answer);
    throw new Error('Empty cloud response');
  }
  return answer.trim();
}

export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/api/config' && request.method==='GET'){
      return json({enabled:true,provider:'cloudflare',model});
    }
    if(url.pathname!=='/api/chat') return new Response('Not found',{status:404});
    if(request.method!=='POST') return json({error:'method_not_allowed'},405);
    if(request.headers.get('Origin')!==url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')){
      return json({error:'same_origin_required'},403);
    }
    const input=await readChat(request);
    if(!input) return json({error:'invalid_request'},400);
    const {success}=await env.CHAT_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'anonymous'});
    if(!success) return json({error:'rate_limited'},429);
    try {
      const result=await reply(input,{model,generate:(...args)=>inference(env,...args)});
      return result?json(result):json({error:'invalid_request'},400);
    } catch (error) {
      console.warn('Qwen inference failed',error.name);
      return json({error:'model_unavailable'},502);
    }
  },
};
