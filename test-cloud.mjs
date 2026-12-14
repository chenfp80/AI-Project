import assert from 'node:assert/strict';
import worker from './worker.mjs';
const site='https://example.workers.dev';
let calls=0, prompt, limited=false;
const env={CHAT_LIMIT:{limit:async()=>({success:!limited})},AI:{run:async(id,request)=>{
  assert.equal(id,'@cf/qwen/qwen3.8-27b');
  calls++; prompt=request;
  return {choices:[{message:{content:request.response_format?
    JSON.stringify({answer:'地址是福州市仓山区建新镇金塘路2号。',refs:['center','unknown'],canTask:true}):
    '您好，欢迎来院参观！可以拨打 400-096-6968 与接待人员确认参观时间。'}}]};
}}};
const post=(input,origin=site)=>worker.fetch(new Request(site+'/api/chat',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(input)}),env);
const config=await worker.fetch(new Request(site+'/api/config'),env);
assert.equal((await config.json()).provider,'cloudflare');
const family=await (await post({agent:'family',question:'起草一条参观预约的回复'})).json();
assert.equal(family.model,'Qwen 3.8 27B');
assert.match(family.text,/400-096-6968/);
assert.equal(family.draft,true);
assert.equal(prompt.response_format,undefined);
const contact=await (await post({agent:'intake',question:'地址在哪'})).json();
assert.deepEqual(contact.refs,['center']);
assert.equal(prompt.response_format.type,'json_schema');
assert.equal((await post({agent:'intake',question:'地址在哪'},'https://other.example')).status,403);
limited=true;
assert.equal((await post({agent:'intake',question:'地址在哪'})).status,429);
assert.equal(calls,2);
console.log('PASS Workers routing, Qwen contract, source filtering and rate limit with mock bindings');
