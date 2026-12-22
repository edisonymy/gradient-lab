/* The page around light.css and light.js. */
const $=id=>document.getElementById(id),root=document.documentElement,icon=(n,s=22)=>Icons.icon(n,s)
const slow=matchMedia('(prefers-reduced-motion:reduce)').matches
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)))
const say=t=>{$('said').textContent=t;$('said').classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>$('said').classList.remove('on'),1500)}
const copy=async t=>{try{await navigator.clipboard.writeText(t);say('Copied')}catch{say('Copy is blocked here')}}

/* Pieces. Tap one and another grows in its place. */
const pieces=[['Cloud','cloud',19],['Ring','ring',3],['Flower','flower',2],['Leaves','leaves',2],['Ribbon','ribbon',2],['Sky','sky',4]]
const piece=([n,k,seed])=>`<canvas data-piece="${k}" data-seed="${seed}"></canvas><figcaption>${n}<span></span>${/sky|cloud/.test(k)?'':`<button class="icon" data-do="finish" title="See-through" aria-label="See-through" aria-pressed="false">${icon('layers',20)}</button>`}<button class="icon" data-do="other" title="Another" aria-label="Another ${n.toLowerCase()}">${icon('shuffle',20)}</button><button class="icon" data-do="code" title="Copy" aria-label="Copy ${n.toLowerCase()}">${icon('copy',20)}</button><button class="icon" data-do="save" title="Save as a picture" aria-label="Save ${n.toLowerCase()} as a picture">${icon('download',20)}</button></figcaption>`
$('lead').insertAdjacentHTML('beforeend',piece(pieces[0]))
$('pieces').innerHTML=pieces.slice(1).map(p=>`<figure class="${p[0].toLowerCase()}">${piece(p)}</figure>`).join('')
$('lead').onclick=$('pieces').onclick=e=>{
  const f=e.target.closest('figure'),c=f?.querySelector('canvas'),b=e.target.closest('[data-do]'),what=b?.dataset.do||(e.target===c&&'other');if(!what)return
  if(what==='other')c.dataset.seed=1+Math.floor(Math.random()*999)
  if(what==='finish')b.setAttribute('aria-pressed',c.toggleAttribute('data-thin'))
  if(what==='code')copy(`<canvas data-piece="${c.dataset.piece}" data-seed="${c.dataset.seed}"${'thin' in c.dataset?' data-thin':''}${c.dataset.picture?' data-picture="picture.webp"':''} style="${paint.map((x,i)=>`--piece-${i+1}:${x}`).join(';')}"></canvas>`)
  if(what==='save')Pieces.picture(c,2400).toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=c.dataset.piece+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)})
}

/* Screens. Opened by itself, each has colours of its own. */
const screens=[['Power','power',390,844],['Listen','listen',390,844],['Docks','docks',1240,800,1],['Plan','plan',1180,744,1],['Storage','storage',390,844]],
  uses=[['Weather','weather',390,844],['Voice','voice',390,844],['Reading','reading',1180,744,1],['List','today',390,844],['Rest','rest',390,844],['Habits','habits',1180,744,1]]
