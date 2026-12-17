/* Gradient lab. All sources are local. */
(() => {
'use strict'
const L=window.Lab,P=window.Pigment,art=L.presets
const $=id=>document.getElementById(id), find=(sel,scope=document)=>scope.querySelector(sel)
const all=(sel,scope=document)=>Array.from(scope.querySelectorAll(sel))
const icon=Icons.icon, cap=L.title, url=k=>'assets/art/'+k+'.webp'
const txt=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const node=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e}
const option=(v,s)=>'<option value="'+txt(v)+'">'+txt(s)+'</option>'
const action=(n,label,size=18)=>'<button type="button" class="icon" title="'+txt(label)+'" aria-label="'+txt(label)+'" data-action="'+n+'">'+icon(n,size)+'</button>'
const mood=s=>s.vibe.replaceAll('+',' + ')
const name=s=>L.info(s).name
const dots=spec=>'<span class="dots" aria-hidden="true">'+L.info(spec).swatches.map(x=>'<span style="--dot:'+x+'"></span>').join('')+'</span>'
const images=new Set(['lead','wide',...L.wall,'rose','cash','voyage','roseCloud','trail','curl','trailEvening','curlEvening','dusk','sprigRed','seaFloor','sunset','evening','summer','shell','mint','passage','airNight','nightCloud','dayCloud','poster','morningGlass','room','roomNight','frosted','keyRim','journal','print','journalFill','noon'])
const file=k=>k==='lead'?'cover':images.has(k)?k:''
const status=$('notice')
let noticeTimer
function say(message){
  clearTimeout(noticeTimer);status.textContent=message;status.classList.add('on')
  noticeTimer=setTimeout(()=>status.classList.remove('on'),2000)
}
function labelIcons(scope=document){
  all('[data-icon]',scope).forEach(i=>i.innerHTML=icon(i.dataset.icon,19))
}
function group(host,options,initial,select){
  const buttons=Object.entries(options).map(([k,str])=>{
    const b=node('button','',str)
    b.value=k;b.type='button'
    b.onclick=()=>{activate(k);select(k)}
    return b
  })
  function activate(k){for(const b of buttons)b.setAttribute('aria-pressed',String(b.value===k))}
  host.replaceChildren(...buttons);activate(initial)
  return activate
}
const mapVibe=Object.fromEntries(L.vibes.map(k=>[k,cap(k)]))
const formOptions=Object.entries(L.forms).map(([k,v],i)=>(i===0?'<optgroup label="Gradients and glass">':i===12?'</optgroup><optgroup label="Paint">':'')+option(k,v)).join('')+'</optgroup>'
const typeTitle=spec=>L.forms[spec.form]+(spec.finish?' through glass':'')+(spec.shape?' · '+L.cuts[spec.shape.type]:'')
const hiddenMode=()=>document.hidden
let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
const labelPause=b=>{
  b.innerHTML=icon(motion?'pause':'play',19)
  b.title=motion?'Pause motion':'Resume motion'
  b.setAttribute('aria-label',b.title)
  b.setAttribute('aria-pressed',String(!motion))
}
function setMotion(value){
  motion=value
  document.documentElement.classList.toggle('still',!motion)
  all('[data-pause]').forEach(labelPause)
  if(value)animate()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-pause]'))setMotion(!motion)})
const visible=new Set(), sources=new WeakMap()
let pending=[],scheduled=false,focus=null,frame=0,epoch=0,elapsed=0,turn=0,last=0,editing=null
const watch=new IntersectionObserver(entries=>{
  for(const {target:e,isIntersecting} of entries){
    const item=sources.get(e)
    if(!item)continue
    if(isIntersecting){
      visible.add(item)
      if(!item.ready)enqueue(item)
    }else{
      visible.delete(item)
      if(item.movie&&!item.editor){item.movie=null}
    }
  }
  animate()
},{rootMargin:'110px 0px'})
function removeArt(region){
  for(const e of all('.pic',region)){
    const v=sources.get(e)
    if(v){watch.unobserve(e);sources.delete(e);visible.delete(v);v.movie=null;if(focus===v)focus=null}
  }
}
function enqueue(item){
  if(!item.queued&&!item.ready){pending.push(item);item.queued=true}
  if(scheduled)return
  scheduled=true
  requestAnimationFrame(drain)
}
function drain(){
  scheduled=false
  while(pending.length){
    const v=pending.shift()
    v.queued=false
    if(v.ready||!visible.has(v)||!v.el.isConnected)continue
    const art=L.bake(v.spec,v.w,v.h)
    v.el.replaceChildren(art);v.ready=true
    break
  }
  if(pending.length){scheduled=true;requestAnimationFrame(drain)}
  animate()
}
// Static proofs are the first frame. Only visible, uncut glass and gradients
// share the live shader. The same seed and phase are used in the inspector.
function attach(el,spec,src='',opts={}){
  const pic=node('span','pic');el.prepend(pic)
  const move=opts.motion!==false
  const flat=L.optics.includes(spec.form)&&!spec.shape
  const fluid=flat&&move&&P.hardware
  const v={spec,el:pic,fluid,ready:false,w:opts.w??752,h:opts.h??544,src,editor:opts.editor}
  if(src){
    const img=new Image()
    img.alt='';img.draggable=false;img.decoding='async'
    img.src=url(src)
    v.ready=true
    img.onerror=()=>{v.ready=false;enqueue(v)}
    pic.append(img)
  }
  if(!flat&&move){
    if(spec.form==='leaves'||spec.form==='sky'||spec.form==='interior')pic.classList.add('drift')
    if(L.lifts[spec.form])pic.classList.add(spec.form==='sprig'?'sway':'breathe')
  }
  if(v.fluid||!src){
    sources.set(pic,v);watch.observe(pic)
    el.addEventListener('pointerenter',()=>{focus=v})
    el.addEventListener('pointerleave',()=>{if(focus===v)focus=null})
  }
  return v
}
function live(v){
  if(!v.movie)v.movie=P.movie(L.pigment(v.spec),v.w,v.h)
  const phase=((v.spec.phase??.37)+elapsed/27000*(v.spec.speed??1)*L.behaviour[v.spec.vibe.split('+')[0]][3])%1
  const paint=v.movie(phase)
  if(paint.parentElement!==v.el)v.el.replaceChildren(paint)
}
function animate(){
  if(frame||!motion||document.hidden||hiddenMode()&&!editing||$('editor').classList.contains('covered'))return
  frame=requestAnimationFrame(t=>{
    frame=0
    const delta=epoch?Math.min(t-epoch,100):0
    elapsed+=delta;epoch=t
    if(!motion||document.hidden)return
    if(editing||$('editor').open){
      if(!editing?.fluid)return
      if(t-last>32){live(editing);last=t}
    }else{
      if(hiddenMode())return
      const moving=Array.from(visible).filter(v=>v.ready&&v.fluid&&v.el.isConnected&&!v.editor)
      if(!moving.length)return
      if(t-last>22){
        turn++;live(moving.includes(focus)&&turn%2===0?focus:moving[Math.floor(turn/(moving.includes(focus)?2:1))%moving.length]);last=t
      }
    }
    animate()
  })
}
document.addEventListener('visibilitychange',animate)
function paperClass(spec){return L.info(spec).ground==='light'?'paper':''}
function sample(spec,source='',tight=false){
  const paint=!!L.camera[spec.form],lift=!!L.lifts[spec.form]
  const {name:heading,labelTop}=L.info(spec)
  const cls=['sample',paint?'paint':paperClass(spec),lift?'lift':'',
    lift?ground:'',labelTop?'top':'', ['pane','halo'].includes(spec.form)?'inset':''].join(' ')
  const el=node('button',cls,'<span class="cap"><strong>'+txt(heading)+'</strong><small>'+
    txt(mood(spec))+' · '+L.forms[spec.form].toLowerCase()+'</small>'+dots(spec)+'</span><span class="hover-tool">'+icon('expand',17)+'</span>')
  el.onclick=()=>openRecipe(spec,source)
  attach(el,spec,source,paint?{w:884,h:552}:{w:624,h:452})
  return el
}


let ground='',palette='auto',vibe='',form='',hue=null,seed=0,labLoaded=false
let chooseMood
const shapeControls=[['','Dark'],['cream','Light'],['checkers','Check']]
function changeGround(value){
  ground=value
  for(const el of all('.shape-art,.sample.lift')){
    el.classList.remove('cream','checkers')
    if(value)el.classList.add(value)
  }
}
function wall(returnToFilters=true){
  const up=returnToFilters&&$('top').getBoundingClientRect().bottom<=0
  const original=!seed&&!vibe&&!form
  const opts=original?L.wall.map(k=>[art[k],k])
    :form?(vibe?Array(6).fill(vibe):L.vibes).map((v,i)=>[L.variant(form,v,seed+(vibe?i:0))])
    :L.keys.map((f,i)=>[L.variant(f,vibe||L.vibes[(i+seed)%6],seed)])
  const collection={abstract:[],painted:[]}
  for(const [s,src] of opts){
    const k=hue==null?s:L.recolour(s,hue)
    collection[L.camera[s.form]?'painted':'abstract'].push(sample(k,hue==null?src:''))
  }
  for(const [id,group] of Object.entries(collection)){
    const host=$(id);removeArt(host);host.replaceChildren(...group)
    host.classList.toggle('concentrate',!!form&&!L.camera[form])
    host.hidden=!group.length
  }
  $('reset').hidden=original&&hue==null
  $('paint').classList.toggle('solo',!collection.abstract.length)
  $('paint').hidden=!collection.painted.length&&!!form
  $('paint').querySelector('h2').textContent=form&&L.camera[form]?L.forms[form]:'Paint'
  $('paint').querySelector('p').hidden=!!form
  $('ground').hidden=form&&!L.lifts[form]
  $('film').hidden=!!form&&!L.camera[form]
  $('hueLabel').textContent=hue==null?'Hue':hue+'°'
  $('tintValue').textContent=hue==null?'Original':hue+'°'
  find('.wheel').style.background=hue==null?'':'oklch(.75 .15 '+hue+')'
  $('formFilter').value=form
  chooseMood(vibe)
  if(up)window.scrollTo(0,$('top').offsetHeight)
}
function reset(){seed=0;form='';vibe='';hue=null;wall()}
function chooseHue(v){
  hue=v==null?null:Math.round(+v)
  if(hue!=null)$('tint').value=hue
  wall()
}
function toggleHue(open){
  $('huePick').setAttribute('aria-expanded',String(open))
  $('hueMenu').hidden=!open
}
function controls(){
  chooseMood=group($('vibes'),{'':'All',...mapVibe},'',k=>{vibe=k;seed=0;wall()})
  group($('ground'),Object.fromEntries(shapeControls),'',changeGround)
  $('formFilter').innerHTML=option('','All forms')+formOptions
  $('formFilter').onchange=e=>{form=e.target.value;seed=0;wall()}
  $('shuffle').onclick=()=>{seed=seed+Math.floor(Math.random()*8100)+1;wall()}
  $('reset').onclick=reset
  $('huePick').onclick=()=>toggleHue($('hueMenu').hidden)
  document.addEventListener('pointerdown',event=>{if(!event.target.closest('.hue-box'))toggleHue(false)})
  $('clearHue').onclick=()=>{chooseHue(null);toggleHue(false)}
  $('tint').oninput=e=>{$('tintValue').textContent=e.target.value+'°'}
  $('tint').onchange=e=>chooseHue(e.target.value)
  ;[25,55,86,153,190,242,289,335].forEach(n=>{
    const b=node('button','')
    b.style.background='oklch(76% .14 '+n+')'
    b.title=n+'°';b.setAttribute('aria-label','Hue '+n+' degrees')
    b.onclick=()=>{chooseHue(n);toggleHue(false)}
    $('tints').append(b)
  })
  for(const el of all('#lab [data-key]'))el.onclick=()=>openRecipe(art[el.dataset.key],file(el.dataset.key))
  for(const el of all('a[href="#paint"]'))el.addEventListener('click',()=>{if($('paint').hidden)reset()})
}
function filmStock(kind){
  const host=$('stocks')
  removeArt(host);host.replaceChildren()
  find('#film h3').textContent={sky:'Eight skies',leaves:'Eight gardens',interior:'Eight rooms'}[kind]
  const list=kind==='sky'?L.skySet:L.stocks[kind].map(([n])=>L.scene(n))
  list.forEach((s,j)=>{
    const b=node('button','stock','<span class="little"></span>'+txt(name(s)))
    const src=kind==='sky'?'sky-'+j:''
    attach(find('.little',b),s,src,{w:482,h:302,motion:false})
    b.onclick=()=>openRecipe(s,src)
    host.append(b)
  })
}
function cuts(){
  const k=$('fillSelect').value,edge=$('edgeSelect').value
  const host=$('cutGrid');removeArt(host)
  host.replaceChildren(...L.shapes.map((s,i)=>{
    const spec={...(k?art[k]:s),shape:{...s.shape}}
    if(edge!=='')spec.shape.feather=Number(edge)
    const title=L.cuts[s.shape.type],src=k||edge!==''?'':'cut-'+i
    const edgeName=spec.shape.feather>3?'feathered':spec.shape.feather>.45?'soft':'sharp'
    const tile=node('button','cut','<span class="shape-art '+ground+'"></span><span class="dual"><b>'+title+'</b><small>'+edgeName+'</small></span>')
    if(!k&&edge==='')tile.title=typeTitle(spec)
    attach(find('.shape-art',tile),spec,src,{w:614,h:362,motion:false})
    tile.onclick=()=>openRecipe(spec,src)
    return tile
  }))
}
const shortNames=['Field','Studio','Edge','Fluted','Dots','Arc','Bands','Halo','Pane','Frost','Veil','Lens','Sky','Leaves','Room','Cloud','Sprig','Wisp']
function atlas(){
  const a=$('atlas')
  const openGroup=(v,f)=>{seed=0;vibe=v;form=f;hue=null;wall()}
  a.innerHTML='<span></span>'
  L.keys.forEach((f,i)=>{
    const header=node('button','col',shortNames[i]);header.title=L.forms[f]
    header.style.setProperty('--f',i+2)
    header.onclick=()=>openGroup('',f);a.append(header)
  })
  L.vibes.forEach((v,j)=>{
    const r=node('button','row',cap(v));r.onclick=()=>openGroup(v,'');a.append(r)
    r.style.setProperty('--v',j+2)
    L.keys.forEach((f,i)=>{
      const item=node('button','cell')
      item.style.setProperty('--f',i+2)
      item.style.setProperty('--v',j+2)
      item.style.setProperty('--x',100*i/(L.keys.length-1)+'%')
      item.style.setProperty('--y',100*j/(L.vibes.length-1)+'%')
      item.title=cap(v)+' · '+L.forms[f]
      item.setAttribute('aria-label',item.title)
      item.onclick=()=>openRecipe(L.variant(f,v,0))
      a.append(item)
    })
  })
}
function lab(){
  if(labLoaded)return
  labLoaded=true
  controls();wall(false)
  group($('stockChooser'),{sky:'Sky',leaves:'Leaves',interior:'Interior'},'sky',filmStock)
  filmStock('sky')
  $('fillSelect').innerHTML=option('','Mixed')+L.wall.slice(0,15).map(k=>option(k,name(art[k]))).join('')
  $('fillSelect').onchange=cuts;$('edgeSelect').onchange=cuts
  cuts();atlas();products()
  group($('useGround'),{auto:'Original',dark:'Dark',light:'Light'},'auto',k=>{palette=k;small()});small()
}


const editor=$('editor')
// A sample points to the use of its form. An exact recipe takes priority.
editor.addEventListener('click',e=>{if(e.target===editor)editor.close()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleHue(false)})
function route(){
  const k=location.hash.slice(1)
  if(editor.open)editor.close()
  lab();animate()
  if(k&&$(k)&&k!=='top'&&k!=='forms')requestAnimationFrame(()=>$(k).scrollIntoView())
}



// Type and the accessible corner of the image stay together as it moves.
const productsList=[
 ['honey','Recipes · Tonight','Miso salmon<br>for two','cutlery','recipe top day',0],
 ['print','Card game · Table','Full<br>disclosure','cards','cards',0],
 ['frosted','Wallet · Balance','Balance<br>hidden','lock','balance',0],
 ['journalFill','Journal · October','9 notes<br>this month','heart','journal',0],
 ['passage','Travel · In flight','Lisbon to Porto','plane','travel top',0],
 ['seaFloor','Story · Chapter IV','The glass tide','book','story top',0],
 ['cash','Wallet · Current account','$4,260','wallet','cash inset',0],
 ['october','Home · Screen','19:36','tv','home top day right',0],
 ['embers','Talk · Keynote','Can a machine call the future?','play','wide top',0]
]
function products(){
  const grid=$('productsGrid')
  productsList.forEach(([k,label,head,g,cls])=>{
    const s=art[k],wide=cls.includes('wide'),src=wide?'wide':k
    const fig=node('figure',wide?'span-two':'')
    const info=L.info(s)
    const hero=node('button','product '+cls,
      '<span class="copy"><small>'+label+'</small><span class="display">'+head+
      '</span><span class="cta">'+icon(wide?'open':g,23)+'</span></span>')
    hero.title='Open '+info.name;hero.onclick=()=>openRecipe(s,src)
    attach(hero,s,src,{w:wide?1488:862,h:wide?465:492})
    const caption=node('figcaption','dual','<button class="descr">'+info.name+' · '+mood(s)+' · '+L.forms[s.form].toLowerCase()+' · '+s.hue+'°</button>')
    find('.descr',caption).onclick=hero.onclick
    fig.append(hero,caption)
    grid.append(fig)
  })
}
const uses=[
  ['honey','Recipes','Miso salmon','25 min · Serves 2','cutlery',true],
  ['noon','Travel','Lisbon','Wednesday 21 October','calendar',false],
  ['evening','Home','Evening glass','Living room · 19:36','tv',false],
  ['sprig','Journal','13 October','A note for today','heart',true]
]
function tinyButton(sym,extra=''){
  return '<span class="round-key '+extra+'">'+icon(sym,23)+'</span>'
}
const activeUses=[1,2,1,4]
function softControl(i=1,onPick){
  const pic=i===2,meal=i===0,note=i===3
  const piece=node('div','selection '+(pic?'swipe':note?'hearts':meal?'days':'hours'))
  const list=pic?['dusk','evening','october','embers','shell']:note?['Fri','Sat','Sun','Mon','Tue']:meal?['Mon','Tue','Wed','Thu','Fri']:['08','10','12','14','16','18']
  const temperatures=[17,19,21,23,21,19]
  const pool=node('span','pool')
  piece.style.setProperty('--n',list.length)
  piece.append(pool)
  const handle=j=>{
    piece.style.setProperty('--pos',j)
    if(onPick){activeUses[i]=j;onPick(j,list[j],temperatures[j])}
    for(const [p,b] of entries.entries())b.setAttribute('aria-pressed',String(p===j))
  }
  const entries=list.map((label,j)=>{
    const btn=node('button','hit')
    if(pic){
      btn.title=name(art[label]);btn.setAttribute('aria-label',btn.title)
      btn.innerHTML='<img src="'+url(label)+'" alt="">'
    }else if(note||meal){
      const isDone=j!==2
      const n=note?(isDone?'heart':'minus'):(['yes','cutlery','bowl','basket','bowl'][j])
      btn.innerHTML='<span>'+label+'</span>'+icon(n,20,note&&isDone)
    }else{
      btn.innerHTML='<span>'+label+':00</span>'+icon(j===5?'moon':'cloud',20)+'<b>'+temperatures[j]+'°</b>'
    }
    btn.onclick=()=>handle(j);piece.append(btn);return btn
  })
  handle(onPick?activeUses[i]:2)
  return piece
}
function small(){
  const host=$('smallRows')
  removeArt(host)
  host.replaceChildren(...uses.map(([k,app,head,sub,sym,light],i)=>{
    const s=art[k],day=palette==='auto'?light:palette==='light'
    const row=node('article','use-row '+(day?'light':'dark'))
    row.style.cssText=L.properties(s,day)
    const source=node('button','original','<span class="little"></span><span><b>'+name(s)+'</b><small>'+L.forms[s.form]+'</small></span>')
    attach(find('.little',source),s,k,{motion:false})
    source.title='Open recipe';source.onclick=()=>openRecipe(s,k)
    const panel=node('button','example-panel panel-'+i,'<small>'+app+'</small><strong>'+head+'</strong><span>'+sub+'</span>'+icon('right',18))
    panel.title='Open recipe';panel.onclick=()=>source.onclick()
    const control=node('button','control-sample',tinyButton(sym)+tinyButton('plus','ghost'))
    control.title='Open button colours';control.setAttribute('aria-label','Open '+app+' button and border recipe')
    control.onclick=source.onclick
    const label=(what,box,cls)=>{const frame=node('div','group '+cls,'<small>'+what+'</small>');frame.append(box);return frame}
    const select=softControl(i,(j,value,temp)=>{
      if(i===2){
        const recipe=art[value]
        row.style.cssText=L.properties(recipe,day)
        find('.little img',source).src=url(value)
        find('b',source).textContent=find('strong',panel).textContent=name(recipe)
        find('small',source).textContent=L.forms[recipe.form]
        control.onclick=source.onclick=()=>openRecipe(recipe,value)
      }
      if(i===1)find('span',panel).textContent='21 Oct · '+value+':00 · '+temp+'°'
      if(i===0){
        find('strong',panel).textContent=['Mushroom risotto','Miso salmon','Leek dumplings','Shopping list','Noodle soup'][j]
        find('span',panel).textContent=['Cooked · Serves 2','25 min · Serves 2','30 min · Serves 2','6 ingredients','20 min · Serves 2'][j]
      }
      if(i===3){
        find('strong',panel).textContent=(9+j)+' October'
        find('span',panel).textContent=j===2?'No note':'A note for today'
      }
    })
    row.append(label('Recipe',source,'type-sample'),label('Panel & border',panel,'panel-sample'),label('Buttons',control,'control-group'),label('Selection glow',select,'glow-group'))
    return row
  }))
}



// The same inspector opens from the wall, a cutout or a product card.
const listHTML=map=>Object.entries(map).map(([k,v])=>option(k,v)).join('')
const shapeOptions=option('','Uncut')+listHTML(L.cuts)
function select(id,label,values){
  return '<label class="field"><span>'+label+'</span><select id="'+id+'">'+values+'</select></label>'
}
function slider(id,label,a,b,step=1,units=''){
  return '<label class="range"><span class="dual">'+label+'<output for="'+id+'" data-unit="'+units+'"></output></span><input id="'+id+'" type="range" min="'+a+'" max="'+b+'" step="'+step+'" '+(id==='hue'?'class="spectrum"':'')+'></label>'
}
const editorContents='<header class="recipe-top">'+
  '<div><h2 id="recipeTitle"></h2><p id="recipeLine"></p></div>'+
  '<div class="actions">'+
  action('undo','Restore this recipe')+action('shuffle','Next variation')+
  '<button class="icon" data-pause></button>'+action('close','Close recipe')+'</div></header>'+
  '<div class="workbench"><div class="left-col">'+
  '<div class="recipe-art" id="artboard"></div>'+
  '<div class="under-art"><div id="swatches"></div>'+
  '<div class="base-buttons" id="mat" aria-label="Cutout background"></div></div>'+
  '<div id="mini" class="mini"><div class="example-panel"><small>Lisbon</small><strong id="airNow">21° at noon</strong><span>Cloudy</span></div>'+
  '<button id="flip" class="round-key"></button><div id="miniHours"></div></div></div>'+
  '<div class="right-col"><div class="parameters">'+
  '<div class="split">'+select('mood','Vibe',listHTML(mapVibe))+select('type','Form',formOptions)+'</div>'+
  slider('hue','Hue',0,359,1,'°')+
  '<div class="split">'+select('stock','Palette','')+select('edition','Version',listHTML(L.editions))+select('finish','Glass',option('','Clear')+option('fluted','Fluted'))+'</div>'+
  slider('abstraction','Abstraction',0,100,1,'%')+slider('piece','Lifted piece',1,12)+
  slider('split','Clear area',0,90,1,'%')+
  '<div class="split">'+select('mask','Shape',shapeOptions)+select('corner','Corner',listHTML({ne:'Top right',nw:'Top left',se:'Bottom right',sw:'Bottom left'}))+
  select('matte','Background',listHTML({'':'Dark',cream:'Light',checkers:'Check'}))+
  select('variation','Keep on shuffle',listHTML({'':'Vibe & form',palette:'Colours',layout:'Layout'}))+'</div>'+
  slider('feather','Soft edge',0,16,.1,'%')+slider('depth','Ribbon depth',1,100)+
  slider('sweep','Sweep',1,360,1,'°')+slider('band','Ring width',1,44,.1,'%')+
  '<details id="pathBox"><summary>SVG path</summary><label>Outline<textarea id="outline" rows="4" spellcheck="false"></textarea></label><label>View box<input id="viewBox" type="text" spellcheck="false"></label><button class="lighter" id="applyPath">Apply path</button></details>'+
  '<details id="adjust"><summary>Fine tuning</summary>'+
  slider('speed','Motion speed',.25,3,.25,'×')+slider('grain','Grain',0,2,.05,'×')+
  slider('zoom','Zoom',0,100,1,'%')+slider('soft','Softness',0,80,1,'%')+
  '<label class="seed">Seed<input type="text" id="seed" spellcheck="false" maxlength="26" autocapitalize="off"></label>'+
  '<div class="colour-inputs"><span>Custom colours</span><div class="wells"></div></div>'+
  '<button class="lighter" id="resetColours">Use palette</button></details>'+
  '</div><div class="exports"><button id="copyRecipe" class="lighter">'+icon('copy',16)+'Recipe</button>'+
  '<button class="lighter" id="copyCss">'+icon('code',16)+'CSS</button>'+
  '<button class="pill" id="download">'+icon('download',16)+'PNG</button></div></div></div>'+
  '<span class="feedback" role="status"></span>'
let editState,drawRequest=0,feedbackTimer
function tell(text){
  const slot=find('.feedback',editor)
  if(!slot)return
  slot.textContent=text;slot.classList.add('on')
  clearTimeout(feedbackTimer)
  feedbackTimer=setTimeout(()=>slot.classList.remove('on'),2300)
}
async function copyValue(text,label){
  try{
    if(!navigator.clipboard)throw Error()
    await navigator.clipboard.writeText(text)
  }catch{
    const temp=node('textarea','')
    temp.value=text;temp.style.cssText='position:fixed;opacity:0;left:0;top:0'
    editor.append(temp);temp.select()
    const copied=document.execCommand('copy')
    temp.remove();if(!copied){tell('Could not copy to the clipboard');return}
  }
  tell(label+' copied')
}
function rangeValue(k,value){
  const control=$(k)
  control.value=value
  const out=control.parentElement.querySelector('output')
  out.textContent=control.value+out.dataset.unit
}
function changeControl(id,visible,value){
  const field=$(id)
  field.closest('label').hidden=!visible
  if(!visible||value==null)return
  if(field.type==='range')rangeValue(id,value)
  else field.value=value
}
function recipeControls(){
  const {spec:s,mat}=editState,kind=L.camera[s.form],lift=!!L.lifts[s.form],shape=s.shape?.type
  const abstract=!kind,scenery=!!kind&&!lift
  const colours=kind?L.stocks[kind].map(([v])=>option(v,cap(v))).join(''):
      option('','Automatic')+Object.keys(P.palettes).map(v=>option(v,cap(v))).join('')
  $('stock').innerHTML=colours+(s.tones?option('@','Custom'):'')
  $('stock').value=s.tones?'@':s.stock||''
  $('type').value=s.form
  $('mood').innerHTML=listHTML(mapVibe)+(s.vibe.includes('+')?option(s.vibe,cap(mood(s))):'')
  $('mood').value=s.vibe
  rangeValue('hue',s.hue);$('mask').value=shape||''
  changeControl('edition',abstract,L.edition(s))
  $('edition').disabled=L.optics.indexOf(s.form)>=8
  changeControl('finish',scenery,s.finish||'')
  changeControl('abstraction',scenery,s.abstraction??L.behaviour[s.vibe.split('+')[0]][2])
  changeControl('piece',lift,(s.piece??0)+1)
  changeControl('split',!!s.finish,(s.split??.555)*100)
  changeControl('feather',!!shape,s.shape?.feather??.1)
  changeControl('corner',shape==='spill',s.shape?.corner)
  changeControl('matte',shape!=='spill'&&(!!shape||lift),mat)
  changeControl('variation',!shape&&!lift,editState.hold)
  changeControl('depth',shape==='ribbon',s.shape?.depth)
  changeControl('sweep',shape==='arc',s.shape?.sweep)
  changeControl('band',shape==='arc',s.shape?.band)
  changeControl('grain',abstract,s.grain??1)
  changeControl('zoom',scenery,s.zoom??25)
  changeControl('soft',!!kind,s.soft??(lift?5:14))
  rangeValue('speed',s.speed??1)
  $('pathBox').hidden=shape!=='path'
  if(shape==='path'){
    $('outline').value=s.shape.d
    $('viewBox').value=Array.isArray(s.shape.viewBox)?s.shape.viewBox.join(' '):s.shape.viewBox
  }
  $('seed').value=s.seed;$('mat').hidden=!shape&&!lift
  $('resetColours').hidden=!s.tones
}
function flipPanel(){
  const {spec,day}=editState
  const host=$('mini')
  host.classList.toggle('light',day)
  host.style.cssText=L.properties(spec,day)
  $('flip').innerHTML=icon(day?'moon':'sun',22)
  $('flip').title='View controls on '+(day?'dark':'light')
  $('flip').setAttribute('aria-label',$('flip').title)
}
function caption(){
  const {spec:s}=editState,meta=L.info(s)
  $('recipeTitle').textContent=meta.name
  $('recipeLine').textContent=cap(mood(s))+' · '+typeTitle(s)+' · '+s.hue+'°'
  $('swatches').replaceChildren(...meta.swatches.map(col=>{
    const b=node('button','chip','<i style="background:'+col+'"></i><span>'+col+'</span>')
    b.title='Copy '+col;b.onclick=()=>copyValue(col,col)
    return b
  }))
  const tones=s.tones||meta.ramp
  find('.wells',editor).replaceChildren(...tones.map((col,i)=>{
    const input=node('input','')
    input.type='color';input.value=col;input.setAttribute('aria-label','Colour '+(i+1))
    input.onchange=()=>{
      const shades=tones.slice();shades[i]=input.value
      revise({...editState.spec,tones:shades})
    }
    return input
  }))
  flipPanel()
}


function cutoutClass(){
  const {mat,spec}=editState
  const isCut=!!(spec.shape||L.lifts[spec.form])
  $('artboard').className='recipe-art'+(isCut?' transparent '+mat:'')
}
function paintPreview(s){
  const holder=$('artboard')
  const w=matchMedia('(max-width:720px)').matches?760:1180,h=w*.6
  const pic=node('span','pic')
  const m=L.pigment(s)
  if(s.shape){
    const alpha=P.mask(s.shape,w,h,s.seed)
    pic.style.maskImage='url("'+alpha.toDataURL()+'")'
    pic.style.maskSize='100% 100%'
  }
  const v={spec:s,el:pic,fluid:false,w,h,editor:true}
  const rate=(s.speed??1)*L.behaviour[s.vibe.split('+')[0]][3]
  pic.style.setProperty('--duration',22/rate+'s')
  if(L.camera[s.form]&&!s.finish){
    const layers=P.layers({...m,shape:undefined},w,h)
    if(L.lifts[s.form]){
      pic.append(layers.base);pic.classList.add(s.form==='sprig'?'sway':'breathe')
    }else{
      layers.base.className='distant';pic.append(layers.base)
      if(layers.front){
        layers.front.className=s.form==='leaves'?'leaf-motion':'cloud-motion'
        pic.append(layers.front)
      }else if(layers.fade){
        layers.fade.className='second-light';pic.append(layers.fade)
      }
    }
  }else if(s.finish||!P.hardware){
    pic.append(L.bake({...s,shape:undefined},w,h))
    if(s.finish)pic.classList.add('drift')
  }else{
    v.fluid=true;live(v)
  }
  holder.replaceChildren(pic)
  editing=v;animate()
}
function revise(s,controls=true){
  editState.spec=s
  if(controls)recipeControls()
  cutoutClass();caption()
  const id=++drawRequest
  $('artboard').setAttribute('aria-busy','true')
  requestAnimationFrame(()=>{
    if(!editor.open||id!==drawRequest)return
    try{paintPreview(s)}
    catch(e){tell(e.message)}
    $('artboard').setAttribute('aria-busy','false')
  })
}
function openRecipe(start,src=''){
  const mat=ground,day=L.info(start).ground==='light'
  editState={spec:start,original:start,day,mat,hold:''}
  editing=null
  editor.innerHTML=editorContents
  const samplePanel=softControl()
  $('miniHours').append(samplePanel)
  all('.hit',samplePanel).forEach((b,i)=>b.addEventListener('click',()=>{
    $('airNow').textContent=['17° at 8 am','19° at 10 am','21° at noon','23° at 2 pm','21° at 4 pm','19° at 6 pm'][i]
  }))
  $('flip').onclick=()=>{editState.day=!editState.day;flipPanel()}
  const matRows=group($('mat'),Object.fromEntries(shapeControls),mat,k=>{
    editState.mat=k;$('matte').value=k;cutoutClass()
  })
  $('matte').onchange=e=>{editState.mat=e.target.value;matRows(editState.mat);cutoutClass()}
  $('variation').onchange=e=>{editState.hold=e.target.value}
  const edit=(id,fn)=>{$(id).onchange=e=>revise(fn(editState.spec,e.target.value))}
  edit('mood',(s,v)=>L.recolour(s,s.hue,v))
  edit('type',(s,f)=>{
    const next=L.variant(f,s.vibe.split('+')[0],0,s.hue)
    if(s.tones)next.tones=s.tones
    if(L.camera[f]&&L.camera[s.form]===L.camera[f]){
      Object.assign(next,{stock:s.stock,seed:s.seed,soft:s.soft,abstraction:s.abstraction})
    }else if(!L.camera[f]&&!L.camera[s.form]){
      Object.assign(next,{seed:s.seed,stock:s.stock,original:s.original,edition:s.edition})
    }
    return {...next,shape:s.shape,speed:s.speed}
  })
  edit('edition',(s,edition)=>({...s,edition}))
  edit('finish',(s,f)=>({...s,finish:f||undefined}))
  edit('stock',(s,k)=>{
    if(k==='@')return s
    const v={...s,tones:undefined,stock:k||undefined,ground:undefined,original:undefined}
    if(k){
      v.hue=L.bank[k]?.[1]??L.turn(Math.round(P.lch(P.palettes[k][3])[2]))
      if(L.camera[s.form]&&!L.lifts[s.form])v.seed=L.bank[k][2]
    }
    return v
  })
  edit('mask',(s,v)=>L.cut(s,v,v===start.shape?.type?start.shape:{}))
  edit('corner',(s,v)=>({...s,shape:{...s.shape,corner:v}}))
  edit('seed',(s,k)=>{
    let newSeed=k.replace(/[^a-z0-9_-]/gi,'').slice(0,20)||'a'
    if(L.camera[s.form]&&!/^[clw][0-7]/.test(newSeed))newSeed=L.bank[s.stock][2].slice(0,2)+newSeed
    return {...s,seed:newSeed}
  })
  $('resetColours').onclick=()=>revise({...editState.spec,tones:undefined,ground:undefined})
  const advance=()=>{
    const s=editState.spec,kind=L.camera[s.form],n=1+Math.floor(Math.random()*50000)
    const keep=editState.hold,newSeed=n.toString(36)
    let next={...s}
    if(kind){
      const others=L.stocks[kind].filter(a=>a[0]!==s.stock)
      const [stock,hue,base]=others[n%others.length]
      if(keep!=='palette')Object.assign(next,{stock,hue,tones:undefined})
      if(keep!=='layout'){
        next.seed=(keep==='palette'?L.bank[s.stock][2]:base)+'b'+newSeed
        if(L.lifts[s.form])next.piece=n%12
      }
    }else{
      if(keep!=='layout'){next.seed=newSeed;next.formSeed=undefined}
      if(keep==='palette')next.paletteSeed=s.paletteSeed||s.seed
      else{
        next.paletteSeed=keep==='layout'?newSeed:undefined
        next.tones=undefined;next.stock=undefined;next.ground=undefined
        next.original=next.hue
        const h=L.turn(Math.round(P.lch(L.info(next).ramp[3])[2]))
        next.hue=h;next.original=h
      }
    }
    revise(next)
  }
  find('[data-action="shuffle"]',editor).onclick=advance
  find('[data-action="undo"]',editor).onclick=()=>{
    editState.hold='';editState.day=day;editState.mat=ground;matRows(ground);revise(start)
  }
  find('[data-action="close"]',editor).onclick=()=>editor.close()
  $('applyPath').onclick=()=>{
    const s=editState.spec,d=$('outline').value.trim(),viewBox=$('viewBox').value.trim().split(/[ ,]+/).map(Number)
    if(!/^[mM]\s*[+.\d-]/.test(d)||viewBox.length!==4||!viewBox.every(Number.isFinite)||viewBox[2]<=0||viewBox[3]<=0){
      tell('Use an SVG path and four view box numbers.');return
    }
    revise({...s,shape:{...s.shape,d,viewBox}})
  }

  const ranges=['hue','abstraction','soft','zoom','piece','sweep','feather','band','depth','speed','grain','split']
  let settle=0
  ranges.forEach(k=>{
    const field=$(k)
    let baseline
    field.addEventListener('input',()=>{
      const v=Number(field.value)
      rangeValue(k,v)
      if(!baseline)baseline=editState.spec
      const s=baseline
      let next={...s,[k]:v}
      if(k==='hue')next=L.recolour(s,v)
      if(k==='piece')next.piece=v-1
      if(k==='split')next.split=v/100
      if(['feather','sweep','depth','band'].includes(k))next={...s,shape:{...s.shape,[k]:v}}
      cancelAnimationFrame(settle)
      settle=requestAnimationFrame(()=>{if(field.isConnected)revise(next,false)})
    })
    field.addEventListener('change',()=>{baseline=null})
  })
  $('copyRecipe').onclick=()=>copyValue(JSON.stringify(editState.spec,null,2),'Recipe')
  $('copyCss').onclick=()=>copyValue(cssFor(editState.spec,editState.day),'CSS')
  $('download').onclick=()=>{
    const spec=editState.spec,btn=$('download')
    btn.disabled=true;tell('Preparing image…')
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{
        const v=L.bake(spec,2400,1440)
        v.toBlob(blob=>{
          if(blob){
            const a=document.createElement('a')
            a.href=URL.createObjectURL(blob)
            a.download=(name(spec)+' '+spec.form+(spec.shape?' '+spec.shape.type:'')).toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png'
            a.click()
            setTimeout(()=>URL.revokeObjectURL(a.href),4000)
            if(btn.isConnected)tell('PNG saved')
          }else if(btn.isConnected)tell('Image unavailable')
          btn.disabled=false
        },'image/png')
      }catch(err){tell(err.message);btn.disabled=false}
    }))
  }
  labelPause(find('[data-pause]',editor))
  if(src&&!start.shape){
    const lead=new Image
    lead.alt='';lead.src=url(src);$('artboard').append(lead)
  }
  if(!editor.open)editor.showModal()
  editor.scrollTop=0
  revise(start)
}
function cssFor(s,light){
  const vars=L.properties(s,light).split(';').join(';\n  ')
  return '/* '+typeTitle(s)+' · '+mood(s)+' · '+s.hue+'° */\n.material {\n  '+vars+';\n}\n'+
    '.panel { color: var(--tone); background: var(--sheet) padding-box, var(--edge) border-box; border: 1.5px solid transparent; border-radius: 16px; }\n'+
    '.button { color: var(--ink); background: var(--face); border: none; border-radius: 99px; }\n'+
    '.selected { background: var(--wash); color: var(--tone); }'
}
editor.onclose=()=>{
  editing=null;editState=null;drawRequest++
  editor.replaceChildren()
  animate()
}

window.addEventListener('hashchange',route)
labelIcons();setMotion(motion);route()
})()

