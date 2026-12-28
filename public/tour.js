const tour=document.querySelector('.tour'), theme=document.querySelector('#theme');
const views=[...tour.querySelectorAll('.step')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let deadline=0,clock,operation,active,region='Europe',room='Living room',returnTo='install',regionFrom='demo';
const records=new Map();
let connected=false,lastPlan='backup';
tour.classList.add('interactive');
const state=()=> {
  if(!records.has(room)) records.set(room,{saved:false,licensed:false,installed:false});
  return records.get(room);
};
const phases={
  reading:['Verifying the firmware','Connecting to the backup firmware','Reading the backup','Checking backup integrity','Waiting for original firmware'],
  writing:['Ready to send','Downloading firmware','Checking the downloaded image','Installing firmware','Waiting for the purifier to restart'],
  'writing-mcu':['Ready to send','Checking the downloaded image','Installing firmware','Waiting for the purifier to restart']
};
function pairingClock(selected){
  clearInterval(clock);
  const output=selected.querySelector('.countdown');
  if(!output){deadline=0;return;}
  if(!deadline)deadline=Date.now()+300000;
  function tick(){
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    output.textContent=[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':');
    if(!left)clearInterval(clock);
  }
  tick();
  clock=setInterval(tick,1000);
}
function palette(dark){
  tour.classList.toggle('dark',dark);
  theme.setAttribute('aria-pressed',String(dark));
  theme.textContent=dark?'Light mode':'Dark mode';
}
theme.hidden=false;
palette(matchMedia('(prefers-color-scheme:dark)').matches);
theme.onclick=()=>palette(!tour.classList.contains('dark'));
function updatePhone(el){
  const key=el.id, model=state();
  if(key==='saved')model.saved=true;
  if(key==='firmware'||key==='mcu'||key==='mcu-done')model.licensed=true;
  if(['backup','saved','install','firmware','installed','mcu','mcu-done','restore','restored'].includes(key))lastPlan=key;
  if(['devices','backup','saved','install','firmware','installed','journal','mcu','mcu-done','restore','restored'].includes(key))connected=true;
  // Direct chapter links start with a sample backup where the plan requires one.
  if(room==='Living room'&&['install','firmware','mcu','restore','restored'].includes(key))model.saved=true;
  if(key==='demo')connected=false;
  if(key==='installed'||key==='journal'){model.installed=true;model.licensed=true;if(room==='Living room')model.saved=true;}
  if(key==='restored')model.installed=false;
  for(const t of el.querySelectorAll('.ios text')){
    const original=t.dataset.original??t.textContent;
    t.dataset.original=original;
    let value=original;
    if(!['devices','purifier','bedroom','robot','pick-device','region'].includes(key)){
      value=value.replace('Living room',room).replace('DEMO-3H-001',room==='Bedroom'?'DEMO-3H-002':'DEMO-3H-001');
    }
    if(key!=='region')value=value.replace('Europe',region).replace('EUROPE',region.toUpperCase());
    if(original==='Demo backup available' && room==='Bedroom'&&!model.saved)value='Demo backup optional';
    if(key==='journal'&&room==='Bedroom'){
      if(original==='Required · Verified')value=model.saved?'Optional · Verified':'Optional';
      if(!model.saved&&['The verified demo backup is available in the','Backups tab.','Create a backup','Dec 28, 2026 at 9:43 PM'].includes(original))value='';
    }
    if(['bedroom','purifier'].includes(key)&&model.saved){
      if(original==='Required'||original==='Optional')value=original+' · Verified';
      if(original.startsWith('The simulated installation')||original.startsWith('This sample supports'))value='The verified demo backup is available in the';
      if(original.startsWith('device’s demo'))value='Backups tab.';
      if(original.startsWith('No operations'))value='Create a backup · Completed';
    }
    if(key==='preferences'&&original==='1')value=String([...records.values()].filter(r=>r.licensed).length);
    t.textContent=value;
  }
  if(key==='devices'){
    for(const [name,target] of [['Living room','purifier'],['Bedroom','bedroom']]){
      const link=el.querySelector('a[aria-label="'+name+'"]');
      link.setAttribute('href',records.get(name)?.installed?'#journal':'#'+target);
    }
  }
  if(key==='preferences'){
    const restore=el.querySelector('a[aria-label="Restore demo activations"]');
    restore.setAttribute('href',model.licensed?'#firmware':'#install');
  }
  if(key==='catalog'){
    el.querySelector('a[aria-label="Matter firmware · ESP32"]').setAttribute('href',model.licensed?'#firmware':'#install');
  }
}
function show(){
  clearTimeout(operation);
  const target=document.getElementById(location.hash.slice(1));
  if(target?.id==='migration'&&active)return;
  const selected=target?.classList.contains('step')?target:views[0];
  const old=active;
  active=selected;
  for(const el of views) el.hidden=el!==selected;
  updatePhone(selected);
  pairingClock(selected);
  for(const link of tour.querySelectorAll('nav a')){
    if(link.hash==='#'+selected.dataset.chapter)link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  }
  const task=phases[selected.id];
  if(task&&!reduced.matches){
    let i=0;
    function nextPhase(){
      if(++i===task.length){location.replace(selected.querySelector('.next').hash);return;}
      for(const field of selected.querySelectorAll('.phase,.phase-copy'))field.textContent=task[i];
      operation=setTimeout(nextPhase,780);
    }
    operation=setTimeout(nextPhase,780);
  }
  if(target===selected){
    selected.focus({preventScroll:true});
    const mobile=matchMedia('(max-width:760px)').matches;
    if(mobile && old && old.dataset.chapter===selected.dataset.chapter){
      selected.querySelector('.phone').scrollIntoView({block:'center'});
    }else if(mobile)selected.scrollIntoView({block:'start'});
    else tour.scrollIntoView({block:'start'});
    if(old && !reduced.matches)selected.querySelector('.ios').animate([{opacity:.55,transform:'translateX(10px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
  }
}
tour.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(!link||!active)return;
  let dest=link.getAttribute('href').slice(1);
  const key=active.id;
  const go=id=>{e.preventDefault();if(location.hash==='#'+id)show();else location.hash=id};
  const name=link.getAttribute('aria-label');
  if(link.classList.contains('tab-link')){
    if(name==='Backups'&&![...records.values()].some(r=>r.saved)){go('no-backups');return;}
    if(name==='Devices'&&!connected){go('demo');return;}
    if(name==='Install'){go(connected?lastPlan:'no-device');return;}
  }
  if(key==='home'&&dest==='settings'&&connected){go('enabled');return;}
  if(key==='devices'&&name==='Bedroom')room='Bedroom';
  if(key==='devices'&&name==='Living room')room='Living room';
  if(key==='devices'&&link.classList.contains('next'))room='Living room';
  if(key==='preferences'&&name==='Disconnect demo account')connected=false;
  if(['catalog','pick-action'].includes(key)&&!link.classList.contains('tab-link')&&['install','mcu','firmware','restore'].includes(dest)){
    if(!state().saved && room==='Living room'){go('needs-backup');return;}
    if(dest==='mcu'&&!state().licensed){go('mcu-license');return;}
  }
  if(dest==='region')regionFrom=key;
  if(key==='region'&&link.closest('.ios')&&['Europe','Mainland China'].includes(link.getAttribute('aria-label'))){
    region=link.getAttribute('aria-label');go(regionFrom);return;
  }
  if(dest==='bedroom')room='Bedroom';
  if(dest==='purifier')room='Living room';
  if(dest.startsWith('pick-'))returnTo=key;
  if(key==='pick-device'&&dest==='install'&&!link.classList.contains('tab-link')){
    const name=link.getAttribute('aria-label');
    if(['Bedroom','Living room'].includes(name))room=name;
    if(returnTo==='backup'||returnTo==='saved'){go('backup');return;}
    if(!state().saved&&room==='Living room'){go('needs-backup');return;}
    if(returnTo==='restore'){go('restore');return;}
    const mcu=returnTo.includes('mcu');
    go(mcu?(state().licensed?'mcu':'mcu-license'):(state().licensed?'firmware':'install'));return;
  }
  if(dest==='install'&&link.closest('.ios')&&state().licensed)go('firmware');
  if(dest==='devices'&&key==='demo')room='Living room';
  if(dest==='home'&&key==='restored'){records.clear();room='Living room';connected=false;lastPlan='backup';}
});
show();
addEventListener('hashchange',show);