const strip=all=>all.map(([n,f,w,h,wide])=>`<figure class="frame" data-w="${w}" data-h="${h}"><div class="win"><iframe loading="lazy" src="screens/${f}.html" title="${n}"></iframe></div>${wide?`<button class="grip" aria-label="Width of ${n}"></button>`:''}<figcaption>${n}<a class="icon" href="screens/${f}.html" target="_blank" title="Open" aria-label="Open ${n}">${icon('expand',19)}</a></figcaption></figure>`).join('')
$('screens').innerHTML=strip(screens);$('uses').innerHTML=strip(uses)
const frames=[...document.querySelectorAll('.frame')]
function fit(){
  const small=innerWidth<760,tall=Math.max(430,Math.min(650,innerHeight-(small?226:250)))
  root.style.setProperty('--tall',tall+'px')
  /* On a phone the pictures sit under the first piece and stay in reach. */
  small?$('lead').after($('dock')):document.body.append($('dock'))
  for(const f of frames){
    const w=small?390:+(f.dataset.now||f.dataset.w),h=small?844:+f.dataset.h
    f.style.cssText=`--w:${w};--h:${h};--s:${tall/h}`
  }
}
fit();addEventListener('resize',fit)
for(const g of document.querySelectorAll('.grip')){
  const f=g.parentElement,to=w=>{f.dataset.now=Math.round(Math.max(390,Math.min(+f.dataset.w,w)));f.style.setProperty('--w',f.dataset.now)}
  g.onpointerdown=e=>{
    const x=e.clientX,w=+(f.dataset.now||f.dataset.w),s=+f.style.getPropertyValue('--s')
    g.setPointerCapture(e.pointerId);g.classList.add('held');root.classList.add('moving')
    g.onpointermove=m=>to(w+(m.clientX-x)/s)
    g.onpointerup=g.onpointercancel=()=>{g.onpointermove=null;g.classList.remove('held');root.classList.remove('moving')}
  }
  g.onkeydown=e=>{const d={ArrowLeft:-60,ArrowRight:60}[e.key];if(d){e.preventDefault();to(+(f.dataset.now||f.dataset.w)+d)}}
}

/* Light. */
const asked=new URLSearchParams(location.search),state={theme:asked.get('theme')||'light',light:null}
const tell=f=>f.querySelector('iframe').contentWindow.postMessage(f.closest('#uses')?{theme:state.theme}:state,'*')
const all=()=>frames.forEach(tell)
frames.forEach(f=>f.querySelector('iframe').addEventListener('load',()=>tell(f)))
function theme(t){state.theme=t;root.dataset.theme=t;const dark=t==='dark';$('theme').innerHTML=icon(dark?'sun':'moon');$('theme').title=$('theme').ariaLabel=dark?'Light':'Dark';for(const l of document.querySelectorAll('a[href^="pictures.html"]'))l.href='pictures.html'+(dark?'?theme=dark':'');all()}
$('theme').onclick=()=>theme(state.theme==='dark'?'light':'dark')
const px=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),probes=[1,2,3].map(()=>document.body.appendChild(document.createElement('i')))
const hex=cs=>{cs.forEach((c,i)=>probes[i].style.color=c);return cs.map((_,i)=>{px.fillStyle=getComputedStyle(probes[i]).color;px.fillRect(0,0,1,1);return '#'+[...px.getImageData(0,0,1,1).data].slice(0,3).map(v=>v.toString(16).padStart(2,0)).join('')})}
const code=()=>`<link rel="stylesheet" href="light.css">
<script src="light.js"></script>

<style>
:root {
  --light-1: ${now[0]};
  --light-2: ${now[1]};
  --light-3: ${now[2]};
}
</style>

<div role="tablist" data-light> … </div>

<script src="pieces.js" defer></script>

<style>
[data-piece] {
  --piece-1: ${paint[0]};
  --piece-2: ${paint[1]};
  --piece-3: ${paint[2]};
}
</style>

<canvas data-piece="ring"></canvas>`
let now=['#6f86c9','#c77f9d','#ef9149'],paint=['#335c9e','#b182b4','#faca98']
/* Light is made clear. Paint takes the picture's own three, deepest first, and close enough together to stay soft. */
const mixed=points=>{
  const p=points.map(q=>[q.l,q.a,q.b]).sort((x,y)=>x[0]-y[0]),within=(a,x,b)=>Math.max(a,Math.min(b,x)),set=(c,l,m,least,most)=>{const s=Math.hypot(c[1],c[2])||1,k=within(least,s,most)/s;c[0]=within(l,c[0],m);c[1]*=k;c[2]*=k}
  set(p[0],.48,.58,.04,.125);set(p[2],.87,.92,.03,.085);set(p[1],p[0][0]+.19,p[2][0]-.09,Math.min(.09,Math.hypot(p[1][1],p[1][2])*2.5),.115)
  return p.map(c=>`oklab(${c.join(' ')})`)
}
function relight(colors,paints=mixed(points)){
  now=hex(colors);now.forEach((x,i)=>root.style.setProperty('--light-'+(i+1),x))
  paint=hex(paints);paint.forEach((x,i)=>root.style.setProperty('--paint-'+(i+1),x))
  $('setup').textContent=code();state.light=now;all()
}

