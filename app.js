'use strict';
const paths = {
  brand:'<path d="M20.8 8.5c0 5-8.8 10.2-8.8 10.2S3.2 13.5 3.2 8.5a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/><path d="M8.5 10.5h7m-3.5-3.5v7"/>',
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  spark:'<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/><path d="M12 6c.8 3.3 2.7 5.2 6 6-3.3.8-5.2 2.7-6 6-.8-3.3-2.7-5.2-6-6 3.3-.8 5.2-2.7 6-6Z"/>',
  book:'<path d="M12 7v14M3 4h3a6 6 0 0 1 6 3 6 6 0 0 1 6-3h3v14h-3a6 6 0 0 0-6 3 6 6 0 0 0-6-3H3Z"/>',
  clipboard:'<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 11h6m-6 4h6"/>',
  flow:'<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><rect x="15" y="9" width="6" height="6" rx="1"/><path d="M9 6h2c4 0 2 6 4 6m-6 6h2c4 0 2-6 4-6"/>',
  building:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1m-8 4h1m6 0h1"/>',
  chevronRight:'<path d="m9 18 6-6-6-6"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  external:'<path d="M13 5h6v6m0-6-9 9m8-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  bed:'<path d="M3 18V7m18 11v-6a2 2 0 0 0-2-2H9v7M3 15h18M5 10h1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heartPulse:'<path d="M20.7 8.6c0 4.7-8.7 10-8.7 10s-8.7-5.3-8.7-10a4.7 4.7 0 0 1 8.7-2.3 4.7 4.7 0 0 1 8.7 2.3Z"/><path d="M4 11h4l1.5-2.5 2.5 5 2-3.5h6"/>',
  activity:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  message:'<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11h6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  send:'<path d="m21 3-7.9 18-2.7-7.4L3 10.9 21 3Zm0 0L10.4 13.6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const view = document.querySelector('#view');
const dialog = document.querySelector('#dialog');
const storageKey = 'guode-eldercare-tasks-v1';
const agentById = id => agents.find(agent=>agent.id===id);
const docById = id => knowledge.find(doc=>doc.id===id);
const sections = {overview:['运营总览','dashboard'],agents:['智能体中心','spark'],tasks:['任务管理','clipboard'],workflows:['服务流程','flow'],knowledge:['机构知识库','book']};
const zone = 'Asia/Shanghai';
const dateFormatter = new Intl.DateTimeFormat('zh-CN',{timeZone:zone,month:'long',day:'numeric',weekday:'long'});
const dayFormatter = new Intl.DateTimeFormat('zh-CN',{timeZone:zone,month:'numeric',day:'numeric'});
const statusStyle = {'待处理':'pending','进行中':'active','已完成':'done'};
let taskFilter = '全部';
let taskQuery = '';
let knowledgeFilter = '全部';
let knowledgeQuery = '';
let modelStatus = null;
let toastTimer;
let chartRange = '7';
let state = {};
let pendingRequests = new Set();
const chats = new Map();
function loadTasks() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored) && stored.every(task=>task && typeof task.title==='string' && validStatuses.includes(task.status) && agentById(task.type))) return stored;
  } catch {}
  return sampleTasks.map(task=>({...task}));
}
let tasks = loadTasks();
function saveTasks() {
  try { localStorage.setItem(storageKey,JSON.stringify(tasks)); return true; } catch { return false; }
}
const pendingCount = () => tasks.filter(task=>task.status!=='已完成').length;
function renderNav() {
  const navLink = name => '<a class="nav-item" href="#'+name+'" '+(state.page===name?'aria-current="page"':'')+'><i>'+icon(sections[name][1])+'</i><span>'+sections[name][0]+'</span>'+(name==='tasks'?'<span class="nav-count">'+pendingCount()+'</span>':'')+'</a>';
  document.querySelector('#nav').innerHTML = '<div class="nav-group"><div class="nav-label">工作空间</div>'+['overview','agents'].map(navLink).join('')+'</div><div class="nav-group"><div class="nav-label">机构运营</div>'+['tasks','workflows','knowledge'].map(navLink).join('')+'</div>';
  document.querySelector('#noticeDot').hidden = pendingCount()===0;
}
const glyph = (name,color='green') => '<span class="glyph '+color+'">'+icon(name)+'</span>';
const button = (title, href, name, className='') => '<a class="button '+className+'" href="'+href+'">'+(name?icon(name):'')+title+'</a>';
const actionButton = (title, action, name, className='') => '<button class="button '+className+'" data-action="'+action+'">'+(name?icon(name):'')+title+'</button>';
const textLink = (text, href) => '<a class="text-link" href="'+href+'">'+text+icon('arrow')+'</a>';
function pageHead(title, detail, extra='') {
  return '<div class="page-head"><div><h1>'+title+'</h1><p>'+detail+'</p></div>'+extra+'</div>';
}
function agentCard(agent) {
  return '<a class="agent-card" href="#agents/'+agent.id+'">'+glyph(agent.icon,agent.color)+'<i class="agent-arrow">'+icon('arrow')+'</i><strong>'+agent.title+'</strong><p>'+agent.description+'</p></a>';
}
function metric(label,value,unit,tag,name,color,href,action='') {
  const content = '<div class="metric-top">'+glyph(name,color)+label+'</div><div class="metric-bottom"><strong class="number">'+value+(unit?'<small>'+unit+'</small>':'')+'</strong><span class="metric-tag '+color+'">'+tag+'</span></div>';
  if (href) return '<a class="metric" href="'+href+'">'+content+'</a>';
  return '<button class="metric" data-action="'+action+'">'+content+'</button>';
}
function taskRow(task) {
  const agent = agentById(task.type);
  return '<button class="task-row" data-task="'+escapeText(task.id)+'">'+glyph(agent.icon,agent.color)+'<span class="row-content"><strong>'+escapeText(task.title)+'</strong><small>'+escapeText(task.owner)+' · '+escapeText(task.due||'未设置截止时间')+'</small></span>'+status(task.status)+'</button>';
}
function status(value) {
  return '<span class="status '+statusStyle[value]+'">'+value+'</span>';
}
function overview() {
  const today = '<span class="date-chip">'+icon('calendar')+dateFormatter.format(new Date())+'</span>';
  return pageHead('运营总览','福州市国德老年康养中心 · 机构运营工作台',today)
    +'<section class="hero" aria-label="养老服务工作台"><div class="hero-visual" aria-hidden="true"><span class="orb-ring ring-outer"></span><span class="orb-ring ring-inner"></span><span class="orb-center">'+icon('brand')+'</span><span class="orbit-icon orbit-first">'+icon('clipboard')+'</span><span class="orbit-icon orbit-second">'+icon('activity')+'</span><span class="orbit-icon orbit-third">'+icon('message')+'</span></div><div class="hero-copy"><span class="hero-kicker">'+icon('brand')+' 福州国德 · 医养结合</span><h2>养老机构<br>AI 智能体平台</h2><p>从入住咨询到照护交班，让服务团队在同一处协作。</p><div class="hero-actions">'+button(document.body.dataset.cloudSite?'打开云端大模型':'使用智能体',document.body.dataset.cloudSite||'#agents/intake','spark','light')+button('查看机构知识','#knowledge','book','glass')+'</div></div></section>'
    +'<section class="metrics" aria-label="机构与运营指标">'
    +metric('设置床位','1,350','张','官网公开','bed','green','','institution')
    +metric('业务智能体',agents.length,'个','可使用','spark','blue','#agents')
    +metric('待办任务',pendingCount(),'项','演示台账','clock','amber','#tasks')
    +metric('机构知识条目',knowledge.length,'条','官网整理','book','purple','#knowledge')+'</section>'
    +'<section class="section"><div class="section-head"><div><h2>AI 智能体</h2><p>选择助手，开始办理对应业务</p></div>'+textLink('全部智能体','#agents')+'</div><div class="agent-grid">'+agents.map(agentCard).join('')+'</div></section>'
    +'<section class="section split" aria-label="运营动态"><div class="panel"><div class="panel-head"><div><h2>近期任务</h2><p>演示台账 · 待跟进事项</p></div>'+textLink('查看全部','#tasks')+'</div><div class="task-list">'+(tasks.filter(task=>task.status!=='已完成').slice(0,3).map(taskRow).join('')||'<p class="empty">暂无待办任务</p>')+'</div></div>'
    +'<div class="panel"><div class="panel-head"><div><h2>智能体使用趋势</h2><p>演示数据 · 会话次数</p></div><select id="chartRange" class="chart-select" aria-label="趋势时间范围"><option value="7" '+(chartRange==='7'?'selected':'')+'>近 7 天</option><option value="14" '+(chartRange==='14'?'selected':'')+'>近 14 天</option></select></div><div id="chart">'+chartMarkup()+'</div></div></section>';
}
function chartMarkup() {
  const fortnight = chartRange==='14';
  const counts = fortnight ? [9,14,18,11,23,19,28] : [7,10,8,15,12,17,20];
  const max = fortnight?30:24;
  const dates = counts.map((_,index)=>dayFormatter.format(new Date(Date.now()-((counts.length-1-index)*(fortnight?2:1)+(fortnight?1:0))*86400000)));
  return '<div class="chart" aria-label="智能体会话次数趋势"><div class="chart-grid" aria-hidden="true">'+[max,max*2/3,max/3,0].map(value=>'<span><small>'+value+'</small></span>').join('')+'</div><div class="bars">'+counts.map((value,index)=>'<div class="bar" tabindex="0" role="img" aria-label="'+dates[index]+(fortnight?'起两天':'')+'，'+value+'次" data-value="'+value+'" style="height:'+(value/max*100)+'%"></div>').join('')+'</div><div class="chart-labels" aria-hidden="true">'+dates.map(date=>'<span>'+date+'</span>').join('')+'</div></div>';
}
function agentsPage() {
  return pageHead('智能体中心','根据入住接待、日常照护、康复随访和家属沟通选择助手。')
    +'<div class="agent-grid full">'+agents.map(agentCard).join('')+'</div>';
}
function workflowPage() {
  return pageHead('服务流程','按场景查看处理步骤，使用助手准备材料，再由工作人员复核。')
    +'<div class="workflow">'+workflows.map(item=>{
      const agent = agentById(item.agent);
      return '<article class="panel flow-card">'+glyph(agent.icon,agent.color)+'<h2>'+item.title+'</h2><ol>'+item.steps.map(step=>'<li>'+step+'</li>').join('')+'</ol>'+textLink('打开'+agent.title,'#agents/'+agent.id)+'</article>';
    }).join('')+'</div>';
}
function searchControl(id,query,placeholder){
  return '<label class="control search-wrap">'+icon('search')+'<input id="'+id+'" type="search" aria-label="'+placeholder+'" placeholder="'+placeholder+'" value="'+escapeText(query)+'"></label>';
}
function tasksPage(){
  return pageHead('任务管理','跟进入住、照护、康复及家属沟通事项。记录保存在当前浏览器。',actionButton('新建任务','newTask','plus'))
    +'<div class="controls">'+searchControl('taskSearch',taskQuery,'搜索任务名称或负责小组')+'<div class="tabs" id="taskTabs" aria-label="任务状态">'+taskTabs()+'</div></div><div id="taskResults">'+taskResults()+'</div>';
}
function taskTabs(){
  return ['全部',...validStatuses].map(value=>'<button class="tab" data-task-filter="'+value+'" aria-pressed="'+(taskFilter===value)+'">'+value+'</button>').join('');
}
function taskResults(){
  const query = taskQuery.trim().toLowerCase();
  const found = tasks.filter(task=>(taskFilter==='全部'||task.status===taskFilter) && [task.title,task.owner,agentById(task.type).title].join(' ').toLowerCase().includes(query));
  if (!found.length) return '<div class="panel"><p class="empty">没有符合条件的任务</p></div>';
  return '<div class="panel table-panel"><table><thead><tr><th scope="col">任务</th><th scope="col">负责小组</th><th scope="col">截止时间</th><th scope="col">状态</th><th scope="col">操作</th></tr></thead><tbody>'+found.map(task=>'<tr><td><strong>'+escapeText(task.title)+'</strong><span class="subtext">'+agentById(task.type).title+'</span></td><td>'+escapeText(task.owner)+'</td><td>'+escapeText(task.due||'—')+'</td><td>'+status(task.status)+'</td><td><button class="text-link" data-task="'+escapeText(task.id)+'">查看详情 '+icon('chevronRight')+'</button></td></tr>').join('')+'</tbody></table></div>';
}
function taskForm(prefill={}){
  showModal('新建任务','<form class="modal-form" id="taskCreate"><label>任务名称<input class="control" maxlength="60" required name="title" value="'+escapeText(prefill.title)+'" placeholder="填写待跟进事项"></label><label>业务类型<select class="control" name="type">'+agents.map(agent=>'<option value="'+agent.id+'" '+(prefill.agent===agent.id?'selected':'')+'>'+agent.title+'</option>').join('')+'</select></label><label>截止时间<input name="due" type="time" class="control"></label><label>任务备注<textarea class="control" name="note" maxlength="4000" placeholder="可填写脱敏的情况或待核实事项">'+escapeText(prefill.note?.slice(0,4000))+'</textarea></label><div class="modal-actions">'+actionButton('取消','close',null,'secondary')+'<button type="submit" class="button">创建任务</button></div></form>');
}
function taskDetail(id){
  const task = tasks.find(item=>item.id===id);
  if (!task) return;
  showModal('任务详情','<p><strong>'+escapeText(task.title)+'</strong></p><dl><div><dt>负责小组</dt><dd>'+escapeText(task.owner)+'</dd></div><div><dt>截止时间</dt><dd>'+escapeText(task.due||'未设置')+'</dd></div></dl><p class="task-note">'+escapeText(task.note||'暂无备注')+'</p><form class="modal-form" id="taskUpdate"><input type="hidden" name="taskId" value="'+escapeText(id)+'"><label>任务状态<select class="control" name="status">'+validStatuses.map(value=>'<option '+(value===task.status?'selected':'')+'>'+value+'</option>').join('')+'</select></label><div class="modal-actions"><button type="button" class="button secondary" data-action="close">取消</button><button type="submit" class="button">保存状态</button></div></form>');
}
function knowledgePage(){
  return pageHead('机构知识库','基于福州市国德老年康养中心官网公开栏目整理。')
    +'<div class="controls">'+searchControl('knowledgeSearch',knowledgeQuery,'搜索服务、地址或入住流程')+'<div class="tabs" id="knowledgeTabs" aria-label="知识分类">'+knowledgeTabs()+'</div></div><div id="knowledgeResults">'+knowledgeResults()+'</div>';
}
function knowledgeTabs(){
  return ['全部',...new Set(knowledge.map(doc=>doc.category))].map(value=>'<button class="tab" data-knowledge-filter="'+value+'" aria-pressed="'+(knowledgeFilter===value)+'">'+value+'</button>').join('');
}
function knowledgeResults(){
  const query = knowledgeQuery.trim().toLowerCase();
  const found = knowledge.filter(doc=>(knowledgeFilter==='全部'||doc.category===knowledgeFilter)&&[doc.title,doc.text,doc.tags].join(' ').toLowerCase().includes(query));
  if (!found.length) return '<div class="panel"><p class="empty">没有符合条件的知识条目</p></div>';
  return '<div class="knowledge-grid">'+found.map(doc=>'<article class="panel doc-card"><span class="doc-meta">'+icon('book')+doc.category+'</span><h2>'+doc.title+'</h2><p>'+doc.text+'</p>'+publicLink(doc)+'</article>').join('')+'</div>';
}
function publicLink(doc, label=doc.source){
  return '<a class="text-link" href="'+doc.url+'" target="_blank" rel="noopener noreferrer">'+label+icon('external')+'</a>';
}
function messagesFor(agentId){
  if (!chats.has(agentId)) chats.set(agentId,[]);
  return chats.get(agentId);
}
function messageMarkup(message,index){
  const refs = (message.refs||[]).map(docById).filter(Boolean);
  const actions = message.canTask ? '<div class="message-actions"><button data-copy="'+index+'">复制内容</button><button data-from-message="'+index+'">转为待办</button></div>' : '';
  const modelBadge = message.model ? '<div class="response-model">'+icon('spark')+escapeText(message.model)+' 生成</div>' : '';
  const draftLabel = message.draft ? '<div class="draft-label">待人工复核</div>' : '';
  const notice = message.notice ? '<div class="draft-label">'+escapeText(message.notice)+'</div>' : '';
  return '<div class="msg '+message.role+'">'+modelBadge+draftLabel+notice+'<p>'+escapeText(message.text)+'</p>'+(refs.length?'<div class="source-links"><span>参考来源</span>'+refs.map(doc=>publicLink(doc,doc.title)).join('')+'</div>':'')+actions+'</div>';
}
function conversationMarkup(agent){
  const waiting = modelStatus ? '大模型正在生成回复…' : '正在处理…';
  return '<div class="msg"><p>'+agent.role+'</p></div>'+messagesFor(agent.id).map(messageMarkup).join('')+(pendingRequests.has(agent.id)?'<div class="msg"><p>'+waiting+'</p></div>':'');
}
function chatPage(agent){
  return pageHead(agent.title,agent.description,button('返回智能体','#agents',null,'secondary'))
    +'<div class="chat-grid"><section class="panel chat-panel" aria-label="智能体对话"><div class="panel-head chat-title"><div class="chat-heading">'+glyph(agent.icon,agent.color)+'<div><h2>'+agent.title+'</h2><p id="chatMode">'+escapeText(chatModeText())+'</p></div></div><button class="text-link" data-action="clearChat">新对话</button></div>'
    +'<div class="conversation" id="conversation" role="log" aria-label="对话记录">'+conversationMarkup(agent)+'</div><form class="composer" id="composer"><textarea class="control" rows="1" name="question" id="question" aria-label="输入消息" placeholder="输入问题或粘贴脱敏工作记录…" maxlength="2000" required></textarea><button type="submit" class="button" '+(pendingRequests.has(agent.id)?'disabled':'')+'>'+icon('send')+'发送</button><p class="composer-note">使用虚构或脱敏信息。草稿应由工作人员复核。</p></form></section>'
    +'<aside class="panel prompt-panel"><h2>快捷提问</h2>'+agent.prompts.map((prompt,index)=>'<button class="prompt" data-prompt="'+index+'">'+escapeText(prompt)+icon('arrow')+'</button>').join('')+textLink('查阅机构知识库','#knowledge')+'</aside></div>';
}
function updateChat(){
  const agent = agentById(state.id);
  const region = document.querySelector('#conversation');
  if (!agent || !region) return;
  region.innerHTML = conversationMarkup(agent);
  region.scrollTop = region.scrollHeight;
  document.querySelector('#composer button').disabled = pendingRequests.has(agent.id);
}
async function sendQuestion(question){
  const agent = agentById(state.id);
  if (!agent || !question.trim() || pendingRequests.has(agent.id)) return;
  question = question.trim().slice(0,2000);
  const entries = messagesFor(agent.id);
  const previous = entries.filter(message=>message.role==='user').at(-1)?.text;
  const history = entries.filter(message=>message.role==='user'||message.role==='assistant').slice(-6);
  entries.push({role:'user',text:question});
  pendingRequests.add(agent.id);
  updateChat();
  let reply;
  try {
    const local = localReply(question,agent,previous);
    if (modelStatus && !(local.canTask===false && /如情况正在发生/.test(local.text))) {
      const res = await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({agent:agent.id,question,history:history.map(({role,text})=>({role,text}))}),signal:AbortSignal.timeout(118000)});
      if (!res.ok) throw new Error('model_unavailable');
      reply = await res.json();
      if (typeof reply.text !== 'string' || !reply.text.trim()) throw new Error('empty_reply');
    } else {
      reply = local;
    }
    entries.push({role:'assistant',...reply});
  } catch {
    const fallback = localReply(question,agent,previous);
    entries.push({role:'assistant',...fallback,notice:'模型暂时不可用，已使用本地模板。'});
  } finally {
    pendingRequests.delete(agent.id);
    if (state.page==='agents' && state.id===agent.id) updateChat();
  }
}
function showModal(title,content){
  document.querySelector('#dialogBody').innerHTML = '<div class="modal-head"><h2 id="dialogTitle">'+title+'</h2><button class="icon-button" type="button" data-action="close" aria-label="关闭">'+icon('close')+'</button></div><div class="modal-body">'+content+'</div>';
  if (!dialog.open) dialog.showModal();
}
function institution(){
  showModal('福州市国德老年康养中心','<dl><div><dt>官网地址</dt><dd>福州市仓山区建新镇金塘路2号</dd></div><div><dt>咨询电话</dt><dd><a class="text-link" href="tel:4000966968">400-096-6968</a></dd></div><div><dt>设置床位</dt><dd>1,350 张（官网公开规模）</dd></div><div><dt>公开资料</dt><dd>'+publicLink(docById('center'))+'<br>'+publicLink(docById('intake'))+'<br>'+publicLink(docById('daily'))+'<br>'+publicLink(docById('space'))+'</dd></div></dl><p>工作台为独立演示原型。任务、趋势和配图均为演示内容。</p>');
}
function chatModeText(){
  return modelStatus ? modelStatus.model+' · 人工复核' : '本地演示 · 官网问答与草稿模板';
}
function modeDialog(){
  const mode = modelStatus?.provider;
  const detail = mode==='local' ? '对话由本机运行的 '+escapeText(modelStatus.model)+' 生成，并引用平台内的机构公开知识。'
    : mode==='cloudflare' ? '对话由云端 '+escapeText(modelStatus.model)+' 生成。请使用虚构或脱敏信息。'
    : mode==='openai' ? '对话由 '+escapeText(modelStatus.model)+' 生成，请求会发送给已配置的模型服务。'
    : '智能体使用本地知识匹配和工作模板。打开本地服务可使用大模型。';
  const launchLink = !mode && location.protocol==='file:' ? '<p>'+button('打开大模型平台','http://127.0.0.1:8895/','arrow')+'</p>' : '';
  showModal(mode==='local'?'本地大模型':mode==='cloudflare'?'云端大模型':mode==='openai'?'模型模式':'演示模式','<p>'+detail+'</p>'+launchLink+'<p>任务保存在当前浏览器，对话在页面会话中保留。请使用虚构或脱敏信息。</p>');
}
function notifyToast(message){
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{toast.hidden=true;},2700);
}
function toggleMenu(force){
  const sidebar = document.querySelector('#sidebar');
  const shown = sidebar.classList.toggle('open',force);
  document.querySelector('#scrim').hidden = !shown;
  document.querySelector('.mobile-menu').setAttribute('aria-expanded',String(shown));
}
function route(focus=false){
  const [page,id] = location.hash.slice(1).split('/');
  state = {page:Object.hasOwn(sections,page)?page:'overview',id:page==='agents'&&agentById(id)?id:null};
  renderNav();
  document.querySelector('#crumb').textContent = state.id ? agentById(state.id).title : sections[state.page][0];
  view.innerHTML = ({overview,agents:()=>state.id?chatPage(agentById(state.id)):agentsPage(),tasks:tasksPage,workflows:workflowPage,knowledge:knowledgePage})[state.page]();
  if (state.id) updateChat();
  if (focus) {window.scrollTo(0,0);view.focus({preventScroll:true});}
}
function refreshTasks(){
  renderNav();
  if (state.page==='tasks') document.querySelector('#taskResults').innerHTML = taskResults();
  if (state.page==='overview') route();
}
async function copyReply(text){
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const buffer = document.createElement('textarea');
    buffer.value = text;
    buffer.style.position = 'fixed';
    buffer.style.opacity = 0;
    document.body.append(buffer);
    buffer.select();
    let copied;
    try {copied = document.execCommand('copy');} catch {}
    buffer.remove();
    if (!copied) {notifyToast('复制不可用，请选中草稿手动复制');return;}
  }
  notifyToast('已复制内容');
}
document.querySelectorAll('[data-icon]').forEach(element=>{element.innerHTML=icon(element.dataset.icon);});
document.addEventListener('click', event=>{
  const anchor = event.target.closest('.nav-item, .brand');
  if (anchor) {toggleMenu(false);return;}
  const target = event.target.closest('[data-action],[data-task],[data-task-filter],[data-knowledge-filter],[data-prompt],[data-copy],[data-from-message]');
  if (!target) return;
  const d = target.dataset;
  if (d.action) {
    const actions = {
      menu:()=>toggleMenu(!document.querySelector('#sidebar').classList.contains('open')),
      close:()=>dialog.close(),
      institution,
      mode:modeDialog,
      notices:()=>showModal('待办提醒','<div class="task-list">'+(tasks.filter(task=>task.status!=='已完成').map(taskRow).join('')||'<p class="empty">暂无待办任务</p>')+'</div>'),
      newTask:()=>taskForm(),
      clearChat:()=>{if(pendingRequests.has(state.id)){notifyToast('请等待当前回复完成');return;}chats.set(state.id,[]);updateChat();document.querySelector('#question').value='';document.querySelector('#question').focus();notifyToast('已开始新对话');}
    };
    event.preventDefault();
    actions[d.action]?.();
  } else if (d.task) {
    taskDetail(d.task);
  } else if (d.taskFilter) {
    taskFilter = d.taskFilter;
    document.querySelectorAll('[data-task-filter]').forEach(control=>control.setAttribute('aria-pressed',String(control.dataset.taskFilter===taskFilter)));
    document.querySelector('#taskResults').innerHTML = taskResults();
  } else if (d.knowledgeFilter) {
    knowledgeFilter = d.knowledgeFilter;
    document.querySelectorAll('[data-knowledge-filter]').forEach(control=>control.setAttribute('aria-pressed',String(control.dataset.knowledgeFilter===knowledgeFilter)));
    document.querySelector('#knowledgeResults').innerHTML = knowledgeResults();
  } else if (d.prompt!==undefined) {
    sendQuestion(agentById(state.id).prompts[Number(d.prompt)]);
  } else if (d.copy!==undefined) {
    copyReply(messagesFor(state.id)[Number(d.copy)].text);
  } else if (d.fromMessage!==undefined) {
    taskForm({agent:state.id,title:agentById(state.id).task,note:messagesFor(state.id)[Number(d.fromMessage)].text});
  }
});
document.addEventListener('input',event=>{
  if (event.target.id==='taskSearch') {
    taskQuery = event.target.value;
    document.querySelector('#taskResults').innerHTML = taskResults();
  }
  if (event.target.id==='knowledgeSearch') {
    knowledgeQuery = event.target.value;
    document.querySelector('#knowledgeResults').innerHTML = knowledgeResults();
  }
});
document.addEventListener('change',event=>{
  if (event.target.id==='chartRange') {
    chartRange = event.target.value;
    document.querySelector('#chart').innerHTML = chartMarkup();
  }
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape') toggleMenu(false);
  if (event.target.id==='question' && event.key==='Enter' && (event.ctrlKey||event.metaKey)) {
    event.preventDefault();
    document.querySelector('#composer').requestSubmit();
  }
});
document.addEventListener('submit',event=>{
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  if (form.id==='composer') {
    const question = data.get('question').trim();
    if (!question || pendingRequests.has(state.id)) return;
    form.reset();
    sendQuestion(question);
    form.querySelector('textarea').focus();
  } else if (form.id==='taskCreate') {
    const agent = agentById(data.get('type'));
    const title = data.get('title').trim();
    if (!agent || !title) {notifyToast('请填写任务名称');return;}
    const taskId = crypto.randomUUID?.() || String(Date.now())+'-'+Math.random().toString(36).slice(2);
    tasks.unshift({id:taskId,title,type:agent.id,owner:agent.owner,due:data.get('due'),status:'待处理',note:data.get('note').trim()});
    const saved = saveTasks();
    dialog.close();
    refreshTasks();
    notifyToast(saved?'任务已创建':'任务已创建，浏览器存储不可用');
  } else if (form.id==='taskUpdate') {
    const task = tasks.find(item=>item.id===data.get('taskId'));
    if (!task || !validStatuses.includes(data.get('status'))) return;
    task.status = data.get('status');
    const saved = saveTasks();
    dialog.close();
    refreshTasks();
    notifyToast(saved?'任务状态已保存':'任务已更新，浏览器存储不可用');
  }
});
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();toggleMenu(false);route(true);});
route();
if (!document.body.hasAttribute('data-static-preview') && (location.protocol==='http:'||location.protocol==='https:')){
  fetch('/api/config',{signal:AbortSignal.timeout(3000)}).then(result=>result.ok?result.json():{}).then(config=>{
    if (config.enabled===true && typeof config.model==='string') modelStatus = config;
    if (modelStatus) document.querySelector('#modeLabel').textContent = modelStatus.provider==='local'?'本地大模型':'模型模式';
    const label = document.querySelector('#chatMode');
    if (label) label.textContent = chatModeText();
  }).catch(()=>{});
}





