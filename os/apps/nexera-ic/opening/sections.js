import {clamp, ramp, url, membrane, exchange} from './flow.js';

// Retain React's module navigation, text, metrics, eluent slider and guided tour.
// Only the imagery changes. Each enhancement falls back independently.
const titles=['SI-150 and IC-150','Three sample plates','Pump heads and valve block',
  'Column oven','Anion suppressor','Conductivity cell','Dual system interior',
  'Dual system exterior','Inside the IC-150'];
// The first view is the overview. Views 2–7 correspond to the six module buttons.
const details={1:'IC-9',2:'IC-1',3:'IC-9',4:'column',5:'supp',6:'cell',7:'IC-8',8:'IC-7'};
const actions=['','Inside','Closed view','System interior','Cutaway','Cutaway','Cutaway','Closed view','Inside'];
export function galleryView(progress,alternate=false) {
  const index=progress<.1 ? 1 : progress>.93 ? 8 : 2+Math.min(5,Math.floor((progress-.1)*6/.83));
  return {index, name:alternate ? details[index] : 'IC-'+index, label:alternate ? 'Back' : actions[index]};
}
const descriptions={column:'Guard and analytical column, magnified',supp:'Anion suppressor, schematic',cell:'Conductivity cell, schematic'};
function gallery(sticky,signal) {
  const stage=document.createElement('div');
  stage.className='ic-gallery';
  stage.innerHTML=`<div class="plate-tools"><span>Blender illustration</span>
    <button type="button" aria-pressed="false">Inside</button></div>`;
  const tools=stage.firstElementChild, button=tools.querySelector('button');
  const section=sticky.parentElement;
  let index=-1, alt=false, ticket=0, current, progress=0;
  function show() {
    const n=++ticket;
    const {name,label}=galleryView(progress,alt);
    const img=new Image();
    img.className=descriptions[name] ? 'plate-photo plain' : 'plate-photo';
    img.alt=descriptions[name] || titles[Number(name.slice(3))-1];
    img.src=url(name);
    img.decode().then(()=>{
      if(n!==ticket || signal.aborted)return;
      if(current) current.remove();
      current=img;
      stage.insertBefore(img,tools);
      if(!stage.isConnected)sticky.append(stage);
      sticky.classList.add('has-plates');
      button.setAttribute('aria-pressed',String(alt));
      button.textContent=label;
      tools.firstElementChild.textContent=descriptions[name]?'Schematic':'Illustrative view';
    }).catch(()=>{
      if(n===ticket) {
        sticky.classList.remove('has-plates');
        stage.remove();
      }
    });
  }
  button.onclick=()=>{ alt=!alt; show() };
  const sync=()=>{
    const box=section.getBoundingClientRect();
    if(box.top>innerHeight*1.8 || box.bottom<-innerHeight)return;
    progress=clamp(-box.top/Math.max(1,box.height-innerHeight));
    const active=galleryView(progress).index;
    if(index!==active) {
      index=active;
      alt=false;
      show();
    }
  };
  signal.addEventListener('abort',()=>{sticky.classList.remove('has-plates');stage.remove()});
  return sync;
}

async function suppression(holder,signal) {
  const stage=document.createElement('div');
  stage.className='workflow-cut';
  stage.innerHTML=`${membrane()}<div class="key"><span></span><span></span></div>`;
  const [inside,outside]=stage.querySelectorAll('.key span');
  const section=holder.closest('#science');
  await stage.querySelector('img').decode();
  if(signal.aborted)return;
  holder.append(stage);
  holder.classList.add('studio-supp');
  signal.addEventListener('abort',()=>{stage.remove();holder.classList.remove('studio-supp')});
  return ()=>{
    const box=section.getBoundingClientRect();
    if(box.top>innerHeight || box.bottom<0)return;
    const p=clamp(-box.top/Math.max(1,box.height-innerHeight));
    const cation=p>=.75;
    exchange(stage,p*10,cation);
    stage.querySelector('.exchange').style.opacity=.25+.75*ramp(.16,.28,p);
    inside.textContent=cation?'OH⁻ enters':'H⁺ enters';
    outside.textContent=cation?'MSA⁻ leaves':'Na⁺ leaves';
  };
}

export async function enhanceSections(signal) {
  const updates=[];
  const sticky=document.querySelector('#technology .instrument__sticky');
  if(sticky) updates.push(gallery(sticky,signal));
  const holder=document.querySelector('#science .workflow__viz');
  const selectivity=document.querySelector('.separation__column');
  if(selectivity){
    selectivity.classList.add('studio-bed');
    signal.addEventListener('abort',()=>selectivity.classList.remove('studio-bed'));
  }
  let raf=0;
  const sync=()=>{raf=0;updates.forEach(fn=>fn())};
  const request=()=>{if(!raf)raf=requestAnimationFrame(sync)};
  window.addEventListener('scroll',request,{passive:true,signal});
  window.addEventListener('resize',request,{signal});
  sync();
  if(holder){
    const animation=await suppression(holder,signal);
    if(animation) {updates.push(animation);animation()}
  }
}

