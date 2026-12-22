/* light.js
   Reads what a part already says about itself and tells light.css.
   It lights everything marked data-light, now or later. */
window.Light=(()=>{
  const on=['selected','checked','pressed'].map(s=>`[aria-${s}=true]`)+',[aria-current]:not([aria-current=false])'
  const typed=':is(input,textarea,select):not([type=range],[type=checkbox],[type=radio]):focus'
  const css=(el,vars)=>{for(const k in vars)el.style.setProperty('--lit-'+k,vars[k])}
  const box=e=>e.getBoundingClientRect()

  /* Every drawing here is read back, so none of it goes through the graphics card. */
  const sheet=(w,h)=>{const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.canvas.width=w;c.canvas.height=h;return c}

  /* What it stands on. With nothing solid behind it, the colour of its words tells. */
  const dot=sheet(1,1)
  const rgb=c=>{dot.clearRect(0,0,1,1);dot.fillStyle=c;dot.fillRect(0,0,1,1);return [...dot.getImageData(0,0,1,1).data]},seen={}
  const look=c=>{const [r,g,b,a]=seen[c]??=rgb(c);return {solid:a>200,dark:.3*r+.59*g+.11*b<128}}
  const under=e=>{
    for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor,{solid,dark}=look(c);if(solid)return [c,dark?'dark':'light']}
    return ['transparent',look(getComputedStyle(e).color).dark?'light':'dark']
  }
  /* Look at all of them first, then write, so the page is worked out once. */
  const ground=(...els)=>els.map(under).forEach((u,i)=>{const e=els[i];if(e.dataset.ground!==u[1]||e.style.getPropertyValue('--lit-ground')!==u[0]){e.dataset.ground=u[1];css(e,{ground:u[0]})}})

  /* Where. The light is as big as the words or the icon, with room to breathe. */
  const place=(e,g)=>{const a=box(e),b=box(g);return {x:a.left-b.left-g.clientLeft+g.scrollLeft,y:a.top-b.top-g.clientTop+g.scrollTop,w:a.width,h:a.height}}
  function snug(e,g){
    const p=place(e,g),r=document.createRange(),i=box(e);r.selectNodeContents(e)
    const c=box(r),w=Math.min(p.w,c.width+32),h=Math.min(p.h,c.height+26)
    return {x:p.x+Math.max(0,Math.min(p.w-w,c.left-i.left+c.width/2-w/2)),y:p.y+Math.max(0,Math.min(p.h-h,c.top-i.top+c.height/2-h/2)),w,h}
  }
  /* It is sharp where you start reading and falls towards what the choice opens. */
  function falls(g,e){
    const all=[...e.parentElement.children].filter(n=>!n.matches('.lit-mark')),alike=all.filter(n=>n.tagName===e.tagName),near=(alike[1]?alike:all).find(n=>n!==e)
    const a=box(e),b=near&&box(near),m=box(g),opens=document.getElementById(e.getAttribute('aria-controls')),o=opens&&box(opens)
    if(b?Math.abs(a.top-b.top)>Math.abs(a.left-b.left):a.width>m.width*.9&&a.width>a.height*3)return o&&o.right<=m.left?'left':'right'
    const page=box(g.closest('main,[role=main]')||document.body)
    return (o?o.bottom<=m.top+1:page.bottom-m.bottom<m.height&&(page.top+page.bottom)/2<m.top)?'up':'down'
  }
  function group(g){
    const form=g.matches('form'),lit=[...g.querySelectorAll(form?typed:on)],old=new Set(g.querySelectorAll(':scope>.lit-mark:not(.out)')),runs=[]
    for(const e of lit){
      const p=(form||lit.length>1?place:snug)(e,g),last=runs.at(-1)
      /* Neighbours that are both chosen share one light. */
      if(last?.of.at(-1).nextElementSibling===e){last.w=Math.max(last.w,p.x+p.w-last.x);last.h=Math.max(last.h,p.y+p.h-last.y);last.of.push(e)}
      else runs.push({...p,of:[e]})
    }
    /* One light moves to the next choice. With several, each stays with its own. */
    const moves=old.size===1&&runs.length===1,way=lit[0]&&falls(g,lit[0])
    for(const r of runs){
      const same=l=>l.of.filter(e=>r.of.includes(e)).length
      let l=[...old].filter(l=>moves||same(l)).sort((a,b)=>same(b)-same(a))[0]
      if(!l){l=document.createElement('i');l.className='lit-mark';l.ariaHidden='true';g.append(l)}
      old.delete(l)
      const at=r.x+r.y*4,was=+l.dataset.at
      if(was&&at!==was)l.dataset.way=at>was?'next':'prev'
      Object.assign(l.dataset,{at,fall:way});l.of=r.of
      const own=r.of.map(e=>{const t=e.querySelector('[style*="--lit-tone"]')?.style.getPropertyValue('--lit-tone');e.toggleAttribute('data-own',!!t);return t}).filter(Boolean)
      if(own.length){l.dataset.own='';css(l,{own:[own[0],...own].join()})}else delete l.dataset.own
      css(l,{l:r.x+'px',t:r.y+'px',r:g.clientWidth-r.x-r.w+'px',b:g.clientHeight-r.y-r.h+'px',round:getComputedStyle(r.of[0]).borderTopLeftRadius})
    }
    /* One that joins a neighbour waits until that one has reached it. */
    old.forEach(l=>{if(l.of.some(e=>lit.includes(e)))l.dataset.way='joins';l.classList.add('out');Promise.allSettled(l.getAnimations().map(a=>a.finished)).then(()=>l.remove())})
  }

  /* How much. */
  const clamp=v=>Math.max(0,Math.min(1,v)),at=v=>(v=clamp(v))<.54?`color-mix(in oklch,var(--lit-1) ${100-v/.54*100}%,var(--lit-2))`:`color-mix(in oklch,var(--lit-2) ${100-(v-.54)/.46*100}%,var(--lit-3))`
  function amount(el){
    const range=el.matches('input'),n=k=>+(range?el[k==='now'?'value':k]:el.getAttribute('aria-value'+k))
    const lo=n('min'),hi=n('max')||100,v=(n('now')-lo)/(hi-lo),d=el.dataset
    css(el,{v})
    if(range||d.tone)css(el,{tone:at(range?v:+d.tone),'tone-thin':at((range?v:+d.tone)-.34)})
    if(d.next)css(el,{next:(d.next-lo)/(hi-lo)})
  }

  /* What comes next: an edge lets go only while there is more beyond it. */
  function ends(el){
    const s=getComputedStyle(el),x=/auto|scroll/.test(s.overflowX)&&el.scrollWidth>el.clientWidth,y=/auto|scroll/.test(s.overflowY)
    if(!x&&!y)return
    const read=()=>{const p=x?el.scrollLeft:el.scrollTop,all=x?el.scrollWidth-el.clientWidth:el.scrollHeight-el.clientHeight;css(el,{before:Math.min(1,p/40),after:Math.max(0,Math.min(1,(all-p)/40))})}
    el.dataset.scrolls=x?'x':'y';el.addEventListener('scroll',read,{passive:true});new ResizeObserver(read).observe(el);read()
  }

  /* Three colours out of a picture: the strongest, the one least like it, and the one least like both.
     The two furthest apart are the ends, the deeper one first. */
  function from(img,n=24){
    const c=sheet(n,n);c.drawImage(img,0,0,n,n)
    const d=c.getImageData(0,0,n,n).data,dots=[...Array(n*n)].map((_,i)=>{
      const rgb=[...d.slice(i*4,i*4+3)],[r,g,b]=rgb.map(v=>(v/255)**2.2)
      const [l,m,s]=[.412*r+.536*g+.052*b,.212*r+.681*g+.107*b,.088*r+.282*g+.63*b].map(Math.cbrt)
      return {l:.21*l+.794*m-.004*s,a:1.978*l-2.429*m+.451*s,b:.026*l+.783*m-.809*s,x:(i%n+.5)/n,y:(Math.floor(i/n)+.5)/n,as:k=>clear(rgb,ramp[k]),solid:d[i*4+3]>200}
    }),all=dots.filter(p=>p.solid)
    const far=(p,q)=>Math.hypot(p.a-q.a,p.b-q.b),most=f=>all.reduce((m,p)=>f(p)>f(m)?p:m),none={a:0,b:0}
    const one=most(p=>far(p,none)),two=most(p=>far(p,none)*far(p,one)),three=most(p=>far(p,none)*Math.min(far(p,one),far(p,two)))
    const [[mid,...ends]]=[[one,two,three],[two,one,three],[three,one,two]].sort((p,q)=>far(q[1],q[2])-far(p[1],p[2]));ends.sort((p,q)=>p.l-q.l)
    return Object.assign([ends[0],mid,ends[1]].map((p,i)=>({...p,color:p.as(i)})),{grid:dots,n})
  }
  /* The same steps from deep to bright as light.css makes from an accent. */
  const ramp=[.63,.69,.79],clear=(rgb,l='clamp(.6,l,.8)')=>`oklch(from rgb(${rgb.join(' ')}) ${l} clamp(.07,c*1.2,.15) h)`
  /* A picture lights the card it is in. */
  function picture(fig){
    const img=fig.querySelector('img'),card=fig.parentElement
    const take=async()=>{
      await img.decode().catch(()=>{});let three
      /* A picture from another site can't be read, and then the page keeps its own light. */
      try{three=from(img)}catch{return}
      const {grid,n}=three
      three.forEach((p,i)=>{card.style.setProperty('--light-'+(i+1),p.color);css(fig,{[i+1]:grid[n*(n-1)+Math.floor([0,.5,.99][i]*n)].as()})})
      card.dataset.ground=fig.dataset.ground
    }
    img.addEventListener('load',take);if(img.complete&&img.naturalWidth)take()
  }

  const sees={attributes:true,subtree:true,childList:true,attributeFilter:['aria-selected','aria-checked','aria-pressed','aria-current']}
  const done=new WeakSet
  function wire(el){
    if(done.has(el))return
    done.add(el)
    if(el.matches('button')){
      const lean=e=>css(el,{x:(e.clientX-box(el).left)/el.offsetWidth*100+'%'})
      el.onpointermove=el.onpointerdown=lean;el.onpointerleave=()=>el.style.removeProperty('--lit-x')
    }else if(el.matches('[type=range]')){amount(el);el.addEventListener('input',()=>amount(el))
    }else if(el.matches('[role=meter],[role=progressbar]')){amount(el);new MutationObserver(()=>amount(el)).observe(el,{attributes:true,attributeFilter:['aria-valuenow','data-next','data-tone']})
    }else if(el.matches('figure'))picture(el)
    else if(el.matches('form')){el.addEventListener('focusin',()=>group(el));el.addEventListener('focusout',()=>setTimeout(()=>group(el)))
    }else if(!el.matches('input,[aria-busy]')){
      group(el);ends(el);new ResizeObserver(()=>group(el)).observe(el)
      new MutationObserver(m=>{if(m.some(x=>x.type==='attributes'||[...x.addedNodes,...x.removedNodes].some(n=>!n.matches?.('.lit-mark'))))group(el)}).observe(el,sees)
    }
  }
  /* A fine grain, so wide soft colour never shows its steps. */
  function grain(){
    const n=96,c=sheet(n,n),im=c.createImageData(n,n)
    for(let i=3;i<im.data.length;i+=4)im.data[i]=255-Math.random()*26
    c.putImageData(im,0,0);return link(c)
  }
  const link=c=>new Promise(r=>c.canvas.toBlob(b=>r(URL.createObjectURL(b))))
  function start(){
    grain().then(u=>css(document.documentElement,{grain:`url(${u}) 0/48px`}))
    document.body.insertAdjacentHTML('beforeend','<svg data-ground width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="light-ink" gradientUnits="userSpaceOnUse" x1="3" y1="5" x2="21" y2="19"><stop/><stop offset=".55"/><stop offset="1"/></linearGradient></svg>')
    const mine='[data-light]',grounds=()=>ground(document.documentElement,...document.querySelectorAll('[data-ground],[data-light]'))
    grounds();document.querySelectorAll(mine).forEach(wire)
    document.fonts.ready.then(()=>document.querySelectorAll('[data-light]:has(>.lit-mark)').forEach(group))
    /* Parts that turn up later are lit before they are first drawn. */
    new MutationObserver(ms=>{
      const fresh=ms.flatMap(m=>m.type==='attributes'?[m.target]:[...m.addedNodes]).flatMap(n=>n.matches?[n,...n.querySelectorAll(mine)]:[]).filter(e=>e.isConnected&&e.matches(mine)&&!done.has(e))
      if(fresh.length){ground(...fresh);fresh.forEach(wire)}
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-light']})
    /* Light or dark can change while the page is open. */
    new MutationObserver(grounds).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']})
    matchMedia('(prefers-color-scheme:dark)').addEventListener('change',grounds)
    document.addEventListener('transitionend',e=>{if(e.propertyName==='background-color'&&e.target.querySelector(mine))grounds()})
  }
  document.body&&document.readyState!=='loading'?start():addEventListener('DOMContentLoaded',start)

  /* How sure. A smooth line through the points, */
  function along(points,x){
    const n=points.length-1,f=points.findIndex(p=>p[0]>=x),i=f<0?n:Math.max(1,f),p=k=>points[Math.min(n,Math.max(0,k))]
    const [a,b,c,d]=[p(i-2),p(i-1),p(i),p(i+1)],h=c[0]-b[0],t=(x-b[0])/h
    return b.slice(1).map((v,k)=>{
      k++;const m=(c[k]-a[k])/((c[0]-a[0])||1)*h,q=(d[k]-b[k])/((d[0]-b[0])||1)*h
      return (2*t**3-3*t*t+1)*b[k]+(t**3-2*t*t+t)*m+(3*t*t-2*t**3)*c[k]+(t**3-t*t)*q
    })
  }
  const line=(points,{x0,x1,max,w,h})=>{const a=points[0][0],b=points.at(-1)[0];return [...Array(161)].map((_,i)=>{const x=a+(b-a)*i/160;return `${i?'L':'M'}${((x-x0)/(x1-x0)*w).toFixed(1)} ${(h-along(points,x)[0]/max*h).toFixed(1)}`}).join('')}
  /* What may come next, as fine lines from the least to the most, with the middle one bold.
     They lie close where most runs go and open out where few do.
     Give it the runs, or points as [when, value, spread]. */
  function runs(el,{runs,points,x0,x1,max}){
    const d=Math.min(2,devicePixelRatio||1),W=el.clientWidth,H=el.clientHeight,c=sheet(W*d,H*d),end=c.createLinearGradient(W*.86,0,W,0)
    const known=points??runs[0],from=known[0][0],to=known.at(-1)[0],steps=60
    const column=[...Array(steps+1)].map((_,i)=>{
      const x=from+(to-from)*i/steps,all=runs?.map(r=>along(r,x)[0]).sort((a,b)=>a-b),[v,s]=points?along(points,x):[]
      return [(x-x0)/(x1-x0)*W,p=>H-Math.max(0,all?all[Math.floor(p*all.length)]:v+s*(p**.135-(1-p)**.135)/.1975)/max*H]
    })
    /* As many lines as there is room for where it opens widest. */
    const wide=Math.max(...column.map(([,y])=>y(.02)-y(.98))),n=Math.max(4,Math.min(20,Math.round(wide/9)))*2+1
    c.scale(d,d);c.lineJoin='round'
    for(let k=0;k<n;k++){
      const p=(k+.5)/n,mid=k*2===n-1;let px,py
      c.lineWidth=mid?2.2:1;c.globalAlpha=mid?1:.62;c.beginPath()
      for(const [x,y] of column){const h=y(p);px==null?c.moveTo(x,h):c.quadraticCurveTo(px,py,(px+x)/2,(py+h)/2);px=x;py=h}
      c.lineTo(px,py);c.stroke()
    }
    /* It carries on past the edge, so it lets go there. */
    c.globalAlpha=1;c.globalCompositeOperation='destination-in';end.addColorStop(0,'#000');end.addColorStop(1,'transparent');c.fillStyle=end;c.fillRect(0,0,W,H)
    return shape(el,c)
  }
  /* Any amount over two directions, as light. f(x) gives a column, and that column gives 0 to 1 for each height. */
  function field(el,f,size=1400){
    const W=Math.min(size,el.clientWidth||size),H=Math.round(W*el.clientHeight/(el.clientWidth||W))||180
    const c=sheet(W,H),im=c.createImageData(W,H)
    for(let px=0;px<W;px++){const up=f(px/W);for(let py=0;py<H;py++)im.data[(py*W+px)*4+3]=255*up(1-py/H)-Math.random()}
    c.putImageData(im,0,0);return shape(el,c)
  }
  /* Ready before it is shown, so it never blinks while a value is dragged. */
  function shape(el,c){
    el.dataset.shape=''
    const pic=new Image,i=el.querySelector(':scope>i')||el.appendChild(document.createElement('i')),turn=i.turn=(i.turn||0)+1
    return link(c).then(u=>{pic.src=u;return pic.decode()}).then(()=>{
      if(turn<i.shown)return URL.revokeObjectURL(pic.src)
      const old=i.pic;i.shown=turn;i.pic=pic;css(i,{shape:`url(${pic.src})`});if(old)setTimeout(()=>URL.revokeObjectURL(old.src),1000)
    })
  }
  /* Numbers from 0 to 1, a list for each row. Along a row one runs into the next, and low ones let the page through. */
  function bands(el,rows){
    const shade=v=>`color-mix(in oklab,${at(v)} ${Math.round(clamp(v*1.35)*100)}%,transparent)`
    el.dataset.bands=''
    el.replaceChildren(...rows.map(row=>{
      const e=document.createElement('i'),points=row.map((v,x)=>[x,v]),n=(row.length-1)*3
      e.style.background=`linear-gradient(90deg in oklab,${[...Array(n+1)].map((_,x)=>shade(clamp(along(points,x/3)[0]))).join()})`
      return e
    }))
  }
  return {amount,at,along,line,runs,field,bands,from}
})()
