const publicSite = 'http://fz.smguode.com/';
const brandSite = publicSite + 'index.php?c=category&id=17';
const lifeSite = publicSite + 'index.php?c=category&id=4';
const spaceSite = publicSite + 'index.php?c=category&id=18';
const knowledge = [
  {id:'center', title:'机构简介与联系方式', category:'机构信息', url:publicSite, source:'国德官网首页',
    text:'福州市国德老年康养中心位于福州市仓山区建新镇金塘路2号。官网介绍其为福建省公建民营养老示范项目，设置1,350张床位，提供医养结合服务。官网咨询电话为400-096-6968。1,350张为公开设置规模，当前空床、费用与收住条件需向院方确认。',
    tags:'机构 简介 地址 在哪 怎么走 联系 电话 床位 空床 床 费用 收费 价 钱 报价 福州 仓山 金塘'},
  {id:'intake', title:'参观、评估与入住流程', category:'入住服务', url:brandSite, source:'国德官网 · 品牌简介',
    text:'官网列出的流程包括网上留言或电话咨询、到院评估参观并预订床位、入院评估并签订合同与建立档案、适应机构生活后正式入住。请通过官网咨询电话确认参观时间、评估要求、资料清单和实时床位。',
    tags:'入住 参观 预约 评估 预订 入院 合同 资料 携带 申请 探访 看院'},
  {id:'daily', title:'生活照料与营养膳食', category:'照护服务', url:lifeSite, source:'国德官网 · 养老生活',
    text:'养老生活栏目介绍了个人清洁、助浴、就医陪护、安全管理、用药提醒等日常服务，并介绍了由营养师参与的适老膳食、文化活动与健康档案服务。具体服务内容以院方评估与确认安排为准。',
    tags:'照料 照护 助浴 饮食 吃饭 膳食 营养 护理 用药提醒 生活 健康档案'},
  {id:'medical', title:'医养结合与康复服务', category:'照护服务', url:brandSite, source:'国德官网 · 品牌简介',
    text:'官网介绍中心内设老年医院，设有医师、护理和多学科康复团队，并提供相关医疗护理、康复及养护服务。护理团队提供全天生活照料。康复服务由专业人员评估具体需求后安排。',
    tags:'医疗 医养 医院 康复 护理 训练 专业 安宁 随访 治疗师'},
  {id:'home', title:'居家服务', category:'照护服务', url:brandSite, source:'国德官网 · 品牌简介',
    text:'品牌简介介绍面向居家长者延伸服务，内容包含生活照料与医疗护理。能否上门、覆盖区域及收费请直接联系院方确认。',
    tags:'居家 上门 家里 服务范围 覆盖 到家'},
  {id:'space', title:'适老环境和乐龄活动', category:'适老生活', url:spaceSite, source:'国德官网 · 适老环境',
    text:'官网展示居室、活动大厅、老年大学、康复与门诊区域。适老设施包括防滑地面、走道扶手、卫生间安全扶手及淋浴座椅。公开展示的活动包括书画、歌唱与手工。',
    tags:'环境 房间 居室 房型 设施 活动 老年大学 手工 书画 扶手 防滑 无障碍 乐龄'}
];
const agents = [
  {id:'intake', title:'入住咨询助手', icon:'clipboard', color:'green', description:'解答服务、床位与参观流程问题', role:'根据机构公开信息答复入住、费用咨询路径与参观流程。',
    prompts:['申请入住要走哪些流程？','机构地址和咨询电话是什么？','目前还有床位吗？','有哪些居家护理服务？'], docs:knowledge.map(doc=>doc.id), task:'入住咨询跟进', owner:'接待组'},
  {id:'care', title:'照护交班助手', icon:'heartPulse', color:'blue', description:'整理照护记录，生成交班草稿', role:'只以输入的观察记录起草交班记录，标明已完成事项和需核实内容，不推断长者状况。',
    prompts:['整理交班：上午已完成生活照料，午餐记录待补','生成一份晚班交接检查清单','官网有哪些生活照料项目？'], docs:['daily','medical','space'], task:'照护交班复核', owner:'护理组'},
  {id:'rehab', title:'康复随访助手', icon:'activity', color:'purple', description:'汇总训练反馈，起草随访记录', role:'将已发生的康复服务和长者反馈整理成随访草稿，待专业人员复核。不给出训练方案、强度或医学判断。',
    prompts:['整理随访：已完成预约评估，需确认下次时间','生成一份康复随访记录模板','中心有哪些康复相关服务？'], docs:['medical','daily'], task:'康复随访复核', owner:'康复组'},
  {id:'family', title:'家属沟通助手', icon:'message', color:'amber', description:'起草参观回复、家属回访与活动通知', role:'把参观邀约、回访或活动安排写成可供工作人员复核的家属沟通稿。',
    prompts:['起草活动通知：周三下午在活动大厅做手工','起草一条参观预约的回复','介绍院内乐龄活动和适老设施'], docs:['space','intake','center','daily'], task:'家属沟通确认', owner:'社工组'}
];
const sampleTasks = [
  {id:'sample-1', title:'确认本周参观预约', type:'intake', owner:'接待组', due:'10:30', status:'待处理', note:'核对演示预约的参观日期与接待人员，确认后更新任务。'},
  {id:'sample-2', title:'复核早班照护交班记录', type:'care', owner:'护理组', due:'11:00', status:'进行中', note:'核对本班已完成事项以及仍需接班人员跟进的记录。'},
  {id:'sample-3', title:'整理康复随访反馈', type:'rehab', owner:'康复组', due:'14:30', status:'待处理', note:'整理已记录的评估安排及回访时间，交给康复组复核。'},
  {id:'sample-4', title:'审核乐龄活动通知草稿', type:'family', owner:'社工组', due:'15:00', status:'待处理', note:'确认活动时间、场地与联系人。'},
  {id:'sample-5', title:'归档昨日转介回访', type:'family', owner:'社工组', due:'已归档', status:'已完成', note:'本条记录用于演示已完成状态。'}
];
const workflows = [
  {agent:'intake', title:'咨询到入住', steps:['核对公开服务信息并答复咨询','确认参观、床位与入院评估安排','由接待人员办理合同和建档']},
  {agent:'care', title:'日常照护交班', steps:['记录本班已完成和待跟进事项','由助手整理交班草稿','护理人员复核并确认交接']},
  {agent:'rehab', title:'康复服务随访', steps:['填写已发生的评估、训练及反馈','生成随访草稿与待确认问题','康复人员核实并安排下次沟通']},
  {agent:'family', title:'家属通知与回访', steps:['录入已确认的活动或回访事项','生成待复核的沟通草稿','工作人员确认后通过机构渠道沟通']}
];
const validStatuses = ['待处理','进行中','已完成'];
function relevantDocs(question, agent) {
  const text = question.toLowerCase();
  return knowledge.filter(doc=>agent.docs.includes(doc.id))
    .map(doc=>({doc, score:doc.tags.split(' ').filter(tag=>tag.length>1 && text.includes(tag)).reduce((sum, tag)=>sum+tag.length,0)}))
    .filter(entry=>entry.score>0).sort((a,b)=>b.score-a.score).slice(0,2).map(entry=>entry.doc);
}
function asksForDraft(question) {
  return /整理|起草|生成|润色|草稿|模板|清单|检查单|写一|做一|拟一|帮忙写|代写|代回|帮.{0,4}回复|怎么回复/.test(question);
}
function isVisitDraft(question, previous='') {
  const visitTopic = /参观|看院|到院看|来院看/;
  return (asksForDraft(question) && visitTopic.test(question)) ||
    (asksForDraft(previous) && visitTopic.test(previous) && /^(?:改成|改为|改一下|加上|补充|再|更|语气|简短|口语|礼貌)/.test(question));
}
function familyVisitDraft() {
  return {
    text:'您好，欢迎来福州市国德老年康养中心参观！您大概哪天、什么时间方便？可以拨打 400-096-6968 和接待人员确认参观时间。我们在福州市仓山区建新镇金塘路2号，期待与您见面。',
    refs:['center','intake'],canTask:true,draft:true
  };
}
function localReply(question, agent, lastQuestion) {
  const combined = lastQuestion && /^(那|这个|还有|呢|继续|再详细)/.test(question) ? lastQuestion+' '+question : question;
  if (/呼吸困难|胸痛|昏迷|失去意识|大出血|窒息/.test(question)) {
    return {text:'如情况正在发生，请立刻通知现场工作人员并联系当地急救服务。待工作人员完成现场处置后，可另行整理经过与交接事项。',refs:[],canTask:false};
  }
  const docs = relevantDocs(combined, agent);
  const wantsDraft = asksForDraft(question);
  if (agent.id==='family' && isVisitDraft(question,lastQuestion)) return familyVisitDraft();
  if (agent.id==='intake' || (!wantsDraft && docs.length)) {
    if (agent.id==='intake' && /有哪些服务|服务有哪些|提供.{0,4}服务/.test(question) && docs.length===0) {
      return {text:'官网介绍的服务包括生活照料与营养膳食、医养结合与康复、适老活动，以及面向居家长者的服务。您可以继续询问其中一项，或拨打 400-096-6968 请院方确认适用服务。',refs:['daily','medical','home','space'],canTask:true};
    }
    if (!docs.length) return {text:'公开资料暂未覆盖这个问题。可以询问机构地址、入住流程、床位规模或公开服务，也可拨打官网咨询电话 400-096-6968，请工作人员确认。',refs:['center'],canTask:true};
    const requiresConfirmation = /实时|空床|有床|还有床|床位吗|多少钱|收费|价格|预约成功/.test(question);
    return {text:(requiresConfirmation?'这项信息需由院方确认。您可拨打 400-096-6968 咨询实时床位、报价或预约安排。\n\n':'')+docs.map(doc=>doc.text).join('\n\n'),refs:docs.map(doc=>doc.id),canTask:true};
  }
  if (!wantsDraft) return {text:'请提供已确认的情况，或选择右侧示例生成草稿。可使用房间代号或虚构信息。',refs:[],canTask:false};
  const brief = question.match(/[：:\n]([\s\S]+)/)?.[1].trim();
  const received = brief || '待填写';
  const drafts = {
    care:'照护交班草稿\n\n班次、区域、交接人：待填写\n本班输入记录：'+received+'\n接班待跟进：从记录中逐项核对，补充责任人和时间\n复核：交班人员确认完成事项与遗漏记录',
    rehab:'康复随访草稿\n\n日期、服务对象代号：待填写\n已记录事项与反馈：'+received+'\n后续确认：预约时间、回访方式和负责人\n复核：请康复人员核对记录及随访安排',
    family:'您好，以下事项与您同步：\n'+received+'\n如需了解详情，欢迎和我们联系。'
  };
  return {text:drafts[agent.id],refs:[],canTask:true,draft:agent.id==='family'};
}
if (typeof module!=='undefined') module.exports={knowledge,agents,relevantDocs,asksForDraft,isVisitDraft,familyVisitDraft};
