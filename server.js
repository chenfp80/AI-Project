'use strict';
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {knowledge,agents,relevantDocs,asksForDraft,isVisitDraft,familyVisitDraft} = require('./data.js');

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
function cleanHistory(history){
  if (!Array.isArray(history)) return [];
  const recent = history.slice(-6)
    .filter(item=>item && (item.role==='user'||item.role==='assistant') && typeof item.text==='string' && item.text.trim())
    .map(item=>({role:item.role,content:item.text.trim().slice(0,2000)}));
  let size = 0;
  while (recent.length && recent[0].role!=='user') recent.shift();
  for (const item of recent) size += item.content.length;
  while (size>3200 && recent.length>=2) {
    size -= recent.shift().content.length;
    while (recent.length && recent[0].role!=='user') size -= recent.shift().content.length;
  }
  return recent;
}
function contextDocs(agent,question,history){
  const lastQuestion = history.filter(item=>item.role==='user').at(-1)?.content;
  const query = lastQuestion ? question+' '+lastQuestion : question;
  const matched = relevantDocs(query,agent);
  return matched.length?matched:knowledge.filter(doc=>agent.docs.includes(doc.id));
}
const replyFormat = {
  type:'json_schema',
  name:'eldercare_reply',
  strict:true,
  schema:{
    type:'object',
    properties:{
      answer:{type:'string'},
      refs:{type:'array',items:{type:'string'}},
      canTask:{type:'boolean'}
    },
    required:['answer','refs','canTask'],
    additionalProperties:false
  }
};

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

async function reply(input){
  const agent = agents.find(item=>item.id===input?.agent);
  const question = typeof input?.question==='string'?input.question.trim():'';
  if (!agent || !question || question.length>2000) return null;
  const history = cleanHistory(input.history);
  const family = agent.id==='family';
  const lastQuestion = history.filter(item=>item.role==='user').at(-1)?.content;
  const visitDraft = family && isVisitDraft(question,lastQuestion);
  const asksAboutPublicServices = /官网|有哪些|是否提供|有没有|提供什么|介绍|什么服务/.test(question) ||
    (family && /怎么预约|如何预约|地址|在哪里|咨询电话|参观流程/.test(question));
  const isDraft = agent.id!=='intake' && (visitDraft || asksForDraft(question) || !asksAboutPublicServices);
  const familyDraft = family && isDraft;
  const docs = isDraft ? [] : contextDocs(agent,question,history);
  const sourceMaterial = docs.map(doc=>doc.id+' | '+doc.title+' | '+doc.text).join('\n');
  const instructionsForMode = visitDraft ? [
    '你是福州市国德老年康养中心接待人员。为家属写一条友好的微信参观邀约，先用“您好”问候，欢迎到院参观。',
    '如家属未提出时间，询问哪天方便；如已提出，复述为希望到访的时间。请对方拨打院方电话 400-096-6968，与接待人员确认时间。官网地址是福州市仓山区建新镇金塘路2号。',
    '直接输出一段自然、简短的微信正文。示例：“您好，欢迎来院参观！请问您哪天比较方便？可以拨打 400-096-6968，和接待人员确认参观时间。”有具体时间时，可以说“您提到周六下午方便，请拨打……确认”，避免说已登记、已记录或已安排。'
  ] : familyDraft ? [
    '你是老年康养中心工作人员，写给入住长者的成年家属。只写一条可直接发给家属的简短微信，以“您好”开头，需要提到照护对象时称“长者”。',
    '照原文保留已知的时间、地点和事项。没有姓名或日历日期时，省略姓名或日期，不补括号、X月X日或其他占位符。直接输出正文。员工复核事项由界面另行提示。不提供医学判断或诊疗建议。'
  ] : isDraft ? [
    '现在是草稿任务。草稿事实仅来自用户输入的业务记录，保留原有时间和内容；不得补写未发生或未提及的服务、情况、日期和人员。',
    '明确区分已完成和待跟进的事项，将计划交接写成待跟进，禁止写成已提交、已交接或已发送。资料缺失可标注待确认。refs 必须为空数组。'
  ] : [
    '现在是公开资料问答。机构事实只能来自下列公开资料。费用、实时空床、排期、材料及是否收住等缺少信息时，请用户向院方确认。',
    'refs 填写答复实际采用的资料编号，没有引用时用空数组。',
    '以下是公开资料：\n'+sourceMaterial
  ];
  const instructions = (familyDraft ? instructionsForMode : [
    '你是福州国德康养演示平台的'+agent.title+'。answer 使用简体中文，控制在 240 个汉字左右。',
    agent.role,
    '不声称平台已经执行预约、发送消息或其他机构操作。',
    '仅辅助文字整理。不提供诊断、用药、治疗或康复训练方案。突发危险请通知现场工作人员与当地急救服务。涉及个人身份或联系方式请用代号。',
    ...instructionsForMode
  ]).join('\n');
  const newFamilyDraft = familyDraft && asksForDraft(question) && !/上一条|上面|刚才|那条|这条|前一条|前面|这段|那段/.test(question);
  const messages = [...(newFamilyDraft?[]:history),{role:'user',content:question}];
  const output = await (localUrl ? askLocal : askOpenAI)(instructions,messages,familyDraft);
  if (familyDraft) {
    const body = (output||'').trim().replace(/^(?:家属沟通草稿|参观预约回复草稿|草稿)(?:\s*[·—：:｜-]?\s*待(?:人工)?复核)?[：:\s]+/,'')
      .replace(/(?:[^。！？\n]*(?:此为草稿|仅供参考|发送前请(?:核实|复核|确认)|不作预约承诺|未发送通知)[^。！？\n]*(?:[。！？]|$))/g,'').trim();
    if (visitDraft) {
      if (!/参观|看院/.test(body) || !/400[-\s]?096[-\s]?6968/.test(body) || !/确认|方便/.test(body) ||
          /暂无(?:相关)?记录|未查到|已(?:为您|帮您|替您)?(?:成功)?(?:预约|预订|确认参观|记录|登记)|预约(?:已)?成功|预约已确认|(?:为您|帮您|替您)(?:提前)?(?:预留|保留)|保证.{0,8}(?:安排|参观)/.test(body)) {
        return {...familyVisitDraft(),notice:'已使用机构参观回复模板。'};
      }
      return {text:body,refs:['center','intake'],canTask:true,draft:true,model};
    }
    if (!body) throw new Error('Empty family draft');
    return {text:body,refs:[],canTask:true,draft:true,model};
  }
  const parsed = JSON.parse(output);
  if (typeof parsed.answer!=='string'||!parsed.answer.trim()||!Array.isArray(parsed.refs)) throw new Error('Invalid provider response');
  const refs = [...new Set(parsed.refs.filter(id=>docs.some(doc=>doc.id===id)))];
  const body = parsed.answer.trim().replace(/\n+\s*refs\s*[:：]\s*\[\s*\]\s*$/i,'').trim();
  if (!body) throw new Error('Empty provider answer');
  const text = isDraft && !/待复核|待人工复核/.test(body) ? '草稿 · 待人工复核\n\n'+body : body;
  return {text,refs,canTask:isDraft||parsed.canTask===true,model};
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
      const result = await reply(await body(request));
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