/* From a picture. The dots sit where the colours came from, and can be moved. */
const source=$('source'),pic=source.querySelector('.pic')
pic.insertAdjacentHTML('beforeend',[1,2,3].map(i=>`<button class="dot" aria-label="Colour ${i}"></button>`).join(''))
const dots=[...source.querySelectorAll('.dot')]
const edge=()=>[24/pic.clientWidth,24/pic.clientHeight]
const spot=(d,x,y)=>{const [m,n]=edge();d.at=[x,y]=[Math.max(m,Math.min(1-m,x)),Math.max(n,Math.min(1-n,y))];d.style.left=x*100+'%';d.style.top=y*100+'%'}
let points,whole
/* Each dot sits in the middle of a patch of its own colour, away from the others. */
function settle(found,w,h){
  const {grid,n}=found,unlike=(p,q)=>Math.hypot(p.a-q.a,p.b-q.b)+Math.abs(p.l-q.l)*.35,done=[]
  for(const p of found){
    let best=p,top=-1
    grid.forEach((q,i)=>{
      if(unlike(p,q)>.03)return
      const room=Math.min(.5,...done.map(d=>Math.hypot((d.x-q.x)*w,(d.y-q.y)*h)/Math.min(w,h))),patch=[-1,1,-n,n,-n-1,-n+1,n-1,n+1].filter(k=>grid[i+k]&&unlike(p,grid[i+k])<.045).length/8
      if(room*2+patch>top){top=room*2+patch;best=q}
    })
    done.push(best)
  }
  return done.map((q,i)=>({...q,color:found[i].color}))
}
async function take(src,b){
  const img=new Image;img.alt='';img.draggable=false;img.src=src;try{await img.decode()}catch{return say('That is not a picture')}
  const old=pic.querySelectorAll('img');dots[0].before(img);setTimeout(()=>old.forEach(o=>o.remove()),800)
  const shown=seen(img),[m,n]=edge(),part=document.createElement('canvas'),w=shown.width,h=shown.height
  /* Look where the picture is clear, then remember all of it for dragging. */
  part.width=w*(1-2*m);part.height=h*(.7-n);part.getContext('2d',{willReadFrequently:true}).drawImage(shown,-w*m,-h*n)
  const found=Light.from(part);points=settle(found,w,h).map(p=>({...p,x:m+p.x*(1-2*m),y:n+p.y*(.7-n)}))
  whole=Light.from(shown);points.forEach((p,i)=>spot(dots[i],p.x,p.y))
  source.classList.remove('off');relight(points.map(p=>p.color));press(b);document.querySelector('.card img').src=src
  /* the sky is painted from a picture of your own */
  const sky=document.querySelector('.sky canvas').dataset;if(b)delete sky.picture;else sky.picture=src
}
/* Only the part of it that shows. */
function seen(img){
  const c=document.createElement('canvas'),w=c.width=pic.clientWidth,h=c.height=pic.clientHeight,k=Math.max(w/img.naturalWidth,h/img.naturalHeight),x=img.naturalWidth*k,y=img.naturalHeight*k
  c.getContext('2d',{willReadFrequently:true}).drawImage(img,(w-x)/2,(h-y)/2,x,y);return c
}
const press=b=>{for(const x of $('lights').querySelectorAll('button'))x.setAttribute('aria-pressed',x===b);if(b)$('lights').scrollTo({left:b.offsetLeft-($('lights').clientWidth-58)/2,behavior:slow?'auto':'smooth'})}
const move=(d,x,y)=>{
  spot(d,x,y);const colors=points.map(p=>p.color),i=dots.indexOf(d)
  const {grid,n}=whole,p=grid[Math.floor(d.at[1]*n)*n+Math.floor(d.at[0]*n)];points[i]={...p,color:colors[i]=p.as(i)};relight(colors)
}
for(const d of dots){
  d.onpointerdown=e=>{
    d.setPointerCapture(e.pointerId);d.classList.add('held');const r=pic.getBoundingClientRect()
    d.onpointermove=m=>move(d,(m.clientX-r.left)/r.width,(m.clientY-r.top)/r.height)
    d.onpointerup=d.onpointercancel=()=>{d.onpointermove=null;d.classList.remove('held')}
  }
  d.onkeydown=e=>{const s={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key];if(s){e.preventDefault();move(d,d.at[0]+s[0],d.at[1]+s[1])}}
}
const picks=[['sky-4','Last light'],['october','October'],['sky-6','Blue hour'],['summer','Bay'],['sky-2','Evening'],['sky-5','Clearing'],['pearl','Afterglow'],['sky-7','Sea mist'],['sky-0','Daybreak']],art=a=>`assets/art/${a}.webp`
$('lights').innerHTML=picks.map(([a,n])=>`<button data-a="${a}" aria-pressed="false" title="${n}" aria-label="${n}"><img src="${art(a)}" alt=""></button>`).join('')
$('lights').onclick=e=>{const b=e.target.closest('button');if(b)take(art(b.dataset.a),b)}
$('dice').onclick=()=>{const b=[...$('lights').querySelectorAll('button')].filter(b=>b.ariaPressed!=='true'),n=b[Math.floor(Math.random()*b.length)];take(art(n.dataset.a),n)}
/* Your own picture stays on this computer. */
const own=f=>f&&take(URL.createObjectURL(f))
$('file').onchange=e=>own(e.target.files[0])
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();own(e.dataTransfer.files[0])})
const own3=document.body.appendChild(document.createElement('i'));own3.dataset.piece='';own3.hidden=true
$('own').oninput=e=>{
  source.classList.add('off');press()
  /* The same three that light.css and pieces.js make from --accent. */
  relight([['.63','.1','h + clamp(-30,mod(455 - h,360) - 180,30)'],['.69','.115','h'],['.79','.125','h + clamp(-46,mod(275 - h,360) - 180,46)']].map(([l,c,h])=>`oklch(from ${e.target.value} ${l} min(${c},c*1.3) calc(${h}))`),(own3.style.setProperty('--accent',e.target.value),[1,2,3].map(i=>getComputedStyle(own3).getPropertyValue('--piece-'+i))))
}
/* The dock folds to its buttons once you are past the screens. */
const dock=$('dock');let past=false
new IntersectionObserver(([e])=>{past=!e.isIntersecting&&innerWidth>760;dock.classList.toggle('small',past)},{threshold:.3}).observe($('pieces'))
dock.onpointerenter=dock.onfocusin=()=>dock.classList.remove('small')
addEventListener('scroll',()=>{if(past&&!dock.contains(document.activeElement))dock.classList.add('small')},{passive:true})

