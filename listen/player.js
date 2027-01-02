(()=>{
 const ids=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 29, 30, 31, 35, 36, 37, 38, 39, 40, 41, 42, 43], panel=$('listenPanel'), audio=$('narrator'), button=$('hearBook'), label=button.querySelector('span');
 let active=-1, generation=0, lastSaved=-1;
 const title=()=>items[active]?.title||'';
 function keep(){
  if(active<0||!audio.duration||audio.ended||audio.currentTime<.1)return;
  save('audioLast',{i:active,sec:Math.floor(audio.currentTime)});
 }
 function stop(){
  keep();generation++;audio.pause();active=-1;panel.hidden=true;label.textContent='听书';
  audio.removeAttribute('src');audio.load();
 }
 function start(i,sec=0){
  const index=ids.indexOf(i);if(index<0)return;
  keep();const ticket=++generation;active=i;lastSaved=-1;
  const wasHidden=panel.hidden;panel.hidden=false;label.textContent='收起';
  $('nowHearing').textContent=title();$('nextSound').disabled=index===ids.length-1;
  audio.src='listen/'+String(index+1).padStart(2,'0')+'.mp3';
  audio.onloadedmetadata=()=>{if(sec>0&&sec<audio.duration-1)audio.currentTime=sec};
  audio.onerror=()=>{$('nowHearing').textContent='音频未加载，请重试'};
  audio.play().catch(()=>{if(ticket===generation&&!audio.error)$('nowHearing').textContent='点播放继续 · '+title()});
  if(cur!==i)go(i);
  if(wasHidden&&reading())reflow();
 }
 function toggle(){
  if(active>=0){stop();showResume();reflow();return}
  const old=read('audioLast',{}), i=reading()?cur:ids.includes(old.i)?old.i:ids[0];
  start(ids.includes(i)?i:ids.find(n=>n>i)??ids[0],old.i===i?old.sec:0)
 }
 window.syncListening=i=>queueMicrotask(()=>{if(cur!==i)return;showResume();
  if(active>=0&&active!==i){stop();if(i>=0)setTimeout(()=>{showResume();if(active<0&&reading())reflow()},0)}
 });
 button.onclick=toggle;
 $('restartSound').onclick=()=>{audio.currentTime=0;save('audioLast',{i:active,sec:0});audio.play().catch(()=>{})};
 function showResume(){
  label.textContent=active>=0?'收起':ids.includes(read('audioLast',{}).i)&&!reading()?'接着听':'听书'
 }
 showResume();
 $('nextSound').onclick=()=>start(ids[ids.indexOf(active)+1]);
 audio.ontimeupdate=()=>{const k=Math.floor(audio.currentTime);if(k!==lastSaved){keep();lastSaved=k}};
 audio.onended=()=>{const next=ids[ids.indexOf(active)+1];save('audioLast',{});if(next!=null)start(next);else $('nowHearing').textContent='全书已听完'};
 addEventListener('pagehide',keep);
})();

