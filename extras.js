/* Extra named recipes used by the product cards and small uses. */
(() => {
const L=Lab, p=L.presets
Object.assign(p,{
  evening:{...p.lead,fy:.45},
  morningGlass:{...p.morningFog,finish:'fluted',fy:.48},
  frosted:{...p.shield,tones:['#09261e','#0c372b','#11513d','#236448','#439778','#b0dfbf','#fbf4c6']},
  bowlLight:{...p.bloom,tones:['#712521','#a53836','#bd4726','#ed9150','#b45283','#8062a0','#ffe6ba']},
  bowlDark:{...p.bloom,tones:['#a85849','#ce6940','#ea8061','#f4aa73','#ee86a8','#a298eb','#fff6d4']},
  hot:{...p.plum,tones:['#221410','#402217','#64351a','#ad653e','#ea9655','#fbc795','#ffe7bf']},
  mint:{...p.olive,tones:['#0c251f','#154633','#266647','#32835e','#57a783','#94cfa3','#e1f4cd']},
  cash:{...p.bank,tones:['#0b342e','#0e4039','#13544a','#1c6b59','#499278','#8fceab','#d0eecb']},
  cashDay:{...p.bank,ground:'light',tones:['#16443e','#40785f','#649b80','#8dc7ae','#b6e2c5','#caf2df','#effdf8']},
  keyRim:{...p.tide,edgeInset:.016,vibe:'night',hue:267,tones:['#131a36','#171f3f','#1d2a50','#35467a','#717fb1','#968e90','#efca83']},
  keyRimDay:{...p.tide,edgeInset:.016,vibe:'cosy',hue:67,ground:'light',tones:['#9a5c34','#bd8751','#c88d50','#e7b578','#fad18a','#ffeaac','#fff9e9']},
  seaFloor:{...p.aqua,tones:['#061933','#0e2940','#114650','#176269','#268387','#67aba0','#c6dab3']},
  print:{...p.glacier,tones:['#101d32','#162847','#24466b','#37699b','#5f9dbd','#a3c4e0','#e4f2ff']},
  glassDay:{...p.shield,ground:'light',tones:['#145040','#31684e','#517f65','#6ca98b','#badbca','#d8e8de','#f0f8f2']},
  dotsDay:{...p.field,tones:['#b76315','#d18310','#e29f12','#fabe2a','#ffdd6e','#ffec9e','#fff6d7']},
  passage:{...p.orbit,arc:{run:.16,radius:1.35,top:.526},vibe:'night',hue:229,tones:['#0e1c28','#142d40','#254967','#367fa0','#78bad9','#d8f2fa','#ffe5bc']},
  poster:{...p.rose,tones:['#812a2a','#ac4a30','#ca5432','#e4793d','#ed8950','#ffb769','#ffda94']},
  noon:{...p.wind,hue:231,tones:['#1f435e','#396e98','#4895c4','#62acd5','#68bae3','#a1d3ee','#c2e4f8']},
  airDay: L.cut(p.morning,'horizon',{feather:3.1,dissolve:.2}),
  airNight: L.cut(p.sunset,'horizon',{feather:3.1,dissolve:.2}),
  route:L.cut(p.sunset,'path',{d:'M777.2 -121.2L752.2 -82.3L727.2 -43.1L702.2 -4L648.2 35.2L581.2 73.9L526.2 112.1L506.2 158.3L507.2 197.4L519.2 235.3L542.2 272.2L568.2 309L571.2 345.4L550.2 381.7L504.2 417.9L452.2 454L396.2 490.2L363.2 526.5L330.2 563.1L297.2 599.9',stroke:66,viewBox:[0,0,720,492],fit:'stretch',feather:0}),
  voyage:{...p.cloud,piece:3},
  roseCloud:{...p.storm,piece:3,vibe:'cosy',hue:311,stock:'afterglow',tones:['#293765','#4d5080','#71669c','#c27e97','#e98b88','#ffce9e','#fff1bb']},
  trail:{...p.steam,piece:2},
  trailEvening:{...p.steam,stock:'daybreak',piece:2,hue:282},
  curl:{...p.steam,piece:0},
  curlEvening:{...p.steam,stock:'last-light',hue:34,piece:0},
  reserve:L.cut({...p.money,stock:'jade'},'arc',{start:-90,band:6.8,sweep:270,cap:'round',feather:0,inset:3}),
  lower:L.cut(p.aqua,'horizon',{feather:.1}),
  tick:L.cut(p.olive,'ribbon',{feather:.25,depth:4}),
  journal:L.cut({...p.rose,tones:['#953018','#b33124','#cd4f28','#f0873a','#ffb565','#ffc799','#fff4c4']},'path',{d:'M50 88C25 69 9 55 9 35A22 22 0 0 1 50 24A22 22 0 0 1 91 35C91 55 75 69 50 88Z',viewBox:[0,0,100,100],feather:0}),
  swatch:L.cut({...p.rose,stock:'terracotta',hue:35},'swash',{feather:0}),
  room:L.cut(p.wall,'spill',{feather:6,dissolve:.1}),
  roomNight:L.cut(L.scene('walnut'),'spill',{feather:3.25,dissolve:.08}),
  nightCloud:L.cut(p.sunset,'cloud',{feather:3,dissolve:.25}),
  dayCloud:L.cut(p.morning,'cloud',{feather:3,dissolve:.25}),
  inkFog:L.cut(p.sunset,'mist',{feather:1.5}),
  paleFog:L.cut(p.morningFog,'mist',{feather:1.5}),
  moonMap:L.cut(p.summer,'circle',{inset:0,feather:0}),
  wave:L.cut(p.aqua,'blob',{feather:1.4})
})
p.serving=L.cut(p.honey,'circle',{inset:4,feather:3.6})
p.vapour=L.cut(p.curl,'swash',{feather:2})
p.vapourDusk=L.cut(p.curlEvening,'swash',{feather:2})
p.pocketDawn=L.cut(p.bay,'blob',{feather:7})
p.pocketDusk=L.cut(p.honey,'blob',{feather:7})
p.journalFill={...p.journal,shape:undefined}
p.routeDay={...p.lake,shape:p.route.shape}
})()