/* Parts. What you see is what gets copied. */
const been=[[0,.16],[1,.3],[2,.52],[3,.44],[4,.5]],ahead=[[4,.5,0],[5,.57,.03],[6,.68,.055],[7,.62,.085],[8,.48,.1],[9,.4,.11],[10,.36,.12]],view={x0:0,x1:10,max:1}
/* How full a pool is, a list for each day and a number for each hour from 06 to 22. */
const pool=[...'MTWTFSS'].map((_,d)=>[...Array(17)].map((_,i)=>{const h=i+6,hill=(at,wide,high)=>high*Math.exp(-(((h-at)/wide)**2));return +(d>4?hill(11.5-(d-5)*.7,2.3,1-(d-5)*.12)+hill(15.5,2,.5-(d-5)*.12):hill(8,.9,[.5,.62,.46,.66,.4][d])+hill(12.6,1.2,.3-d*.03)+hill(18.4,1.5,[.7,.96,.78,1,.42][d])).toFixed(2)}))
const kinds={
 Selection:[`<div class="seg" role="tablist" data-light>
  <button role="tab" aria-selected="false">Day</button>
  <button role="tab" aria-selected="true">Week</button>
  <button role="tab" aria-selected="false">Year</button>
</div>`,`<div class="seg" data-light>
  ${['M','T','W','T','F','S','S'].map((d,i)=>`<button aria-pressed="${[1,2,3,6].includes(i)}">${d}</button>`).join('\n  ')}
</div>`,`<div class="many" data-light>
  ${[['Kitchen','lamp','On'],['Hall','lamp','Off'],['Porch','lamp','19:00'],['Study','lamp','On'],['Bedroom','bed','Off'],['Bathroom','lamp','Off'],['Landing','lamp','Off'],['Garden','leaf','Dusk'],['Garage','lamp','Off']].map(([n,i,s],k)=>`<button aria-pressed="${k===0||k===3}">${icon(i,20)}<span>${n}</span><span>${s}</span></button>`).join('\n  ')}
</div>`,`<nav class="bar" data-light>
  <button aria-label="Home" aria-current="page">${icon('home')}</button>
  <button aria-label="Search">${icon('search')}</button>
  <button aria-label="Saved">${icon('heart')}</button>
  <button aria-label="Account">${icon('person')}</button>
</nav>`],
 Amount:[`<input type="range" value="64" aria-label="Brightness" data-light>`,
`<div class="load"><p class="row"><b>Upload</b><span>72%</span></p><div role="progressbar" aria-label="Upload" aria-valuenow="72" data-light></div></div>`,
[`<div class="row"><b>Pool</b><span id="full"></span></div><div class="week"><ul>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<li>${d}</li>`).join('')}</ul><div><div id="pool" style="height:100%"></div></div><p><span>06</span><span>10</span><span>14</span><span>18</span><span>22</span></p></div>`,()=>`<div id="pool" style="height:196px"></div>
<script>
// a list for each row, numbers from 0 to 1
Light.bands(document.getElementById('pool'), ${JSON.stringify(pool)})
<\/script>`],
`<div class="sets">
  <p><label for="s1">Quiet at night</label><input id="s1" type="checkbox" role="switch" checked data-light></p>
  <p><label for="s2">Weekends too</label><input id="s2" type="checkbox" role="switch" data-light></p>
</div>`],
 Forecast:[[`<div class="likely"><div id="next"></div></div>
<p class="ends"><span>Mon</span><span>Today</span><span>Sun</span></p>`,()=>`<div id="next" style="height:150px"></div>
<script>
Light.runs(document.getElementById('next'), {
  points: ${JSON.stringify(ahead)}, // when, value, spread
  x0: 0, x1: 10, max: 1
})
<\/script>`],
`<div class="load"><p class="row"><b>Battery</b><span>41%, 80% by 07:00</span></p><div role="progressbar" aria-label="Battery" aria-valuenow="41" data-next="80" data-light></div></div>`,
`<p class="words" aria-busy="true" data-light><span>The tide turns at ten past four. Leave by three and you will have the causeway to yourself on the way out.</span></p>`,
`<div class="time"><div role="progressbar" aria-label="Pasta" aria-valuenow="7" aria-valuemax="11" data-ring data-light>7:00</div><p><b>Pasta</b><br><span>of 11 min</span></p></div>`],
 Picture:[`<article class="card">
  <figure data-light><img src="assets/art/sky-2.webp" alt=""></figure>
  <div><div><h3>Evening swim</h3><p>Sat, 19:40</p></div><button class="main round" aria-label="Join" data-light>${icon('plus')}</button></div>
</article>`],
 Touch:[`<div class="press">
  <button class="main" data-light>${icon('send',20)}Send</button>
  <button class="main pale round" aria-label="Add" data-light>${icon('plus')}</button>
  <button class="main round" aria-label="Record" data-light>${icon('mic')}</button>
</div>`]
}
const parts=Object.values(kinds).flat().map(p=>[p].flat())
let count=0
$('parts').innerHTML=Object.entries(kinds).map(([n,all])=>`<section class="kind"><h2>${n}</h2>${all.map(p=>`<div class="part"><button class="icon" data-n="${count++}" title="Copy" aria-label="Copy">${icon('copy',20)}</button>${[p].flat()[0]}</div>`).join('')}</section>`).join('')
$('parts').addEventListener('click',e=>{
  const c=e.target.closest('[data-n]');if(c){const [h,code]=parts[c.dataset.n];return copy(code?.()||h)}
  const b=e.target.closest('[data-light]>button');if(!b)return
  const g=b.parentElement
  if(b.hasAttribute('aria-pressed'))return b.setAttribute('aria-pressed',b.ariaPressed!=='true')
  for(const x of g.children)if(x.matches('button'))g.matches('nav')?x===b?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'):x.setAttribute('aria-selected',x===b)
})
const next=$('next');next.insertAdjacentHTML('afterend',`<svg viewBox="0 0 300 150" preserveAspectRatio="none"><defs><linearGradient id="up" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="150" y2="0"><stop style="stop-color:var(--lit-1)"/><stop offset=".54" style="stop-color:var(--lit-2)"/><stop offset="1" style="stop-color:var(--lit-3)"/></linearGradient></defs><path d="${Light.line(been,{...view,w:300,h:150})}" fill="none" stroke="url(#up)" stroke-width="2.25" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`)
Light.runs(next,{...view,points:ahead})
Light.bands($('pool'),pool)
/* Read it with a finger. */
const field=$('pool').parentElement,mark=field.appendChild(document.createElement('u'))
field.style.position='relative'
const read=(d,h)=>{mark.style.cssText=`--x:${h/16*100}%;--y:${(d+.5)/7*100}%`;$('full').textContent=`${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][d]} ${String(h+6).padStart(2,0)}:00, ${Math.round(Math.min(1,pool[d][h])*100)}% full`}
field.onpointermove=field.onpointerdown=e=>{const r=field.getBoundingClientRect(),k=v=>Math.max(0,Math.min(.999,v));read(Math.floor(k((e.clientY-r.top)/r.height)*7),Math.round(k((e.clientX-r.left)/r.width)*16))}
field.onpointerleave=()=>read(3,12);read(3,12)

$('copySetup').onclick=()=>copy(code())

theme(state.theme)
/* Start with a picture brought over from the other page, the one in the address, or the first. */
const name=asked.get('pic'),yours=name==='yours'&&sessionStorage.picture,first=picks.some(([a])=>a===name)?name:picks[0][0]
yours?take(yours):take(art(first),$('lights').querySelector(`[data-a="${first}"]`))

/* Each part shows what it does once, when it is first seen. */
if(!slow){
  const watch=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return
    watch.unobserve(e.target)
    const p=e.target,one=s=>p.querySelector(s),later=(f,t)=>setTimeout(f,t)
    for(const bar of p.querySelectorAll('[role=progressbar]')){const v=bar.ariaValueNow;bar.ariaValueNow=0;later(()=>bar.ariaValueNow=v,250)}
    p.querySelectorAll('button[data-light]').forEach((b,i)=>{later(()=>b.style.setProperty('--lit-up',1),300+i*160);later(()=>b.style.removeProperty('--lit-up'),1000+i*160)})
    const range=one('[type=range]');if(range){const to=+range.value,t0=performance.now();const go=t=>{const k=Math.min(1,(t-t0)/900);range.value=to*(1-(1-k)**3);range.dispatchEvent(new Event('input'));if(k<1)requestAnimationFrame(go)};requestAnimationFrame(go)}
  }),{threshold:.6})
  document.querySelectorAll('.part').forEach(p=>watch.observe(p))
  /* Loading loads for as long as you look at it. */
  const words=document.querySelector('.words');let turn
  new IntersectionObserver(([e])=>{clearInterval(turn);words.ariaBusy='true';if(e.isIntersecting)turn=setInterval(()=>words.ariaBusy=words.ariaBusy!=='true',3200)}).observe(words)
}
