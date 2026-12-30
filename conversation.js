'use strict';
(async()=>{
const root='https://memoir-family-inbox.frank07fan.workers.dev/ai/';
const invite=location.hash.match(/^#talk=([a-f0-9]{64})$/);
if(invite)history.replaceState({},'',location.pathname);
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('memoir1.'+k))??d}catch{return d}};
function save(k,v){try{localStorage.setItem('memoir1.'+k,JSON.stringify(v));return true}catch{return false}}
let token=invite?.[1];
try{if(token)sessionStorage.setItem('memoir.invite',token);token=token||sessionStorage.getItem('memoir.invite')}catch{}
const chat=document.createElement('deep-chat');
chat.chatStyle={width:'100%',height:'100dvh',fontSize:'19px',fontFamily:'system-ui, sans-serif'};
chat.remarkable={html:false,linkify:false,applyHTML:false};
const plain=s=>s.replaceAll('<','＜').replaceAll('](',']（').replaceAll('][',']［');
const notes=read('pageNotes',[]).filter(n=>n.topic&&!/测试|test/i.test(n.comment||n.draft||''));
const old=notes.filter(n=>n.chatAI).slice(0,10).reverse().flatMap(n=>[...(n.comment||n.draft?[{role:'user',text:n.comment||n.draft}]:[]),...(n.reply?[{role:'ai',text:n.reply}]:[])]);
const titles=["小学与童年线索", "青年中学给与的--引子", "青年中学给予的--1", "青中给予--2", "青中给予--3", "青中给予--4", "青中给予--5", "青中给予--6", "青中给与--7", "青年给予--8", "青中给予--9", "青中给予--10a", "青中给予--10b", "青中给予--11", "青中给予--12", "青中给予--13", "青中给予--14", "青中给予--15", "青中给予--16", "青中给予--17", "青中给予--18", "青中给予--19", "青中给予--20", "青中给予--21", "青中给予--22", "青中给予--23", "青中给予--24", "塔基山与高二（1）班（原帖未编号）", "青中给予第25篇", "青中给予--26", "中给予--27", "青中给予--28", "高中毕业后的升学选择", "父母相关线索", "这半年第1篇《警察来的电话》", "补充  《这半年1警察来的电话》:", "这半年2    转院到浙一", "这半年3         保守治疗？还是手术？", "这半年4   怎么住进了神经科？", "这半年--5   板着脸，无可奈何！", "这半年--6   说是走实际是跳", "这半年--7    不得不信老大命大", "我是个幸运的人", "台风“巴威”来临前"];
const historyKey='conversation.v1';
const records=token?read(historyKey,old):[];
const parts=new URLSearchParams(location.search);
let article=parts.get('article')||'',page=Number(parts.get('page'))||0;
const back=()=>{if(document.referrer.startsWith(location.origin+location.pathname.replace(/chat\.html$/,''))&&history.length>1)history.back();else location.assign('./'+(page?'#post-'+page:''))};
const request=(route,data,signal)=>fetch(root+route,{method:'POST',credentials:'omit',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),signal:signal||AbortSignal.timeout(12000)});
let all=[],selected=null,busy=false;
const hidden=new Set(read('removedTopics',[])),changes=read('topicUpdates',{}),counts=read('freeChatCounts',{});
const previous={};for(const n of notes)if(n.chatAI)previous[n.topic]=(previous[n.topic]||0)+1;
const used=id=>(previous[id]||0)+(counts[id]||0);
let syncing=false,again=false;
async function sync(){
 if(!token)return;
 if(syncing){again=true;return}
 syncing=true;
 const patch={...changes};
 try{
  const r=await request('topics',{text:{changes:patch,counts:Object.fromEntries([...new Set([...Object.keys(previous),...Object.keys(counts)])].map(id=>[id,used(id)]))}});
  if(!r.ok)return;
  const j=await r.json();save('weeklyTopics',j.extra);
  const ids=new Set(all.map(t=>t[0]));all.unshift(...j.extra.filter(t=>!ids.has(t[0])));
  for(const id in patch)if(changes[id]===patch[id])delete changes[id];
  save('topicUpdates',changes);hidden.clear();j.hidden.forEach(id=>hidden.add(id));
  for(const id in changes)if(changes[id])hidden.add(id);else hidden.delete(id);
  save('removedTopics',[...hidden])
 }catch{}finally{syncing=false;if(again){again=false;sync()}}
}
function notice(text){chat.addMessage({role:'ai',text:plain(text)})}
function suggest(){
 if(busy)return;
 const active=all.filter(t=>!hidden.has(t[0]));
 const t=active.find(x=>x!==selected&&!used(x[0]))||active.find(x=>x!==selected)||active[0];
 if(!t)return notice('暂时没有新话题。想说什么都可以直接写。');
 selected=t;all.push(...all.splice(0,all.indexOf(t)+1));
 notice(t[5])
}
let undo;
function skip(){
 if(busy)return;
 if(!selected)return notice('先点「换个话题」选一个，才可以移除。');
 undo=selected[0];hidden.add(undo);changes[undo]=true;save('topicUpdates',changes);save('removedTopics',[...hidden]);sync();selected=null;suggest()
}
function restore(){
 const id=undo||[...hidden].at(-1);if(!id)return notice('没有已移除的话题。');
 hidden.delete(id);changes[id]=false;undo=null;save('topicUpdates',changes);save('removedTopics',[...hidden]);sync();notice('已恢复上一个移除的话题。')
}
function source(){
 const reply=records.filter(x=>x.role==='ai').at(-1)?.text||'';
 const i=titles.findIndex(t=>reply.includes('《'+t+'》'));
 const n=i>=0?i+1:selected?selected[1]+1:page;
 if(!n)return notice('这条回复没有提到具体篇名。');
 location.assign('./#post-'+n)
}
function exportChat(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',records.map(m=>(m.role==='ai'?'AI　':'我　')+m.text).join('\n\n')],{type:'text/plain;charset=utf-8'}));a.download='聊往事.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function balance(){
 if(!token)return notice('请从珀珀给您的专用链接进入。');
 try{const r=await request('usage',{});if(!r.ok)throw Error();const v=await r.json();notice('本月 AI 额度约剩 '+v.percent+'%，每月 1 日更新。')}catch{notice('暂时查不到额度，稍后再试。')}
}
const action=(name,onClick,position='dropup-menu')=>({position,styles:{button:{default:{text:{content:name}}},dropup:{default:{iconContainer:{display:'none'}}}},tooltip:{text:name},onClick:()=>{onClick()}});
chat.customButtons=[action('返回',back,'outside-start'),action('读原文',source),action('换个话题',suggest),action('不喜欢',skip),action('恢复话题',restore),action('剩余额度',balance),action('导出聊天',exportChat)];
chat.textInput={placeholder:{text:token?'在这里写字':'请用专用链接开启 AI'},characterLimit:5000,disabled:!token};
chat.introMessage={text:token?'我是 AI。想聊什么都可以，也可以让我帮您找一段以前写过的事。':'请从珀珀给您的专用链接进入，才能和 AI 聊天。'};
chat.history=records.slice(-80).map(m=>({role:m.role,text:plain(m.text)}));
if(article)chat.history.push({role:'ai',text:plain('您刚才在读《'+article+'》。想从哪儿聊起？')});
let agreed=false;
chat.connect={stream:true,handler:async(body,signals)=>{
 const text=body.messages.at(-1)?.text?.trim();
 if(!token||!text){signals.onClose();return}
 const ac=new AbortController();let stopped=false,answer='',done=false;
 signals.stopClicked.listener=()=>{stopped=true;ac.abort()};
 signals.onOpen();busy=true;
 try{
  if(!agreed&&!confirm('您写的内容、近期及相关旧对话和回忆录片段会交给 Google Gemini 回答。聊天记录保存在这个浏览器。继续吗？')){await signals.onResponse({text:'这条没有发送。'});return}
  agreed=true;
  const m={role:'user',text};
  records.push(m);save(historyKey,records);
  const subject=selected?.[5]||'';
  if(selected){const id=selected[0];counts[id]=(counts[id]||0)+1;save('freeChatCounts',counts);sync()}
  const recent=[];let n=0;
  for(const v of records.slice(-14).reverse()){
   const s=v.text.slice(0,5000);if(n+s.length>11500)break;
   recent.unshift({role:v.role,text:s});n+=s.length
  }
  const older=records.slice(0,records.length-recent.length);
  const verbs=text.match(/[\u4e00-\u9fff]{2,}/g)||[];
  const keys=new Set(verbs.flatMap(w=>Array.from(w.slice(1),(_,i)=>w.slice(i,i+2))).slice(0,60));
  if(keys.size&&recent.length<14){
   const match=older.filter(v=>v.role==='user').map(v=>({v,score:[...keys].filter(k=>v.text.includes(k)).length})).sort((a,b)=>b.score-a.score)[0];
   if(match?.score>=2)recent.unshift({role:'user',text:'（以前聊过）'+match.v.text.slice(0,450)})
  }
  const r=await request('chat',{messages:recent,article,subject},ac.signal);
  if(!r.ok){
   const err=await r.json().catch(()=>({}));
   throw Error(err.error==='monthly'?'本月可用额度不足，请下月再聊。':r.status===403?'请重新打开珀珀给您的专用链接。':'暂时没能回答，请稍后再试。')
  }
  const reader=r.body.getReader(),dec=new TextDecoder();let buf='';
  for(;;){
   const x=await reader.read();if(x.done)break;
   buf+=dec.decode(x.value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
   for(const line of lines){
    if(!line)continue;
    const ev=JSON.parse(line);
    if(ev.text&&!stopped){answer+=ev.text;await signals.onResponse({text:plain(ev.text)})}
    if(ev.done)done=true
   }
  }
  if(!done&&!stopped)throw Error('连接中断了，您可以继续问。')
 }catch(e){if(!stopped)await signals.onResponse({text:(answer?'\n\n':'')+(/^[\u4e00-\u9fff]/.test(e.message)?e.message:'连接暂时中断，稍后再试。')})}
 finally{
  if(answer){records.push({role:'ai',text:answer});if(!save(historyKey,records))notice('本机空间不足，请先导出聊天。')}
  busy=false;signals.onClose()
 }
}};
document.body.append(chat);
try{all=[...read('weeklyTopics',[]),...await (await fetch('./topics.json')).json()]}catch{}
sync();addEventListener('online',sync);
})();
