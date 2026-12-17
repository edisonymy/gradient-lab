/* Every image, cutout and control starts with the same recipe.
   Hue is a hint in OKLCH degrees. A seed keeps the composition repeatable. */
(() => {
'use strict'
const P=window.Pigment
const vibes=['cosy','exact','bold','calm','playful','night']
const forms={
  soft:'Soft field', studio:'Studio backdrop', edge:'Edge glow', fluted:'Fluted glass',
  dots:'Dot screen', arc:'Arc', contour:'Contour bands', halo:'Halo border',
  pane:'Glass pane', glass:'Frosted glass', veil:'Light veil', lens:'Optical lens',
  sky:'Anime sky', leaves:'Leaves', interior:'Interior light',
  cloud:'Lifted cloud', sprig:'Leaf cluster', wisp:'Wisp'
}
const keys=Object.keys(forms), optics=keys.slice(0,12)
const cuts={...P.shapes,arc:'Open ring', path:'Path'}
const lifts={cloud:'cloud',sprig:'leaves',wisp:'mist'}
const camera={sky:'sky',leaves:'leaves',interior:'interior',cloud:'sky',sprig:'leaves',wisp:'sky'}
const stocks={
  sky:[
    ['daybreak',282,'c0v7','cosy'],['high-summer',242,'c1u5','playful'],
    ['afterglow',311,'c2u4','cosy'],['winter-air',250,'c3u1','exact'],
    ['last-light',34,'c4a10','bold'],['rain-clearing',225,'c5v20','calm'],
    ['blue-hour',266,'c6v18','night'],['sea-mist',212,'c7u3','calm']
  ],
  leaves:[
    ['linden',142,'l0d8','playful'],['october',36,'l1b1','cosy'],
    ['bay',179,'l2b2','calm'],['ginkgo',78,'l3s2','bold'],
    ['rosewood',355,'l4s1','playful'],['tea',110,'l5s1','calm'],
    ['moon-garden',236,'l6b1','night'],['willow',156,'l7s3','exact']
  ],
  interior:[
    ['clay',44,'w0d8','cosy'],['sage',101,'w1d1','calm'],
    ['walnut',33,'w2d2','night'],['plaster',64,'w3s1','exact'],
    ['linen',76,'w4d12','calm'],['lamplight',54,'w5s0','cosy'],
    ['deep-green',132,'w6s2','bold'],['ink-blue',260,'w7d7','night']
  ]
}
const bank=Object.fromEntries(Object.values(stocks).flat().map(row=>[row[0],row]))
const blends={jade:163,peach:22,teal:198,pink:348,amber:57,dusk:328,violet:295,coral:32,terracotta:35,storm:256,night:266}
const title=s=>s[0].toUpperCase()+s.slice(1).replaceAll('-',' ')
const turn=h=>(360+(h%360))%360
const mix=P.mix
function recipe(vibe,form,hue,seed='studio',extra={}){
  return {vibe,form,hue:Math.round(turn(hue)),seed,...extra}
}
function scene(stock,opts={}){
  const [,hue,seed,vibe]=bank[stock]
  const form={c:'sky',l:'leaves',w:'interior'}[seed[0]]
  return recipe(vibe,form,hue,seed,{stock,...opts})
}
const presets={
  lead:scene('afterglow',{seed:'c2u4',abstraction:32,finish:'fluted'}),
  embers:recipe('bold','fluted',25,'talk'),
  glacier:recipe('exact','dots',250,'forecast'),
  orbit:recipe('night','arc',268,'w2',{original:268}),
  apricot:recipe('calm','soft',32,'w3',{original:32}),
  honey:recipe('cosy','studio',55,'mise'),
  pearl:recipe('playful','edge',318,'w5',{original:318}),
  aqua:recipe('exact','contour',194,'w6',{original:194}),
  tide:recipe('calm','halo',200,'frontdoor'),
  pane:recipe('calm','pane',202,'w0'),
  frost:recipe('calm','glass',268,'g03'),
  veil:recipe('playful','veil',318,'g06b'),
  lens:recipe('exact','lens',212,'g09'),
  signal:recipe('bold','studio',254,'wb'),
  rose:recipe('playful+cosy','contour',20,'nice'),
  iris:recipe('night','arc',290,'rdnd'),
  olive:recipe('exact','soft',163,'valley-20',{stock:'jade'}),
  peach:recipe('cosy','soft',22,'warm',{stock:'peach'}),
  morning:scene('high-summer',{abstraction:8}),
  october:scene('october'),
  wall:scene('linen',{seed:'w4d3'}),
  cloud:scene('sea-mist',{form:'cloud',piece:0,seed:'c7bb4',soft:5}),
  sprig:scene('october',{form:'sprig',piece:1,soft:5}),
  wisp:scene('rain-clearing',{form:'wisp',piece:2,soft:4}),
  sunset:scene('blue-hour',{abstraction:7}),
  morningFog:scene('rain-clearing',{abstraction:9}),
  dusk:scene('last-light',{abstraction:5}),
  summer:scene('bay'),
  flame:scene('afterglow',{abstraction:39}),
  lake:scene('sea-mist',{abstraction:12}),
  rain:scene('winter-air',{abstraction:6}),
  sprigRed:scene('rosewood',{form:'sprig',seed:'l1b1',piece:1,soft:4,vibe:'cosy'}),
  edgeBlue:recipe('night','edge',248,'tuesday'),
  forest:recipe('exact','fluted',162,'glasshouse'),
  bloom:recipe('playful','soft',327,'bowl',{stock:'dusk'}),
  shield:recipe('exact','glass',165,'lock'),
  curtain:recipe('cosy','fluted',47,'w3'),
  azur:recipe('exact','halo',217,'along'),
  amber:recipe('cosy','studio',51,'table'),
  shell:recipe('night','veil',268,'ebbtide'),
  wind:recipe('calm','soft',219,'east'),
  field:recipe('playful','dots',65,'stamp'),
  bay:recipe('calm','contour',171,'delta'),
  plum:recipe('cosy','edge',35,'steam'),
  paper:scene('plaster',{seed:'w3d7'}),
  lamp:scene('ink-blue'),
  airy:scene('daybreak',{abstraction:16}),
  bank:recipe('calm','pane',168,'wallet'),
  money:recipe('exact','lens',168,'growth'),
  foil:recipe('exact','fluted',208,'metal'),
  shade:scene('moon-garden',{seed:'l6b3'}),
  storm:scene('blue-hour',{form:'cloud',seed:'c7bb4',piece:0,soft:5}),
  steam:scene('winter-air',{form:'wisp',seed:'c1a8',piece:1,soft:4})
}
const wall=['embers','glacier','orbit','apricot','honey','pearl','aqua','tide','pane','frost','veil','lens','morning','october','wall','cloud','sprig','wisp']
const pathD='M8 60C19 19 55 16 93 6C82 33 99 75 49 88C35 91 24 87 20 84Q37 55 71 34Q40 45 9 91L3 86L13 73Z'
const cutDefaults={
  horizon:{feather:1.8}, cloud:{feather:1},mist:{feather:1},swash:{feather:.12},
  spill:{corner:'ne',feather:4.5},circle:{inset:10,feather:0},arc:{band:10,inset:10,start:124,sweep:292,feather:0},
  blob:{feather:1.8},ribbon:{depth:29,feather:.25},path:{d:pathD,viewBox:[-7,-7,114,114],fillRule:'evenodd',feather:0}
}
function cut(spec,type,override={}){
  return {...spec,shape:type?{type,...cutDefaults[type],...override}:undefined}
}
const shapes=[
 cut(presets.flame,'swash'),cut(presets.olive,'ribbon'),cut(presets.dusk,'horizon'),
 cut(presets.sunset,'circle'),cut(presets.summer,'path'),cut(presets.morning,'cloud'),
 cut(presets.morningFog,'mist'),cut({...presets.veil,stock:'amber',hue:57},'arc',{feather:2.6}),
 cut(presets.rose,'blob'),cut(presets.airy,'spill')
]
const skySet=stocks.sky.map(([id])=>scene(id,{abstraction:id==='afterglow'?35:7}))
const behaviour={
  cosy:[1,.006,33,.82],exact:[.9,0,7,.72],bold:[1.09,-.025,17,1.12],
  calm:[.84,.035,9,.59],playful:[1.06,.035,26,1.32],night:[.95,-.077,11,.64]
}
function pigment(spec){
  const {vibe,form,hue,seed,edition,shape,stock,piece,soft,phase}=spec
  const kind=camera[form]||form
  const base={kind,vibe,hue,seed,edition,shape,phase,grain:spec.grain,labelOn:spec.labelOn,paletteSeed:spec.paletteSeed,formSeed:spec.formSeed}
  if(spec.original===hue)delete base.hue
  const [sat,light,abstraction]=behaviour[vibe.split('+')[0]]
  if(camera[form]){
    const lift=lifts[form]
    Object.assign(base,{lift,piece,abstraction:lift?0:(spec.abstraction??abstraction),
      zoom:spec.zoom??25,soft:soft??(lift?5:14),presence:spec.presence??94})
  }
  if(stock||camera[form]){
    const name=stock||stocks[kind][vibes.indexOf(vibe.split('+')[0])][0]
    const home=bank[name]
    const delta=hue-(home?.[1]??blends[name]??P.lch(P.palettes[name][3])[2])
    const nativeVibe=home?.[3]||'cosy'
    const [original,brightness]=behaviour[nativeVibe]
    base.palette=name
    if(delta||nativeVibe!==vibe){
      base.tones=P.palettes[name].map((col,j)=>{
        const [l,c,h]=P.lch(col)
        const f=.45+.55*Math.sin(Math.PI*j/6)
        return P.mapped(Math.min(.99,Math.max(.1,l+(light-brightness)*f)),c*sat/original,h+delta)
      })
    }
  }
  if(spec.arc)base.arc=spec.arc
  if(spec.edgeInset!=null)base.edgeInset=spec.edgeInset
  if(spec.tones)base.tones=spec.tones
  if(spec.ground)base.ground=spec.ground
  if(spec.intensity!=null)base.intensity=spec.intensity
  return base
}
const choose={
  cosy:[25,42,52,26,32,334,18,42,332,20,345,56],
  exact:[215,236,207,262,250,245,200,220,190,252,182,220],
  bold:[315,253,184,25,33,287,224,332,195,269,264,311],
  calm:[27,182,220,46,182,193,175,49,209,265,335,180],
  playful:[355,25,302,179,300,317,20,46,302,265,321,185],
  night:[253,276,255,266,251,282,239,275,208,272,297,213]
}
// Each atmosphere begins with a view and a light that belong together.
const views={
  sky:['afterglow','winter-air','last-light','rain-clearing','high-summer','blue-hour'],
  leaves:['october','willow','ginkgo','bay','rosewood','moon-garden'],
  interior:['lamplight','plaster','deep-green','linen','clay','ink-blue']
}
const pieces={cloud:[0,7,9,3,8,2],sprig:[1,6,3,0,8,9],wisp:[1,0,8,4,2,3]}
function variant(form,vibe,n,hint){
  const r=Math.abs(Math.floor(n)),i=keys.indexOf(form)
  if(camera[form]){
    const family=camera[form], stockList=stocks[family]
    const index=vibes.indexOf(vibe)
    const view=views[family][index]
    const stock=stockList[(stockList.findIndex(v=>v[0]===view)+r*3)%stockList.length]
    const lifted=['cloud','sprig','wisp'].includes(form)
    const base=lifted?presets[form]:scene(stock[0])
    return {...base,stock:stock[0],vibe,hue:hint??stock[1],
      seed:lifted?base.seed:stock[2]+(r?'a'+r:''),
      piece:lifted?(pieces[form][index]+r*5)%12:undefined}
  }
  if(!r&&hint==null&&i<8){
    const native=recipe(vibe,form,0,'w'+i.toString(36),{original:0})
    const h=turn(Math.round(P.lch(info(native).ramp[3])[2]))
    return {...native,hue:h,original:h}
  }
  const hue=hint??turn(choose[vibe][i]+(r?((r*13+7*i)%41)-20:0))
  return recipe(vibe,form,hue,'v'+(r*29+i).toString(36))
}
function info(spec){
  const {ramp,swatches,ground,name,labelTop}=P.rampOf(pigment(spec))
  const heading=spec.finish?(spec.stock==='afterglow'?'Evening glass':title(spec.stock||name)+' glass'):spec.stock?title(spec.stock):name
  return {name:heading,ground,labelTop,swatches:swatches||[0,2,3,4,6].map(i=>ramp[i]),ramp}
}
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=Math.round(w); c.height=Math.round(h)
  return c
}

// A cylinder samples more of the view in its centre than at its edge.
// The first ribs are shallow where the sheet meets clear glass.
function flutes(image,split=.555){
  const w=image.width,h=image.height,frame=surface(w,h),g=frame.getContext('2d')
  g.drawImage(image,0,0)
  const temp=surface(w,h),b=temp.getContext('2d')
  const pitch=Math.max(9,w/29),start=Math.round(w*split)
  b.filter='blur('+Math.max(.48,pitch*.068)+'px)'
  b.drawImage(image,-5,-5,w+10,h+10)
  for(let x=start;x<w;x+=pitch){
    const left=Math.round(x),right=Math.round(x+pitch)
    const power=Math.min(1,(x-start)/(.16*w)+.23)
    g.globalAlpha=power
    for(let j=left;j<right&&j<w;j++){
      const u=(j-left+.5)/(right-left)
      const a=Math.sin(Math.PI*(u-.5))*.87+.16*u
      const px=Math.max(0,Math.min(w-1,x+pitch*(a+.34)))
      g.drawImage(temp,px,0,1,h,j,0,1,h)
    }
    const tone=g.createLinearGradient(left,0,right,0)
    for(const [p,c] of [[0,'#090c28bd'],[.11,'#05071b71'],[.5,'#21122b11'],[.85,'#ffd5bd27'],[.97,'#ffeac25a'],[1,'#26123738']])tone.addColorStop(p,c)
    g.fillStyle=tone;g.fillRect(left,0,right-left,h)
  }
  return frame
}
function bake(spec,width,height){
  const o=pigment(spec)
  const w=Math.round(width),h=Math.round(height)
  const isScene=camera[spec.form]&&!o.lift
  const finishCut=spec.finish&&o.shape
  if(finishCut)delete o.shape
  // Crop the wide painted camera. Never stretch a cloud into a portrait.
  let target
  if(isScene&&!o.shape){
    const a=Math.max(w,Math.round(h*1.6)),b=Math.round(a*.625)
    const view=P.bake({...o,width:a,height:b})
    target=surface(w,h)
    target.getContext('2d').drawImage(view,Math.round((w-a)*(spec.fx??.5)),Math.round((h-b)*(spec.fy??.5)))
  }else target=P.bake({...o,width:w,height:h})
  if(spec.finish==='fluted')target=flutes(target,spec.split)
  if(finishCut){
    const g=target.getContext('2d');g.save();g.globalCompositeOperation='destination-in'
    g.drawImage(P.mask(finishCut,w,h,spec.seed),0,0);g.restore()
  }
  return target
}
// The same ramp lights a panel, its rim, the thumb and the small pool
// behind a selection. Only their coverage changes.
function materials(spec,light){
  const {ramp:r,ground}=info(spec)
  const day=light??(ground==='light')
  const low=r[1],high=r[5],mid=r[3]
  const base=day?mix('#fffdf9',r[4],.103):mix('#111217',low,.21)
  const tone=day?mix('#12131a',low,.45):mix('#fffcf6',r[6],.32)
  const colour=day?mix(mid,low,.28):mix(high,r[4],.35)
  const button=day?mix('#fffdf8',r[4],.45):mix('#fffcf7',high,.77)
  const bright=mix(button,'#ffffff',.45),shade=mix(button,mid,.27)
  const rim=day?mix(low,high,.31):mix(r[4],high,.35)
  const panel=day?mix(base,mid,.104):mix(base,r[3],.14)
  const ink=mix('#11141a',low,.24)
  const tint=day?mix(r[2],r[3],.55):mix(high,r[4],.35)
  const alpha=(hex,a)=>hex+Math.round(a*255).toString(16).padStart(2,'0')
  return {base,tone,colour,ink,tint,mid,button,high:bright,shade,rim,panel,day,
    face:'radial-gradient(ellipse at 34% 0%,'+bright+', transparent 77%),linear-gradient(137deg,'+button+','+shade+')',
    edge:'linear-gradient(127deg,'+rim+','+alpha(colour,.47)+' 30%,'+alpha(mid,.23)+' 57%,'+alpha(rim,.89)+' 89%,'+bright+')',
    wash:'radial-gradient(ellipse closest-side,'+alpha(tint,day?.27:.25)+','+alpha(tint,.124)+' 46%,'+alpha(tint,0)+')',
    sheet:'radial-gradient(ellipse at 83% 112%,'+panel+', '+base+' 80%)'}
}
function properties(s,day){
  const m=materials(s,day)
  return Object.entries(m).filter(([k])=>k!=='day').map(([k,v])=>'--'+k+':'+v).join(';')
}
function recolour(spec,hue,vibe=spec.vibe){
  const out={...spec,hue:turn(Math.round(hue)),vibe}
  if(spec.tones){
    const [a,b]=behaviour[spec.vibe.split('+')[0]]
    const [sat,lift]=behaviour[vibe.split('+')[0]]
    out.tones=spec.tones.map(c=>{
      const [l,k,h]=P.lch(c)
      return P.mapped(Math.min(.995,Math.max(.06,l+lift-b)),k*sat/a,h+out.hue-spec.hue)
    })
  }
  return out
}
const editions={classic:'Classic',fable:'Fable',neon:'Neon'}
function edition(s){
  const key=s.form
  return camera[key]?'paint':key==='pane'?'fable':['glass','lens','veil'].includes(key)?'neon':s.edition||'classic'
}
window.Lab={recolour,editions,edition,vibes,forms,keys,optics,lifts,camera,cuts,cutDefaults,stocks,bank,title,
  presets,wall,shapes,skySet,behaviour,info,mix,turn,cut,recipe,scene,variant,pigment,
  bake,flutes,surface,materials,properties}
})()

