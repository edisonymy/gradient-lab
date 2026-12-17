/* Paint. Standalone offline renderer. */
(()=>{
'use strict';
const newCanvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
const TAU=Math.PI*2,{sin,cos,abs}=Math, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function dice(s){
 let a=2166136261;
 for(let c of s)a=Math.imul(a^c.charCodeAt(0),16777619);
 return (lo=0,hi=1)=>{
  let z=a+=0x6D2B79F5;
  z=Math.imul(z^z>>>15,z|1); z^=z+Math.imul(z^z>>>7,z|61);
  return lo+(hi-lo)*((z^z>>>14)>>>0)/4294967296;
 }
}
const themes={
 c:[
 ['Daybreak','202d50 334269 525b8a 807ca0 b191a5 e9b4ab fff0cc'],
 ['High summer','274678 385699 3579cc 67b0e4 b0d9f0 e6f6fb fffcc4'],
 ['Afterglow','222151 433b79 7d668c b48996 eead93 ffd197 fffed0'],
 ['Winter air','102c55 164574 25639c 528cca 87b7e2 cce4ff fff8e3'],
 ['Last light','253049 3a435e 655e78 9d7880 e19a73 ffc77e fff6c4'],
 ['Rain clearing','153358 254e77 437ea4 77accc b4d6e4 e9f0eb ffffe8'],
 ['Blue hour','101637 202751 364478 56649f 917fa8 e99ca1 ffe2bb'],
 ['Sea mist','354b6b 466783 5a879c 82aab5 a8cdd0 deece8 fffcec']
 ],l:[
 ['Linden','081e32 083336 10543e 248134 58b74a a7de6c f1ffce'],
 ['October','281930 592136 8b3732 c04a29 e37d35 facb63 fff4c7'],
 ['Bay','0c263a 0d454f 206865 459992 90c7b1 c4e7cb f4fff0'],
 ['Ginkgo','352736 684336 a76c25 c3873b dcb761 eedd99 fffbda'],
 ['Rosewood','231a36 502654 964163 df7275 f9a985 ffdcb2 fff9e6'],
 ['Tea','172a2a 344c38 718447 aeb866 e8d784 ffe6a6 fff5d1'],
 ['Moon garden','0c1427 182440 223f58 345c73 61838d 9dbebc f3ebd4'],
 ['Willow','23353d 345252 688a79 97af94 bbd0b2 d8e3cc fff8e6']
 ],w:[
 ['Clay','694744 946960 b98b77 d9a68b eac1a1 f7d9b4 fff0d5'],
 ['Sage','39372f 65634d 908868 b6a37e dfc18f f4dbab fff4dc'],
 ['Walnut','1d1523 38202b 5c3130 975036 c27846 edac64 ffd998'],
 ['Plaster','776258 9d8172 b89f8f d3bca6 e6d2b5 f7e4c4 fff7e7'],
 ['Linen','64554c 856f5e a59682 c1b29a e1cfad f2dfbf fff6df'],
 ['Lamplight','38232a 62413d 875a46 ae7651 cf9868 e9b884 ffdca9'],
 ['Deep green','101e21 243b37 424e3c 666b47 9f8954 d4b87f fbe1ad'],
 ['Ink blue','101727 1c2a40 394053 6c5860 b58469 e5aa75 ffdfa6']
 ]
};
const defaults={abstraction:50,zoom:25,detail:90,presence:94,soft:14};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function make(seed,settings={}){
 const {abstraction,zoom,detail,presence,soft}={...defaults,...settings};
 const kind=seed[0], [name,hex]=settings.colours||themes[kind][+seed[1]],stops=hex.split(' ').map(c=>c.match(/../g).map(x=>parseInt(x,16)));
 const r=dice(seed),mirror=r()<.5, sun=r(.08,.45),wind=r(.6,1.2),fog=r(.06,.17);
 const z=zoom/100,d=detail/100;
 function color(v,a=1){
  let t=clamp(.58+(v-.58)*(.12+.92*presence/100))*5.9999,i=t|0;
  let [red,g,b]=mix(stops[i],stops[i+1],t-i);
  return 'rgba('+Math.round(red)+','+Math.round(g)+','+Math.round(b)+','+a+')'
 }
 const rgb=stops.flat().map(x=>x/255),contrast=.12+.92*presence/100;
 const white=clamp(.58+.42*contrast)*5.9999;
 const paper=mix(stops[white|0],stops[(white|0)+1],white%1).map(x=>x/255);
 const world={rgb,contrast,paper,seed,name,kind,r,mirror,sun,wind,fog,z,d,color,soft,settings,
              abstract:kind==='c'?clamp(abstraction/100):0};
 world.draw=kind==='c'?clouds(world):kind==='l'?leaves(world):walls(world);
 return world;
}
// A view along a layer of cloud. Down the page is toward the camera
// for the cloud sea, away from it when the cloud ceiling is overhead.
// The open-air colours go from zenith to grazing light.
const skies=[
 '467ac2 4f7bb9 696ca9 844f7b f9bea6',
 '1486d9 3ca7ed 94d6f7 bbdaef f3efe5',
 '171f54 423674 764586 aa637b f5b36f',
 '124b8c 236db1 4187c0 75a9d9 bbcde2',
 '163e78 254f97 355d9c 545e95 ff9449',
 '086db5 1e95cf 58b5e5 9fd8ef e2f4ef',
 '0a153c 142e65 345099 866da5 f09193',
 '21618a 4286a3 71adbe a3ced7 f1e9d9'
];
function clouds(world){
 const {seed,sun}=world, id=+seed[1], r=dice('air'+seed);
 const day=[1,3,5,7].includes(id), ceiling=id===0&&r()<.78, dir=ceiling?-1:1;
 // Pick a viewpoint independently of the palette. Seeding the sky, its
 // structure and its brushwork separately keeps adjustments repeatable.
 const plan=dice('viewpoint'+seed);
 const light=143+(sun-.08)*3510;
 const horizon=plan(day?435:257,day?798:729);
 const lean=plan(-.109,.109);
 const sunY=clamp(horizon-dir*(day?plan(108,391):plan(-43,99))+(light-800)*lean,76,871);
 const formation=Math.floor(plan(0,4));
 const bend=plan(-1.4,1.4), rise=plan(.6,1.35);
 const weave=dice('pigment'+seed);
 const axis=(weave()<.5?-1:1)*weave(.45,1.97);
 const curl=weave(.67,1.29),twist=weave(0,TAU);
 const air=world.settings.air||skies[id].split(' ').flatMap(s=>s.match(/../g).map(v=>parseInt(v,16)/255));
 // The depth of the blue below the ceiling varies with moisture.
 if(ceiling){
  const vapor=(world.fog-.111)*8.2;
  for(let i=0;i<4;i++){
   air[3*i]+=vapor*.114;
   air[3*i+1]-=vapor*.067;
   air[3*i+2]-=vapor*.046;
  }
 }
 // The ramps have different spacing. Match the depth of the cooler
 // pigments and the warm side of the broken edges in each one.
 const [shine,bodyKey,rimKey,airKey]=world.settings.keys||[
  [.13,.143,.154,.192], [.04,.384,.179,.155], [.92,.156,.137,0],
  [.17,.305,.194,0],    [.86,.178,.269,.146],  [.12,.364,.204,.079],
  [.27,.164,.164,0],    [.08,.324,.22,0]
 ][id];
 const diffusion=r(.5,1.3);
 Object.assign(world,{id,light,horizon,dir,lean,day,air,sunY,shine,diffusion,flow:r(0,TAU),
                      formation,bend,rise,axis,curl,twist,bodyKey,rimKey,airKey});
 // Reserve the same share of quiet air when the light bends. Measure
 // the folded field across the crop, including changes of direction
 // and the position of the source, before laying in the larger shapes.
 const C=cos(axis),S=sin(axis),{flow}=world;
 const shear=v=>bend*171*(sin(v*.0053+flow)-sin(flow));
 const wave=u=>curl*(211*(sin(u*.0047+twist)-sin(twist))+
                        39*(sin(u*.0091-twist)+sin(twist)));
 const along=(x,y)=>(x-light)*C+(y-sunY)*S;
 const across=(x,y)=>(y-sunY)*C-(x-light)*S;
 world.fold={C,S,along,across,shear,wave};
 const span=dir===1?horizon:1000-horizon;
 const opening=clamp(span*.00102-(day?.265:.075),.19,.56);
 const eddy=(u,v)=>136*(sin(.004*u+twist+.83*sin(.0047*v+flow))-sin(twist+.83*sin(flow)));
 world.fold.eddy=eddy;
 const sample=[];
 for(let y=100;y<=900;y+=50)for(let x=150;x<=1450;x+=50){
  const v=across(x,y),u=along(x,y)+shear(v),p=v+wave(u);
  sample.push(p+eddy(u,p));
 }
 sample.sort((a,b)=>a-b);
 const gap=Math.round(opening*(sample.length-1));
 const last=sample.length-1-gap;
 let ix=Math.floor(weave()*(last+1));
 // Let the light catch one side of the opening instead of leaving
 // a bare point of light in the middle of a smooth patch.
 if(sample[ix]<50&&sample[ix+gap]>-50){
  const cut=sample.findIndex(v=>v>=0);
  const left=clamp(cut-gap-12,0,last),right=clamp(cut+12,0,last);
  ix=abs(sample[left+gap]+50)<abs(sample[right]-50)?left:right;
 }
 world.channel=[ix<32&&sample[ix]<0?-2900:sample[ix],
                last-ix<32&&sample[ix+gap]>0?2900:sample[ix+gap]];
 return (g,t)=>skyFallback(g,world,t);
}
const skyStride=24;
function skyData(world){
 const {id,dir,horizon,light,lean,day,seed,flow,formation,bend,rise,axis,curl,twist,sunY}=world;
 // The shader thins the smallest branches without changing the seed.
 const r=dice('layers'+seed);
 let data=new Float32Array(world.scratch||skyStride*57344);
 const depth=dir===1?1000-horizon:horizon;
 const range=day?.138:.072;
 let count=0,brush;
 // Fold the marks into a second arrangement. Each family follows a
 // curve through the light. Keep its own small edges together along it.
 const scatter=dice('paper'+seed);
 const drift=dice('filaments'+seed);
 let family=null,loose=true;
 const {C,S,along,across,wave,shear,eddy}=world.fold;
 function tangent(u,v){
  const slope=curl*(.9917*cos(u*.0047+twist)+.3549*cos(u*.0091-twist));
  return axis-Math.atan2(slope,1+slope*bend*.9063*cos(v*.0053+flow));
 }
 const rake=scatter(-.05,.05);
 // Keep every visible rest centre inside the print and every bleed
 // centre outside, including during a drag. Reflect at the edges of
 // the normal crop, so a change of zoom is still a continuous zoom.
 const magnification=.88+defaults.zoom*.0113;
 function contain(from,to,half){
  const edge=half/magnification;
  const v=from-half;
  if(abs(v)>=edge)return from;
  const period=4*edge;
  return half+edge-abs(((to-half+edge)%period+period)%period-2*edge);
 }
 function site(x,y,q,phase,h=0){
  const lane=twist+Math.sqrt(q)*31+phase*.78;
  const xx=x+147*sin(lane*.86+y*.006)+scatter(-101,101);
  const yy=500+357*sin(lane+xx*.0028)+scatter(-109,109);
  const side=across(xx,yy),u=along(xx,yy)+shear(side),v=side+wave(u);
  // Pull full masses to the darker side of the fold. The filaments
  // and high, thin patches stay in the luminous gaps between them.
  const split=scatter(-1,1),splay=sin(phase+31*q+split*.36);
  const turn=(.41*split+.75*splay);
  const bank=v+eddy(u,v)+turn*(84*sin(u*.004+flow)+101*cos(u*.0073-twist));
  const a=bank-world.channel[0], b=world.channel[1]-bank;
  const exposed=Math.min(a,b)+Math.min(h*.77,162);
  const depth=loose?0:.78+.22*smooth(4,36,h);
  const pull=(exposed+Math.hypot(exposed,87))*.48*depth;
  const sheet=v+(a<b?-pull:pull);
  const gap=97*sin(.0134*sheet+.95*sin(.0054*u+twist)+turn)+24*sin(.03*sheet+phase);
  return {x,y,u,v:sheet-gap,split,splay,tint:scatter(-.106,.106)};
 }
 // Each dab inherits the wind and the larger motion of its bank. The
 // smallest ones have their own shorter period and a softer wake.
 function mark(x,y,a,b,slope,shade,cap,alpha,hard,phase,q,flick,skew=0){
  if(x< -190-a*1.6||x>1790+a*1.6||y< -160-b*1.7||y>1160+b*1.7)return;
  if((count+1)*skyStride>data.length){
   const larger=new Float32Array(data.length*2);larger.set(data);data=larger;
  }
  let j=count*skyStride;
  data[j++]=x;data[j++]=y;data[j++]=a;data[j++]=b;
  data[j++]=slope;data[j++]=skew;data[j++]=shade;data[j++]=cap;
  data[j++]=alpha;data[j++]=hard;data[j++]=phase;data[j++]=q;
  data[j++]=brush(0,TAU);data[j++]=brush();data[j++]=brush();data[j++]=flick;
  const f=family||site(x,y,q,phase,b);
  const u=x-f.x,v=y-f.y;
  const slip=(u+1.14*v*f.split)*1.36+scatter(-1,1)*(1+flick*3+a*.16);
  const cross=v*.38+u*.155*f.split+scatter(-1,1)*(1+flick*2+b*.14);
  const offset=f.splay*155*(sin((f.u+slip)*.006-twist)-sin(f.u*.006-twist));
  const V=f.v+cross+offset-wave(f.u+slip),U=f.u+slip-shear(V);
  const X=contain(x,light+C*U-S*V,800);
  const Y=contain(y,sunY+S*U+C*V,500);
  const side=across(X,Y),A=along(X,Y)+shear(side),B=side+wave(A);
  const knot=.096*sin(A*.006+B*.009+twist)+.11*cos(B*.014+phase);
  const filament=smooth(1.73,4.2,a/b);
  const divergence=.78-.57*filament;
  const crosswind=sin(A*.0042-B*.0057+twist)*cos(B*.0027+flow);
  const angle=tangent(A,side)+rake+knot+f.splay*divergence*cos(A*.006-twist)+.62*crosswind+scatter(-.077,.077);
  // Turn the illuminated edge through one continuous arc. Choosing the
  // arc at rest avoids a half-turn flip if a mark crosses the source.
  const dx=light-X,dy=sunY-Y,cs=cos(angle),sn=sin(angle);
  const faceX=.2*(dx*cs+dy*sn)-.144*A;
  const faceY=dir*(.2*(dy*cs-dx*sn)-.8*(B+91*f.splay*sin(A*.006+twist)));
  const start=clamp((light-x)*.00133,-.97,.97);
  const arc=Math.atan2(start*faceY+.83*faceX,start*faceX-.83*faceY);
  data[j++]=X;data[j++]=Y;data[j++]=angle;data[j++]=arc;
  data[j++]=f.tint+scatter(-.043,.043);data[j++]=loose?1:0;
  data[j++]=f.split;data[j]=f.splay;
  count++;
 }
 function mass(x,y,a,b,slope,base,cap,opacity,hard,phase,q,mode=0){
  brush=dice(seed+'m'+x+':'+y);
  const f=brush,side=(light-x)/780, leanTop=f(-.26,.26)+side*.14;
  const width=mode===1?.28:.87;
  const parts=mode===1?7:mode===2?8:11;
  const level=mode===1?2:3;
  function puff(X,Y,A,B,layer,value,lit,fade){
   const n=(level-layer)/level;
   const softness=clamp(hard+.21*n+f(-.11,.12));
   const tilt=slope+f(-.17,.17)*width*Math.min(1,B/A);
   mark(X,Y,A,B,tilt,value,lit,fade,softness,phase,q,n,leanTop*f(.6,1.3));
   if(!layer)return;
   const num=n===0?parts:Math.round(f(1.68,5.04));
   for(let i=0;i<num;i++){
    let u=(i+f(.04,.96))/num;
    const angle=(u-.5)*f(2.9,3.95),dx=sin(angle),dy=cos(angle);
    const dist=f(.55,1.04)+(layer===1&&f()<.2?f(.05,.35):0);
    const m=layer===level?f(.22,.465):f(.19,.43);
    const w=A*m, h=Math.min(w*f(.84,1.09),B*m*f(.84,1.35));
    const offset=dx*A*dist+leanTop*dy*B*dist;
    const top=dy*B*dist;
    const facing=clamp(.45+.35*dy+.44*dx*side+f(-.43,.19));
    const v=value+(lit-value)*clamp(.083*dy+.15*facing+f(-.15,.13),-.14,.37);
    const l=lit+f(-.13,.12)-.12*(1-facing);
    if(w<1.1||h<.48)continue;
    const parent=family;
    if(layer===level&&mode!==1){
     // Divide a crown into short runs. Turn an entire run, including
     // its smallest fragments, onto the neighbouring fold.
     const scale=Math.min(182,A);
     const split=drift(-1,1);
     const shift=scale*(.32*sin(2.7*angle+3*parent.split)+.34*split);
     family={...parent,split,u:parent.u+shift*1.6,
             v:parent.v+shift*.55,splay:parent.splay+.21*split};
    }
    puff(X+offset,Y+offset*slope-top*dir,w,h,layer-1,v,Math.max(v,l),fade*f(.6,1.05));
    family=parent;
   }
  }
  const start=count;
  family=site(x,y,q,phase,b);
  puff(x,y,a,b,level,base,cap,opacity);
  if(world.pieces&&mode!==1&&count>start+6)
   world.pieces.push({kind:'cloud',start,end:count,score:a*b*opacity/(1+Math.abs(a/b-1.65)*.5)});
  family=null;
 }
 // Thin streaks have the same vanishing line as the sea of cloud.
 const wisps=dice('wisps'+seed);
 const veils=id===3?22:day?38:24;
 for(let i=0;i<veils;i++){
  const f=wisps,v=f()**2.4, x=f(-60,1680),y=horizon+(x-800)*lean-dir*(34+v*469);
  const a=f(43,248)*(.74+.59*v), b=Math.max(3.6,f(1.62,11.52)*(.71+v),a*.026);
  const lit=1-clamp(abs(x-light)/970);
  const base=(day?.7:.4)+lit*.23-v*.08+f(-.09,.1);
  const slope=lean+dir*((800-x)*v*.00041+f(-.069,.069))+(id===0?.097:0);
  const weight=f(.14,.57)*(1-v*.31),phase=flow+v;
  const first=count;
  mass(x,y,a,b,slope,base,base+.42,weight*.36,.44,phase,.2+.26*v,1);
  brush=f;
  const steps=Math.floor(f(27.36,77.52));
  const wave=f(-1,1);
  family=site(x,y,.2+.26*v,phase);
  for(let j=0;j<steps;j++){
   const u=f(-1.21,1.21),h=b*f(.084,.58);
   const X=x+a*u, Y=y+(X-x)*slope+dir*b*(wave*sin(u*4)+f(-1.2,.9));
   const l=f(-.07,.28);
   mark(X,Y,h*f(1.3,5),h,slope,base+l,base+l+.37,weight*f(.28,1.21),.76,phase,.2+.26*v,.79);
   if(j%2==0)mark(X+h*3,Y-h*dir*1.7,h*.56,h*.42,slope,base+.28,1.,weight,.86,phase,.2+.26*v,1);
  }
  if(world.pieces&&count>first+10)world.pieces.push({kind:'mist',start:first,end:count,score:b*weight});
  family=null;
 }
 // A few isolated grains carried away from the sunlit streamers.
 const fragments=dice('high ice'+seed);
 brush=fragments;
 for(let i=0;i<(id===0?630:day?360:258);i++){
  const x=fragments(-10,1610),distance=fragments()**1.76*(dir<0?562:339);
  const y=horizon+(x-800)*lean-dir*(15+distance);
  const gap=clamp(1-abs(x-light)*.00097);
  const a=fragments(.67,2.37);
  const power=fragments(.11,.44)*(dir<0?1:.62+gap*.31);
  mark(x,y,a*fragments(1.1,2.3),a*.79,lean,.8+.19*gap,1,power,.91,flow+distance*.003,.17+distance*.0005,.88);
 }
 // A few nearby folds turn up out of the sea. Their shaded bodies run
 // together. Only the parts which have risen above the next fold see
 // direct light. Give each fold a different sweep through the frame.
 loose=false;
 const roll=dice('roll'+seed), side=light>800?-1:1;
 const nearSide=roll()<.78?side:-side;
 const high=id===1||id===2;
 const banks=1+((formation+id)%3);
 const landings=[];
 for(let i=0;i<banks;i++){
  const side=i%2?-nearSide:nearSide;
  const u=banks===1?.62:i/(banks-1);
  const reach=roll(.37,1.08);
  const bend=roll(-.18,.52);
  const rise=high?roll(.09,.28):roll(.04,.19);
  const q=roll(.16,.33)+u*.56, imageDepth=q*depth;
  const phase=flow+roll(-1.2,1.2)+u*2;
  const plan=[];
  const step=roll(.07,.15);
  for(let k=0;k<1.09;k+=step*roll(.47,1.66)){
   const x=800+side*(942-1600*reach*k);
   const gap=clamp(abs(x-light)/860);
   const lift=depth*(rise*(1-k)**2+bend*k*(1-k));
   const h=((id===4?61:47)+u*(id===4?172:129))*roll(.62,1.33)*(1.24-.66*k);
   const peak=clamp(.52+.35*sin(k*9+phase)+roll(-.32,.32));
   const y=horizon+(x-800)*lean+dir*(imageDepth-lift+h*(.98-.6*peak));
   const slope=id===1?lean+.095:id===0?lean-.059*side:lean-(.071+.12*u)*side*dir;
   const heat=clamp(.96-.57*gap+.16*peak-.26*u);
   const value=(day?.31:.113)+.17*heat+.072*(1-u)+roll(-.064,.056);
   plan.push({x,y,w:h*roll(1.12,2.31),h,slope,heat,value,peak});
  }
  landings.push({plan,phase,q,u,side});
 }
 function bank({plan,phase,q,u,side}){
  for(let {x,y,w,h,slope,heat,value,peak} of plan){
   const l=day?.99:id===0?.43+.36*heat:id===4?.48+.53*heat+.12*peak:.23+.705*heat+.19*peak;
   mass(x,y,w,h,slope,value,l,.93,.66,phase,q,2);
  }
  for(let {x,y,w,h,slope,heat,value,peak} of plan){
   if(peak<.4)continue;
   const cap=day?1.03:id===0?.55+.28*heat:.64+.46*heat;
   const base=high?value+(.21+.18*peak)*heat:value-.055;
   if(id===2&&q<.3){
    mass(x-.18*w*side,y-(.39+.38*peak)*h,.94*w,(.21+.31*peak)*h,
      slope,base-.042,cap,.73,.77,phase,q,2);
   }else mass(x-.21*w*side,y-(.43+.21*peak)*dir*h,.66*w,(.39+.23*peak)*h,slope,base,cap,.87,.78,phase,q,2);
  }
 }
 // High summer has a second sheet of cloud high above the sea. Shear
 // peels small streamers from its upwind face. Long, transparent strokes
 // trail away from the illuminated heads in the direction of the light.
 function sheet(x0,y0,span,depth,steep,phase,q,base){
  const f=dice(seed+'cloud sheet'+x0);
  const clumps=[];
  // Thin, long sheets should still read as overlapping scraps of
  // vapour. Gather their tips in swells of uneven height and spacing.
  const thin=q<.3?smooth(4.55,7.4,span/depth):0;
  span+=thin*(3.61*depth-span);
  const gather=dice('sheet edge'+seed+x0);
  const pitch=gather(4.6,9.7),peak=gather(0,TAU);
  for(let s=-1;s<=1;s+=f(.053,.18)){
   const u=s+thin*.61*(sin(s*pitch+peak)-sin(peak))/pitch;
   const weight=Math.sqrt(1-s*s);
   const x=x0+u*span, wave=depth*(.24*sin(u*4+phase)+.15*sin(u*8+phase)+
    thin*(.36*cos(s*4.2+peak)+.2*sin(s*7.8+phase)+gather(-.21,.26)));
   const y=y0+steep*(x-x0)+wave+f(-.17,.17)*depth*weight;
   const h=depth*weight*f(.39,1)*(1+thin*(.15-.41*cos(s*pitch+peak)));
   if(h<3)continue;
   clumps.push({x,y,h,exposure:f(.39,1)});
  }
  for(let {x,y,h,exposure} of clumps)
   mass(x,y+h*.52,h*1.24,h*1.15,steep,base+exposure*.12,.97,.94,.63,phase,q,2);
  for(let {x,y,h,exposure} of clumps){
   brush=f;
   const glory=base+.46*exposure;
   const bursts=Math.round(f(6.54,17.44));
   for(let i=0;i<bursts;i++){
    const u=f(-.41,1.46),a=h*f(.51,2.37);
    const slope=steep+.19+f(-.21,.21);
    const along=f(-.8,.76)*h+a*.78;
    const v=glory-u*.21+f(-.19,.34);
    mark(x+along,y+u*h+slope*along,a*.79,h*f(.052,.41),slope,v,v+.28,
         f(.08,.36),f(.16,.81),phase,q,.42);
   }
  }
  for(let {x,y,h,exposure} of clumps){
   const rise=h*f(.48,1.37);
   mass(x,y-rise*.7,1.15*h,h*.43,steep,base+.206+.35*exposure,1.1,.87,.82,phase,q,1);
   if(exposure>.66)mass(x+h*.36,y-rise*.41,h*.42,h*.84,steep,base+.33,.98,.87,.7,phase,q,1);
   brush=f;
   for(let i=0;i<24;i++){
    const u=f(-1,1.36)*h,v=h*f(.012,.081);
    const top=y-rise*.91+u*steep+f(-.44,.25)*h;
    mark(x+u,top,v*f(1,3.1),v,steep,.71+.27*exposure,1.1,f(.35,.87),.91,phase,q,.85);
   }
  }
  // Light coming through a thin spot in the sheet picks out short
  // broken fibres downwind of a few of the brighter heads.
  for(let {x,y,h,exposure} of clumps){
   if(exposure<.56)continue;
   brush=f;
   const beam=clamp(1-abs(light-x)/1350);
   const angle=steep+f(-.1,.16);
   const k=f(.48,1.13);
   for(let i=0;i<27;i++){
    const u=f(-1.2,1.2),b=f(.81,5.54);
    const dx=u*h*1.77,dy=h*f(-.21,.12)-h*k;
    const value=f(.47,.76)+beam*.23;
    mark(x+dx,y+angle*dx+dy,b*f(1.3,6.31),b,angle,value,1.12,
      f(.24,.64)*(1-.63*abs(u)),.91,phase,q,.95);
   }
  }
 }
 if(id===1){
  const breeze=dice('draught'+seed);
  const x=breeze(177,1440),y=breeze(82,horizon*.76),w=breeze(276,670),h=breeze(62,165);
  // Where a sheet floats clear of the edge of the frame, an elongated
  // wake carries its lighter paint away into the air.
  if(x+w<1600&&formation===1){
   const length=breeze(392,832);
   const rise=breeze(-.46,.58);
   const X=x+w*.48,Y=y+lean*w*.48;
   const phase=flow-.08;
   brush=breeze;
   for(let i=0;i<125;i++){
    const f=brush,u=f(),weight=1-u;
    const pos=length*u;
    const mid=Y+pos*(lean+rise*.074)+h*(rise+.55*u);
    const level=f(.38,.91);
    mark(X+pos,mid+h*f(-.68,.73),f(59,264),h*f(.02,.28),lean+f(-.042,.16),
     level,level+.31,f(.11,.39)*weight,.44,phase,.19,.57);
   }
   sheet(X+length*.73,Y+length*lean*.73+h*(rise+.36),length*.71,h*.43,lean+.093,phase,.19,.421);
  }
  if(formation!==2)sheet(x,y,Math.max(w,2.95*h),h,lean+bend*.12,flow,.19,.207);
 }
 // A column is supported by broad, cooler shoulders. Near its
 // rising tip a chain of small knobs turns toward the sun. Distance
 // changes both the apparent height and the amount of blue in shade.
 function column(x,y,width,rise,base,lightness,q,phase){
  const f=dice('tower'+seed+x);
  const side=light>x?1:-1;
  const offset=width*f(-.46,.46);
  const caps=[];
  for(let j=0;j<7;j++){
   const u=j/6,w=width*(1-.53*u)*f(.78,1.16);
   const X=x+offset*u+width*f(-.23,.23),Y=y-rise*u*.88;
   const level=base+u*.13;
   mass(X,Y,w,Math.min(w,rise*.41),lean,level,lightness,.94,.74,phase,q,2);
   caps.push([X+side*w*.48,Y-w*.25,w*f(.19,.48),level]);
  }
  for(let [X,Y,w,v] of caps){
   mass(X,Y,w,w*.87,lean,v+.09,lightness,.91,.8,phase,q,2);
  }
  mass(x,y,width*1.37,rise*.33,lean,base-.076,base+.29,.88,.38,phase,q,2);
 }
 function storm(){
  const f=dice('breeze'+seed);
  const height=horizon-world.sunY;
  column(light+f(-247,224),horizon-22,f(151,259),height*.94,.458,1.14,.28,flow+.8);
  const turn=flow+1.69,near=light<800?1:-1;
  for(let side of [-1,1]){
   const extent=f(.59,1.12),shift=f(-127,89);
   const strength=side===near?1:.53;
   const ripple=f(0,TAU);
   for(let j=0;j<6;j++){
    const u=j/5,x=light+side*(1120-760*u+f(-84,79))*extent;
    const top=horizon+shift-(.86-u*.68)*f(228,532)*strength+93*sin(ripple+u*4.4);
    const w=f(128,272)*(1-.27*u),h=f(109,209)*strength;
    const slope=lean+f(-.19,.17)-side*(.065+.078*u);
    mass(x,top+h*.61,w,h,slope,.154+.182*u,1.04,.97,.81,turn,.41,2);
    mass(x,top+h*1.46,w*1.37,h,slope,.153+.14*u,.43+.29*u,.9,.61,turn,.41,2);
   }
  }
 }
 function fair(){
  const f=dice('cotton'+seed);
  const side=light<822?1:-1,x=800+side*f(158,708);
  column(x,horizon+31,f(177,298),f(228,451)*rise,.238,1.08,.41,flow+2);
  const y=f(88,354);
  const band=f(-.073,.067);
  for(let j=0;j<4;j++){
   const x=800-side*f(-213,1023),width=f(87,294);
   const h=f(14,46),Y=y+band*(x-800)+f(-77,59);
   for(let k=0;k<6;k++){
    const v=f(-1,1);
    const lift=h*f(.19,.71)*Math.sqrt(1-v*v);
    const value=.54+f(.01,.21);
    mass(x+v*width,Y+v*width*band+f(-14,11),lift*f(1.89,4.6),lift,band,value,1.12,.73,.79,flow+.14,.26,1);
   }
  }
 }
 // Low islands partly obscure the sunward edge of the distant band.
 if(id===2||id===4){
  const f=dice('fringe'+seed);
  for(let j=0;j<5;j++){
   const x=f(-100,1700),y=horizon+lean*(x-800)+f(-32,11);
   const h=f(9,22)*(id===4?.82:1);
   const lit=clamp(1-abs(x-light)*.001);
   const span=f(76,214);
   mass(x,y,span,h,lean,.16+.42*lit,.51+.52*lit,.71,.64,flow+.2,.19);
   const pack=dice('fringe'+j+seed);
   for(let k=0;k<7;k++){
    const v=pack(-.86,.86);
    mass(x+span*v,y+span*v*lean-h*pack(-.14,1.3),span*pack(.07,.29),h*pack(.36,.99),
       lean,.19+.41*lit,.51+.52*lit,.61,.61,flow+.2,.17,1);
   }
  }
 }
 // A snag of vapour torn from the surface by a rising column of air.
 // Along the column, fine fragments break away from larger soft tufts.
 function scud(x,y,dx,dy,size,q,f){
  const phase=flow+q*2.6;
  const bend=f(-.43,.39);
  for(let j=0;j<19;j++){
   const u=(j+f(.02,.98))/19;
   const a=size*f(.41,.98)*(1-u*.73);
   const X=x+dx*u+size*(sin(u*8+phase)*.46+bend*u*(1-u)*4);
   const Y=y+dy*u+size*f(-.34,.34);
   const lit=clamp(1-abs(X-light)*.0013);
   const base=.28+.26*lit+.27*u+f(-.13,.11);
   mass(X,Y,a*1.35,a*.79,lean-.2*Math.sign(dx),base,.85+.14*lit,
     f(.27,.66)*(1-u*.69),.31,phase,q,1);
   brush=f;
   for(let k=0;k<16;k++){
    const v=f(-1.3,1.3);
    const w=a*f(.019,.21);
    mark(X+v*a,Y+a*f(-1.2,.94),w*1.16,w,lean,base+.12,.99,
      f(.19,.56)*(1-u*.68),.65,phase,q,.77);
   }
  }
 }
 const rows=14, relief=r(.68,1.19),ridgeline=r(0,TAU);
 for(let i=0;i<rows;i++){
  const q=(i/(rows-1))**1.65;
  if(i===8&&day&&((id===3&&formation!==3)||(id===7&&formation===3)))storm();
  if(i===8&&day&&((id===7&&formation<3)||(id===3&&formation===3)||(id===5&&formation===1)))fair();
  if(id===1&&i===11&&formation!==0)sheet(800+411*bend,horizon+45,675,128*rise,lean-bend*.091,flow+1,.55,.24);
  if(id===5&&i===9){
   const pos=800+(light<790?1:-1)*(382+233*bend);
   mass(pos,horizon-97*rise,248,221*rise,lean,.334,1.03,.94,.81,flow+2,.39);
   mass(pos-119,horizon+17,262,142,lean,.226,.87,.87,.62,flow+2,.39);
  }
  for(let piece of landings)if(!piece.done&&q>piece.q){bank(piece);piece.done=true}
  if(i===12&&(id===2||id===4)&&formation!==1){
   const f=dice('current'+seed);
   const n=id===2?1:2;
   for(let j=0;j<n;j++){
    const x=f(124,1480);
    const y=horizon+lean*(x-800)+depth*f(.44,.91);
    const dx=Math.sign(light-x)*clamp(abs(light-x),232,545)*f(.59,1.11);
    scud(x,y,dx,-depth*(id===2?f(.42,.96):f(.17,.39)),f(58,112),.76,f);
   }
  }
  const scale=(28+q*295)*(id===4?1.08:.978);
  const distance=q*(depth+182);
  const phase=flow+q*2.6+r(-.5,.5),reach=r(.77,1.03);
  let x=-280;
  const vertical=r(.76,1.05);
  while(x<1910){
   const a=scale*r(.67,1.57), b=(.17+.64*Math.sqrt(q))*a*r(.56,1.07)*vertical;
   const grad=(x-light)/1000;
   const sweep=bend*.47*sin(x*.0038+flow)+.26*cos(x*.0059+q*3.21+flow);
   const height=distance+scale*(sweep+.17*sin(x*.008+phase)+.16*cos(x*.005+ridgeline)-.17*grad**2+r(-.1,.12))*relief;
   const y=horizon+lean*(x-800)+dir*height;
   const slope=lean+dir*clamp((.13*r(-1,1)-(id===4?.061:.17)*grad)*q,-.33,.33);
   const l=clamp(1-abs(grad)*1.26),v=clamp(1-height/(depth*1.34));
   const lightness=day?(id===3?.091:.18)+.39*v+.08*l:.01+.29*v+.058*l+
     (id===2?.28*l*v+.096*v**2:id===4?.105*v**3:0);
   const base=lightness+r(-range,range)-.06*q;
   const lit=day?.91:id===4?.56+.31*l-.22*q:.52+.26*l-.29*q;
   const cap=Math.max(base+.04,lit+r(-.12,.12)+.08*v);
   if(day&&id!==1&&i>4&&i<9&&r()<(id===3?.045:id===7?.088:.14)){
    let rise=(i<7?.76:1.09)*a;
    mass(x+.31*a,y-rise*.65,a*1.12,rise,slope,base-.085,1,.91,.82,phase,q);
   }
   mass(x,y,a,b,slope,base,cap,.94,.49+.21*v,phase,q);
   x+=a*r(.83,1.45)*reach;
  }
 }
 // The nearest shelf catches the last grazing light. Soft, slanted
 // strokes from its broken edge carry reflected gold into the shade.
 if(id===4&&formation!==2){
  const f=dice('shelf'+seed),side=light>800?-1:1;
  const q=.96,phase=flow+2.94;
  const slope=f(.07,.175)*-side+lean,bank=[];
  const high=f(.54,.72);
  const reach=f(.65,1.25);
  const ripple=f(-1.7,1.7);
  for(let u=0;u<reach;u+=f(.052,.11)){
   const x=800+side*(981-1600*u);
   const y=horizon+depth*(high+.11*sin(u*8+ripple)+.06*sin(u*19+ripple))+(x-800)*slope;
   const h=f(96,171),a=h*f(1.06,1.66);
   const lit=clamp(1-abs(x-light)*.00102);
   bank.push({x,y,a,h,lit});
  }
  for(let {x,y,a,h,lit} of bank)
   mass(x,y+h*.79,a,h,slope,.072+.065*lit,.63+.36*lit,.98,.74,phase,q);
  for(let {x,y,a,h,lit} of bank){
   mass(x,y+h*2.12,a*1.44,h*1.49,slope,.036+.061*lit,.23+.17*lit,.87,.34,phase,q,2);
  }
  brush=f;
  for(let {x,y,a,h,lit} of bank){
   for(let j=0;j<11;j++){
    const v=f(-.82,.86),length=f(95,277);
    const slant=side*f(.5,1.32);
    const X=x+a*v+length*.26*side,Y=y+slope*a*v+h*f(.36,2.48);
    const value=f(.09,.29)+.26*lit;
    mark(X,Y,length,f(36,91),slant,value,value+.11,
      f(.037,.136),.1,phase,q,.16);
   }
  }
 }
 return {data:data.subarray(0,count*skyStride),count,light};
}
// Canvas fallback. Build a small atlas of directional brushes from
// scratch. The silhouettes are common to all seeds. The pigments are
// sampled from the current ramp. No bitmap of a frame is needed.
let brushMasks;
const cell=42, shades=18, exposures=8, directions=4;
function smooth(a,b,x){
 const u=clamp((x-a)/(b-a));
 return u*u*(3-2*u);
}
function canvasBrushes(world){
 if(!brushMasks){
  const r=dice('edge'),n=cell*cell;
  brushMasks=[];
  for(let shape=0;shape<directions;shape++){
   const angle=shape*.435;
   const mask=new Float32Array(n*3);
   for(let j=0;j<n;j++){
    const x=((j%cell+.5)/cell-.5)*2.68,y=(((j/cell|0)+.5)/cell-.5)*2.68;
    const p=shape*3;
    const dry=.048*sin(9*x+2*y+p)*cos(7*y-p)+.029*sin(20*x-13*y)*cos(17*y+p)+r(-.047,.047);
    const face=x*sin(angle)-y*cos(angle)+dry*2;
    const value=smooth(.49,.89,face);
    const edge=1-Math.hypot(x,y)+dry+.037*cos(12*x-9*y+p);
    const wet=.52-.438*smooth(-.17,.89,face);
    mask[j*3]=value;mask[j*3+1]=dry*.53;
    mask[j*3+2]=smooth(-wet*.49,wet,edge)*smooth(1.31,1.13,Math.max(abs(x),abs(y)));
   }
   brushMasks.push(mask);
  }
 }
 const c=newCanvas();c.width=cell*shades;c.height=cell*exposures*directions;
 const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height),dst=im.data;
 const lut=new Uint8Array(256*3);
 for(let i=0;i<256;i++){
  const t=clamp(.58+(i/255-.58)*world.contrast)*5.9999,v=t|0;
  for(let j=0;j<3;j++)lut[i*3+j]=Math.round(255*(world.rgb[3*v+j]*(1-t+v)+world.rgb[3*v+j+3]*(t-v)));
 }
 for(let shape=0;shape<directions;shape++)for(let e=0;e<exposures;e++)for(let b=0;b<shades;b++){
  const mask=brushMasks[shape],shade=b/(shades-1),reach=e/(exposures-1);
  for(let j=0;j<cell*cell;j++){
   const alpha=mask[j*3+2];
   if(!alpha)continue;
   const i=4*((cell*(shape*exposures+e)+(j/cell|0))*c.width+cell*b+j%cell);
   const k=3*Math.round(255*clamp(shade+reach*mask[j*3]+mask[j*3+1]));
   dst[i]=lut[k];dst[i+1]=lut[k+1];dst[i+2]=lut[k+2];dst[i+3]=alpha*255;
  }
 }
 ctx.putImageData(im,0,0);
 return c;
}
// On a 2D-only browser, prepaint distant groups on transparent
// planes. Keep a sample of individual tufts and leaf tips free. They
// swell or flutter within the moving group. Still exports draw the
// full-resolution geometry directly.
function driftPlanes(g,world,t,data,draw){
 const tree=world.kind==='l';
 const stride=tree?16:skyStride;
 if(!world.planes){
  const planes=world.planes=[];
  const k=clamp(abs(g.getTransform().a),.54,.78);
  const w=Math.round(2000*k),h=Math.round(1400*k);
  const fixed=new Float32Array(data.length);
  // More of the little daylight marks can share the group motion.
  // Both sets are painted at every setting, at the same sizes.
  const freeShare=world.day?.016:.023;
  let count=0,started=tree,level=-1,q=0,phase=0,loose=[];
  function seal(){
   if(!count)return;
   const c=newCanvas();c.width=w;c.height=h;
   const ctx=c.getContext('2d');
   ctx.setTransform(w/2000,0,0,h/1400,w*.1,h/7);
   draw(ctx,fixed.subarray(0,count),0);
   planes.push({c,loose:new Float32Array(loose),q,phase});
   count=0;loose=[];
  }
  for(let i=0;i<data.length;i+=stride){
   const z=data[i+11];
   if(!z)started=true;
   const index=!started?-1:tree?Math.round(z*10):Math.floor(z*7.02);
   if(index>level){seal();level=index}
   if(!count){q=z;phase=tree?z*7:data[i+10]}
   const free=tree?data[i+7]&&data[i+9]>.13&&data[i+15]>.85&&data[i+14]<-.051:
     data[i+2]>2.5&&data[i+2]<29&&data[i+15]>.27&&data[i+13]<freeShare&&data[i+7]>.45;
   if(free){
    for(let j=0;j<stride;j++)loose.push(data[i+j]);
   }else{
    fixed.set(data.subarray(i,i+stride),count);count+=stride;
   }
  }
  seal();
 }
 for(const plane of world.planes){
  const {c,loose,q,phase}=plane;
  const wind=sin(t+phase)-sin(phase),rise=cos(t+phase)-cos(phase);
  const dx=(tree?12*q:7+26*q)*world.wind*wind;
  const dy=(tree?5*q:world.dir*(1+6*q))*rise;
  const size=(tree?.003:.008)*q*(sin(t*2+phase)-sin(phase));
  const angle=tree?0:progress(world.abstract)*world.axis;
  g.save();g.translate(800+dx*cos(angle)-dy*sin(angle),500+dy*cos(angle)+dx*sin(angle));
  g.scale(1+size,1+2*size);g.translate(-800,-500);
  g.drawImage(c,-200,-200,2000,1400);
  if(loose.length)draw(g,loose,t,plane);
  g.restore();
 }
}
// Only the smooth air is sampled on a small grid. The individual
// painted marks, grain and lit edges are always drawn separately.
function airPlane(world){
 const {fold:{along,across,wave,shear},air}=world;
 // Approximate the light from the air in the indexed brush atlas.
 // Interpolate between the two nearest pigments by brightness.
 const luma=(p,i)=>.213*p[3*i]+.715*p[3*i+1]+.072*p[3*i+2];
 world.reflected=Array.from({length:5},(_,i)=>{
  const value=luma(air,i),p=world.rgb;
  let j=0;
  while(j<5&&value>luma(p,j+1))j++;
  return (j+clamp((value-luma(p,j))/(luma(p,j+1)-luma(p,j))))/6;
 });
 const canvas=newCanvas(),w=canvas.width=256,h=canvas.height=160;
 const g=canvas.getContext('2d'),sheet=g.createImageData(w,h);
 const falloff=world.id===0||world.id===4?.55:.71;
 let i=0;
 for(let j=0;j<h;j++)for(let k=0;k<w;k++){
  const x=(k+.5)*7.25-128,y=(j+.5)*7.25-80;
  const v=across(x,y),u=along(x,y)+shear(v);
  const radius=Math.hypot(u*.0006,(v+wave(u))*.00122,Math.sqrt(.0096));
  const value=3.9999*clamp(1-(radius*.88)**falloff),idx=(value|0)*3;
  for(let n=0;n<3;n++){
   sheet.data[i++]=255*(air[idx+n]+(air[idx+n+3]-air[idx+n])*(value%1));
  }
  sheet.data[i++]=255;
 }
 g.putImageData(sheet,0,0);return canvas;
}
function skyFallback(g,world,t){
 const {air,light,horizon,dir,lean,sunY,wind,shine,color,d,day,axis,twist,flow}=world;
 const {wave,shear}=world.fold,k=progress(world.abstract);
 const turn=lean+(axis-lean)*k,C=cos(turn),S=sin(turn);
 const view=dir>0?horizon:1000-horizon;
 let glow;
 if(!world.isolated){
 g.save();g.transform(1,lean,0,1,0,-800*lean);
 const sky=g.createLinearGradient(0,horizon-dir*view*.91,0,horizon+dir*view*.21);
 for(let i=0;i<=48;i++){
  const u=i/48,k=clamp(1-(1-u)**(world.id===0||world.id===4?.55:.71))*3.9999;
  const a=mix(air.slice(3*(k|0),3*(k|0)+3),air.slice(3*(k|0)+3,3*(k|0)+6),k%1);
  sky.addColorStop(u*.8125,'rgb('+a.map(v=>Math.round(v*255)).join(',')+')');
 }
 sky.addColorStop(1,color(.32));
 g.fillStyle=sky;g.fillRect(-1600,-1600,4800,4200);g.restore();
 if(k){
  g.save();g.globalAlpha=smooth(0,.88,k);
  g.drawImage(world.airPlane||(world.airPlane=airPlane(world)),-128,-80,1856,1160);
  g.restore();
 }
 glow=function(radius,alpha){
  const f=g.createRadialGradient(light,sunY,0,light,sunY,radius);
  f.addColorStop(0,color(1,alpha));f.addColorStop(.25,color(1,alpha*.43));
  f.addColorStop(1,color(.81,0));g.fillStyle=f;
  g.fillRect(light-radius,sunY-radius,2*radius,2*radius);
 }
 glow(570,.34+.53*shine);
 }
 const {data}=world.mesh||(world.mesh=skyData(world));
 const atlas=world.atlas||(world.atlas=canvasBrushes(world));
 const grouped=world.sequence&&g.canvas.width<=1920;
 const side=Math.sign((800-light)*world.fold.C+(500-sunY)*world.fold.S);
 // Only a few tips on each cached plane move independently. Record
 // their pigment samples and transforms once when building the plane.
 function tips(g,stamps,t){
  const m=g.getTransform();
  for(const s of stamps){
   const pulse=sin(t*s.rate+s.phase),swell=sin(t+s.wave);
   const a=1+.021*swell+s.pulseX*pulse;
   const b=1+.049*swell+s.pulseY*pulse;
   const x=s.x+s.fx*pulse+s.qx*swell,y=s.y+s.fy*pulse+s.qy*swell;
   g.globalAlpha=s.alpha;
   g.setTransform(a*s.xx*m.a,a*s.xy*m.d,b*s.yx*m.a,b*s.yy*m.d,x*m.a+m.e,y*m.d+m.f);
   g.drawImage(atlas,s.sx,s.sy,cell,cell,-1.34,-1.34,2.68,2.68);
  }
 }
 function puffs(g,data,t,plane){
 if(plane?.stamps){tips(g,plane.stamps,t);return}
 if(plane)plane.stamps=[];
 const m=g.getTransform(),scale=abs(m.a),cutoff=(scale<.7?1.6:.85)+27*(1-d)**2;
 g.save();
 for(let i=0;i<data.length;i+=skyStride){
  const a=data[i+2],b=data[i+3],q=data[i+11],f=data[i+15];
  const size=.34*a+.66*b;
  if(size*(1-.48*f)<cutoff)continue;
  const x=data[i]*(1-k)+k*data[i+16],y=data[i+1]*(1-k)+k*data[i+17];
  const radius=(a+b)*1.61+84;
  if(!world.isolated&&(abs(x-800)>g.canvas.width/(2*scale)+radius||abs(y-500)>g.canvas.height/(2*scale)+radius))continue;
  const angle=k*data[i+18],cs=cos(angle),sn=sin(angle);
  const phase=data[i+10],rate=f>.59?3:2,wavePhase=phase+data[i]*.002;
  const drift=grouped?phase:t+phase;
  const dx=wind*(7+32*q)*sin(drift),dy=dir*(.7+q*6)*cos(drift);
  const X=x+cs*dx-sn*dy,Y=y+sn*dx+cs*dy;
  const zoom=1+(1-d)*(.26+.22*f);
  const lx=light-x,ly=sunY-y;
  // Slot 19 is an angle. Rotate the cap through it without changing
  // the area or choosing a different kind of brush.
  const facing=Math.atan2(light-data[i],530)+k*data[i+19];
  const faceX=sin(facing),faceY=cos(facing);
  const A=zoom*a*(faceX>=0?1:-1),B=dir*zoom*b*(faceY>=0?1:-1);
  const haze=.89*Math.exp(-9.8*q-.002*abs(y-horizon-lean*(x-800)))*(1-k)+k*.52*Math.exp(-q*9.8);
  const cross=lx*S-ly*C,u=-lx*C-ly*S+k*shear(cross),v=cross+k*wave(u);
  const fork=.85*sin(u*.0047-v*.0051+twist);
  const bank=v+(126*data[i+23]+38*fork)*sin(v*.0044+flow+fork);
  const reach=.00043+.00066*smooth(-190,476,u*side);
  const glow=Math.exp(-((u*reach)**2+(bank*.00395)**2)),broad=smooth(28,175,size);
  const shift=.93*sin(u*.0045+bank*.002+twist);
  const grain=.174*sin(bank*.0123+twist+shift)+.094*sin(.031*v+phase)+.041*data[i+22];
  const stray=smooth(.18,.92,glow+.19*grain+.36*f);
  const body=world.bodyKey+(grain+data[i+20])*(.82+.31*stray-broad*.13)+
             (day?.594:.46)*(data[i+6]-(day?.415:.24))+data[i+21]*(.09+.08*glow);
  const wash=body+(day?.312:.566-.091*shine)*glow;
  const band=Math.exp(-abs(v)*.0039-abs(u)*.0007);
  const tint=k*(1-k)*band*(day?.62:1);
  let tone=clamp(((1-k)*data[i+6]+k*wash+.565*tint)*(1-haze)+haze*.9);
  const edge=data[i+7]-data[i+6];
  const rim=(world.rimKey+.747*edge+.185*stray)*(1-broad*.57);
  let gain=clamp(((1-k)*edge+k*rim+.175*tint+k*(1-k)*.36*(.42+f))*(1-haze));
  if(k){
   const ridge=v+world.fold.eddy(u,v),space=world.channel;
   const dist=Math.min(ridge-space[0],space[1]-ridge)+84*fork+67*sin(v*.0044+flow+fork);
   const open=smooth(-221,126,dist+grain*326);
   const weight=k*((1-open)*world.airKey*(1-glow)+open*(.84-.137*data[i+21]));
   const h=clamp(3.94-abs(v)*.0035-abs(u)*.00116+data[i+20]*3.4,0,3.999);
   const j=h|0,ramp=world.reflected;
   const air=ramp[j]+(ramp[j+1]-ramp[j])*(h-j);
   const shift=(air-tone)*weight;
   gain=clamp(gain*(1-.39*weight)-.61*shift);
   tone+=shift;
  }
  const shape=Math.min(directions-1,Math.floor(Math.atan2(abs(faceX),abs(faceY))*2.2));
  const sx=Math.round(tone*(shades-1)),sy=shape*exposures+Math.round(gain*(exposures-1));
  const slope=data[i+4],skew=dir*data[i+5],alpha=clamp(data[i+8]);
  const xx=A*(cs-sn*slope),xy=A*(sn+cs*slope),yx=-B*(cs*skew+sn),yy=B*(cs-sn*skew);
  const fx=f*(1.45*cs-2*dir*sn),fy=f*(1.45*sn+2*dir*cs);
  const qx=q*(6*cs-4*dir*sn),qy=q*(6*sn+4*dir*cs);
  const pulseX=.02+.064*f,pulseY=.04+.086*f;
  if(plane){
   plane.stamps.push({x:X,y:Y,xx,xy,yx,yy,fx,fy,qx,qy,pulseX,pulseY,alpha,
                      phase:data[i+12],wave:wavePhase,rate,sx:sx*cell,sy:sy*cell});
   continue;
  }
  const pulse=sin(t*rate+data[i+12]),swell=sin(t+wavePhase);
  const ax=1+.021*swell+pulseX*pulse,ay=1+.049*swell+pulseY*pulse;
  g.globalAlpha=alpha;
  g.setTransform(ax*xx*m.a,ax*xy*m.d,ay*yx*m.a,ay*yy*m.d,
    (X+fx*pulse+qx*swell)*m.a+m.e,(Y+fy*pulse+qy*swell)*m.d+m.f);
  g.drawImage(atlas,sx*cell,sy*cell,cell,cell,-1.34,-1.34,2.68,2.68);
 }
 g.restore();
 if(plane)tips(g,plane.stamps,t);
 }
 if(grouped)driftPlanes(g,world,t,data,puffs);
 else puffs(g,data,t);
 if(glow){glow(370,shine*.27);glow(189,shine*(.38-.23*k))}
}

function walls(world){
 const {seed,wind,r,color,sun,d}=world;
 const id=+seed[1],lamp=id===7||id===5,mode=Math.floor(r(0,4));
 const x=225+sun*915,y=lamp?r(574,919):r(304,594),slant=r(-.53,-.15);
 const width=r(920,1460),height=r(924,1480),div=width*r(.45,.71);
 const sprays=[],plant=mode===2||lamp;
 const size=1.35-.73*d;
 for(let i=0;i<9;i++){
  let bx=plant?r(-375,lamp?372:190):r(-590,415),by=plant?1230:r(-345,-190);
  const span=r(538,lamp?1110:945),phase=r(0,TAU),lean=plant?r(-.51,.94):r(-.67,.91),bend=r(-.27,.33);
  const tips=[],n=Math.ceil(r(7,13)/.693);
  for(let j=1;j<=n;j++){
   const u=j===n?1:.21+.76*(j+r(-.23,.23))/n;
   const visible=j===n?1:clamp((.5+.75*d-(j*.383+i*.113)%1)*6);
   tips.push([u,r(123,256)*size*(1.2-.38*u),r(.22,.53),j===n?0:r(.49,1.32)*(j%2?1:-1),r(0,TAU),visible]);
  }
  sprays.push({bx,by,span,phase,lean,bend,tips,alpha:r(.18,.41)*clamp(3+6.67*d-i)});
 }
 const data=[];
 for(let {bx,by,span,phase,lean,bend,tips,alpha} of sprays){
  const stem=[x+bx,by,lean,bend,span,phase,alpha*(lamp?.82:.78),plant?-1:1];
  data.push(...stem,0,0,0,0,0,0,0,0);
  for(let [u,l,w,angle,p,visible] of tips)data.push(...stem,u,l,w,angle,p,visible,0,0);
 }
 world.mesh={data:new Float32Array(data),count:data.length/16,mode:lamp?4:mode,
  x,y,corner:935+sun*435,box:[width,height,div,slant]};
 return (g,t)=>{
  const view=g.getTransform(),air=sin(t)*wind,breath=sin(2*t+1.27),X=x+21*air,Y=y+14*cos(t);
  function pool(x,y,radius,high,low){
   const paint=g.createRadialGradient(x,y,0,x,y,radius);
   for(let i=0;i<=128;i++){
    const u=i/128;
    paint.addColorStop(u,color(low+(high-low)*(1-u*u*(3-2*u))));
   }
   g.fillStyle=paint;g.fillRect(-2300,-2300,5000,5000);
  }
  pool(X,Y,lamp?1080:1580,lamp?.99+.019*breath:.46+.025*breath,lamp?.025:.105);
  g.save();
  if(lamp){
   // A wall return catches the lamp on its inside edge.
   g.translate(935+sun*435,0);g.transform(1,0,-.056,1,0,0);
   const bounce=g.createLinearGradient(-155,0,695,0);
   bounce.addColorStop(0,color(.16,0));bounce.addColorStop(.29,color(.08,.62));bounce.addColorStop(1,color(.015,.9));
   g.fillStyle=bounce;g.fillRect(-155,-1000,2100,3000);g.restore();g.save();
  }else{
   g.translate(X,Y);g.transform(1,slant,.048,1,0,0);
   const left=-width*.57,top=-height*.51,gap=32+18*d;
   g.beginPath();
   if(mode===0){
    for(let [a,b] of [[left,div-gap],[left+div,width-div]])for(let [c,h] of [[top,height*.63-gap],[top+height*.63,height*.37]])g.rect(a,c,b,h);
   }else if(mode===1){
    // Slats project longer pools of light as they roll.
    const n=5+Math.round(d*7),step=height/n;
    for(let i=0;i<n;i++)g.rect(left,top+i*step,width,step*(.59+.034*air+.019*sin(t+i*.32)));
   }else{
    g.rect(left,top,div-gap,height);g.rect(left+div,top,width-div,height);
   }
   g.clip();
   pool(-55,-52,1270,.993+.018*breath,.51);
   if(mode===3){
    const edge=width*.14+28*air;
    g.beginPath();g.moveTo(edge-67,-1200);
    g.bezierCurveTo(edge+140*air,-221,edge-98*breath,370,edge+156,1160);
    g.lineTo(1400,1160);g.lineTo(1400,-1200);g.closePath();
    const cloth=g.createLinearGradient(edge-28,0,edge+615,-70+44*air);
    for(let [u,v] of [[0,.25],[.092,.61],[.16,.31],[.31,.62],[.46,.14],[.54,.59],[.72,.4],[1,.23]])cloth.addColorStop(u,color(v,.76));
    g.fillStyle=cloth;g.fill();
   }
   g.setTransform(view);
  }
  for(let {bx,by,span,phase,lean,bend,tips,alpha} of sprays){
   const axis=lean+.095*air+.072*sin(t+phase),dir=plant?-1:1;
   g.save();g.translate(x+bx+air*16,by);g.scale(1,dir);g.rotate(-axis);
   const strength=alpha*(lamp?.85:.8);
   const penumbra=g.createLinearGradient(0,0,0,span);
   penumbra.addColorStop(0,color(.03,strength*.61));
   penumbra.addColorStop(.64,color(.017,strength));
   penumbra.addColorStop(1,color(.06,strength*(.71+.23*cos(phase))));
   g.fillStyle=penumbra;
   g.beginPath();g.moveTo(-12,0);g.quadraticCurveTo(bend*span-9,span*.5,-3.5,span);g.lineTo(3.5,span);
   g.quadraticCurveTo(bend*span+9,span*.5,12,0);g.fill();
   for(let [u,l,w,angle,p,visible] of tips){
    g.save();g.fillStyle=color(.02,visible*strength*(.81+.21*sin(p+.33*air)));g.translate(2*u*(1-u)*bend*span,u*span);
    g.rotate(Math.PI*.5+angle+.14*sin(2*t+p)+bend*(2*u-1));
    g.scale(l,l*w*(1+.22*sin(3*t+p+phase)));
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.23,-.64,.62,-.46,1,.12);g.bezierCurveTo(.63,.2,.29,.81,0,0);
    g.fill();g.restore();
   }
   g.restore();
  }
  g.restore();
 }
}

// Each blade and bough has a rest curve in the same world coordinates.
// A shared gust bends both ends of every joint. Blades also pivot and
// change projected width around the node where they grow.
function leaves(world){
 const {seed,sun}=world,r=dice('view'+seed);
 const lift=r()<.42?1:-1, arch=r()<.27;
 const lightX=arch?r(629,936):sun*805+105,lightY=lift===1?r(24,312):r(688,974);
 Object.assign(world,{lift,arch,lightX,lightY});
 return (g,t)=>canopyFallback(g,world,t);
}
function canopyData({seed,lightX,lightY,lift,arch,scratch,pieces}){
 const r=dice('branches'+seed),ranges=[];
 const Y=y=>lift===1?y:1000-y;
 const k=r(.26,.69),variety=r(.73,1.21),habit=r(.27,.48);
 const buds=dice('sunward buds'+seed);
 const edge=x=>arch?786-.73*abs(x-lightX):641-k*(x-800);
 const glow=(x,y)=>1.065-Math.hypot((x-lightX)*.76,(y-lightY)*1.03)*.00095;
 let count=0,data=new Float32Array(scratch||16*65536);
 function record(x,y,dx,dy,cx,cy,width,kind,tone,gleam,alpha,q,phase,spin,az,rank){
  if(count*16>=data.length){
   const larger=new Float32Array(data.length*2);larger.set(data);data=larger;
  }
  let j=count*16;
  data[j++]=x;data[j++]=Y(y);data[j++]=dx;data[j++]=dy*lift;
  data[j++]=cx;data[j++]=cy*lift;data[j++]=width;data[j++]=kind;
  data[j++]=tone;data[j++]=gleam;data[j++]=alpha;data[j++]=q;
  data[j++]=phase;data[j++]=spin;data[j++]=az;data[j]=rank;
  count++;
 }
 function blade(x,y,angle,size,w,shade,light,opacity,q,rank,f=r){
  const phase=f(0,TAU),bend=f(-.17,.19),roll=f(-.9,1),fold=f(-.12,.12);
  if(x+size< -150||x-size>1750||y+size< -140||y-size>1140)return;
  const dx=cos(angle)*size,dy=sin(angle)*size;
  record(x,y,dx,dy,-dy*bend,dx*bend,size*w,1,shade,light,opacity,q,phase,roll,fold,rank);
 }
 function limb(x,y,X,H,bend,width,tone,q){
  const dx=X-x,dy=H-y,cx=-dy*bend,cy=dx*bend;
  const wave=r(-.018,.018),twist=wave+(wave>0?.008:-.008),nseg=Math.ceil(Math.hypot(dx,dy)/124);
  for(let i=0;i<nseg;i++)
   record(x,y,dx,dy,cx,cy,width,0,tone,.08,.91,q,0,twist*lift,i/nseg,1/nseg);
  return u=>{
   const steps=7*nseg,a=u*steps,i=a|0;
   // Interpolate between the same vertices as the drawn limb.
   const v=i/steps,n=v+1/steps,f=a-i;
   const bow=4*(v*(1-v)*(1-f)+n*(1-n)*f);
   const sway=t=>sin(3*Math.PI*t)+.29*sin(7*Math.PI*t);
   const ripple=twist*(sway(v)*(1-f)+sway(n)*f);
   return [x+dx*u+cx*bow-dy*ripple,y+dy*u+cy*bow+dx*ripple];
  };
 }
 // Behind the focal plane the leaves merge into patches of light.
 // The opening is the part of the paper left between the crowns.
 for(let j=0;j<162;j++){
  const x=r(-220,1820),y=r(-197,1260);
  const base=glow(x,Y(y))+.055+r(-.093,.119);
  const extent=r(138,339),axis=r(-3.3,-.26);
  for(let i=0;i<19;i++){
   const p=r(0,TAU),a=r(.08,.83)*extent;
   blade(x+a*cos(p),y+a*sin(p),axis+r(-1,1),extent*r(.39,1.24),r(.26,.81),
     base+r(-.065,.091),.072,r(.33,.78),.04,.03);
  }
 }
 for(let i=0;i<97;i++){
  const x=r(-145,1750),y=edge(x)+r(-330,570),a=r(66,289);
  const bias=r(-.13,.138);
  for(let j=0;j<32;j++){
   const p=r(0,TAU),v=r(.07,.99)*a;
   const X=x+cos(p)*v,B=y+sin(p)*v*.67;
   blade(X,B,p+.44,r(15,87),r(.32,.67),glow(X,Y(B))+.073+bias+r(-.06,.11),r(.05,.27),.77,.16,r(.12,.54));
  }
 }
 ranges.push(count);
 function cluster(x,y,a,b,axis,q,bias){
  const key=glow(x,Y(y))+bias-.27*q-.045;
  const L=Math.atan2(Y(lightY)-y,lightX-x);
  // Broad, darker, overlapping blades carry the colour of the interior.
  for(let j=0;j<21;j++){
   const u=r(0,TAU),s=Math.sqrt(r())*.68;
   const dx=a*s*cos(u),dy=b*s*sin(u);
   blade(x+dx,y+dy,u+r(-.79,.79),a*r(.17,.47),r(.33,.61),key+r(-.19,.045),.074,.83,q,r(.04,.31));
  }
  // Smaller leaves grow in loose fans. Flecks of transmitted light
  // gather on the part of the fan facing the opening.
  for(let j=0;j<11;j++){
   const u=r(0,TAU),s=Math.sqrt(r());
   const dx=a*s*cos(u),dy=b*s*sin(u);
   const h=s*cos(u-L),ax=axis*.35+u+.23*sin(u);
   const top=clamp(h*.83+r(-.17,.32));
   const v=key+r(-.078,.078)+.097*h+.193*top;
   const size=r(10,28)*variety*(.71+.64*q);
   const X=x+dx,Z=y+dy;
   record(x,y,dx,dy,dy*.08,-dx*.08,r(.82,1.42),0,key-.054,.07,.77,q,0,0,0,0);
   for(let f=0;f<6;f++){
    const l=size*r(.42,1.43),ang=ax+r(-1.29,1.29);
    const z=clamp(top+r(-.27,.37)),spark=z*z*(.19+.29*r());
    const lx=X+r(-.4,.4)*size,ly=Z+r(-.35,.35)*size;
    const angle=ang+cos(ang)*.31*lift;
    blade(lx,ly,angle,l,r(.62,1.18)*habit/variety,v+r(-.112,.113)+.12*spark,.07+spark,r(.74,.999),q,r(.17,.93));
    if(f<3&&top>.23){
     blade(lx,ly,angle+.3,l*r(.16,.6),r(.24,.58),v+r(.061,.22)+.26*top,.18,r(.61,1),q,r(.67,1));
    }
   }
   // Small pale blades at the end of a sunlit shoot. Their flicker
   // follows the same gust as the blades they have just grown beside.
   if(top>.54){
    const fan=buds(-.7,.7)+L;
    const a=buds(.29,1.1)*size;
    const bx=X+a*cos(fan),by=Z+a*sin(fan);
    for(let i=0;i<6;i++){
     const ang=fan+buds(-1.41,1.41),length=buds(1.73,6.83);
     blade(bx+buds(-4,4),by+buds(-4,4),ang,length,buds(.31,.82),
      v+.055+buds(0,.33)*top,.39*top,buds(.69,.99),q,buds(.61,.99),buds);
    }
   }
   if(h>-.21){
    for(let f=0;f<8;f++){
     const l=size*r(.17,.61);
     const angle=ax+r(-1.31,1.31),D=r(.19,1.18)*size;
     const glint=clamp(top+.24*r())**2;
     blade(X+cos(angle)*D,Z+sin(angle)*D,angle,l,r(.32,.79),
       v+r(-.13,.166)+.39*glint,.21+.25*glint,r(.66,.96),q,r(.46,.96));
    }
   }
  }
 }
 // The taper and bend of each parent determine the reach of its shoots.
 for(let layer=0;layer<7;layer++){
  const q=.26+layer*.106;
  const side=arch&&layer%2?-1:1;
  const x=side===1?1910:-310;
  const end=arch?lightX+side*r(-180,267):r(-236,372)+q*372;
  const depth=723*q-197;
  const y=edge(x)+depth+r(-158,143),tip=edge(end)+depth+r(-112,153);
  const bend=r(-.152,.188);
  const width=r(8.8,18)*(.45+.62*q);
  const main=limb(x,y,end,tip,bend,width,glow(795,Y(edge(795)+depth))-.18*q-.16,q);
  const cover=[];
  const nodes=Math.ceil(abs(x-end)/r(124,186));
  for(let j=1;j<=nodes;j++){
   const u=j===nodes?1:(j+r(-.33,.39))/nodes;
   const [X,B]=main(u);
   const a=r(.23,2.49),len=r(134,383)*(1.18-.48*u);
   const dx=cos(a)*len*side,dy=-sin(a)*len;
   const sprig=limb(X,B,X+dx,B+dy,r(-.22,.22),Math.min(width*(.91-.62*u),r(1.4,3.9)),glow(X,Y(B))-.23*q-.11,q);
   const buds=r(3,6)|0;
   for(let h=1;h<=buds;h++){
    const u=h===buds?1:(h+r(-.33,.18))/buds;
    const [A,H]=sprig(u),ang=-a+(h%2?1:-1)*r(.48,1.13);
    const reach=h===buds?0:r(28,124);
    const endX=A+side*cos(ang)*reach,endY=H+sin(ang)*reach;
    if(reach)limb(A,H,endX,endY,r(-.23,.23),r(.66,1.69),glow(A,Y(H))-.25*q-.09,q);
    const width=r(43,106)*(.81+.32*q);
    cover.push([endX,endY,width,width*r(.43,.87),ang,q,r(-.073,.08)]);
   }
  }
  for(let c of cover){
   const start=count;cluster(...c);
   if(pieces&&count>start+75){
    const [px,py,a,b,axis,q]=c;
    const lit=glow(px,Y(py))-.27*q;
    pieces.push({kind:'leaves',start,end:count,score:a*b/(1+Math.abs(lit-.5)*7)});
   }
  }
  for(let j=0;j<6;j++){
   const [X,B]=main(buds(.16,.94));
   const a=buds(-2.78,-.39),length=buds(18,67);
   const dx=length*cos(a),dy=length*sin(a);
   const key=glow(X,Y(B))-.22*q;
   record(X,B,dx,dy,dy*.09,-dx*.09,buds(.89,1.65),0,key-.14,.07,.94,q,0,0,0,0);
   for(let i=0;i<9;i++){
    const u=buds(.21,1),f=4*u*(1-u);
    blade(X+u*dx+dy*.09*f,B+u*dy-dx*.09*f,a+buds(.27,1.1)*(i%2?-1:1),
     buds(8,27),habit,key+buds(-.11,.16),.18,.94,q,buds(.05,.84),buds);
   }
  }
 }
 ranges.push(count);
 // A few close leaves, just beyond the focal plane.
 for(let j=0;j<3;j++){
  const x=r(1230,1708),y=r(998,1224),a=r(-2.91,-1.39);
  const L=r(271,551);
  const path=limb(x,y,x+L*cos(a),y+L*sin(a),r(-.24,.2),9,.023,.99);
  for(let i=0;i<7;i++){
   let [px,py]=path((i+1)/7);
   blade(px,py,a+(i%2?1:-1)*r(.4,1.23),r(109,226),r(.24,.6),r(-.04,.13),.09,.92,.99,0);
  }
 }
 ranges.push(count);
 return {data:data.subarray(0,count*16),ranges,light:lightX};
}
function canopyFallback(g,world,t){
 const {data,ranges}=world.mesh||(world.mesh=canopyData(world));
 const m=g.getTransform(),{wind,d,color}=world;
 const palette=world.palette||(world.palette=Array.from({length:100},(_,i)=>color(i/99)));
 const tone=v=>palette[Math.round(99*clamp(v))];
 const grouped=world.sequence&&g.canvas.width<=1920;
 const all=data;
 function draw(ctx,view,begin,end,turn,data=all,large=view!==m){
  const k=view.a,z=view.d;
  const cheap=!large&&abs(k)<.68;
  const path=world.blade||(world.blade=new Path2D('M0 0Q.33 -.91 1 0Q.35 1.06 0 0Z'));
  const half=world.half||(world.half=new Path2D('M0 0Q.33 -.91 1 0L.42 .06Z'));
  ctx.save();
  for(let i=begin*16;i<end*16;i+=16){
   const x=data[i],y=data[i+1],dx=data[i+2],dy=data[i+3];
   const w=data[i+6],blade=data[i+7],q=data[i+11],rank=data[i+15];
   const scale=q>.96?1+.28*(1-d):1+(1-d)*1.94;
   if(blade&&(rank>.21+.79*d||cheap&&(rank>.59||w<2)))continue;
   const phase=(grouped&&!large?0:turn)+x*.0038+y*.0026+q*2.7;
   const X=x+wind*(4+17*q)*sin(phase),Y=y+wind*(4+17*q)*.53*cos(phase);
   const A=X*k+view.e,B=Y*z+view.f;
   if(!blade){
    if(rank>0&&data[i+14]>0||cheap&&w<1.9)continue;
    ctx.setTransform(k,0,0,z,A,B);
    ctx.strokeStyle=tone(data[i+8]);ctx.globalAlpha=data[i+10];
    ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(0,0);
    ctx.quadraticCurveTo(dx*.5+2*data[i+4],dy*.5+2*data[i+5],dx,dy);ctx.stroke();
    continue;
   }
   const margin=scale*(abs(dx)+abs(dy)+w)*abs(k)*1.4;
   if(A< -margin||A>ctx.canvas.width+margin||B< -margin||B>ctx.canvas.height+margin)continue;
   const p=data[i+12],s=sin(turn*3+p),br=cos(turn*2+p+q),flutter=.19*s+.084*br;
   const U=dx-dy*flutter,V=dy+dx*flutter;
   const width=w*scale*(1+.19*s+.23*br)/Math.max(1,Math.hypot(U,V));
   const v=data[i+8]+.045*br+.034*s+data[i+9]*(.26+.13*br);
   ctx.globalAlpha=data[i+10];
   ctx.setTransform(k*U*scale,z*V*scale,-k*V*width,z*U*width,A,B);
   ctx.fillStyle=tone(v);ctx.fill(path);
   if(w>8&&!large){
    ctx.fillStyle=tone(v+data[i+14]+.26*data[i+9]);ctx.fill(half);
   }
  }
  ctx.restore();
 }
 if(world.isolated){draw(g,m,0,data.length/16,t);return}
 // Draw the blue-green haze at a distance. Keep the lit sprays and
 // the near leaves as separately articulated blades.
 const small={a:.21,d:.21,e:42,f:42};
 function layer(){
  const c=newCanvas();c.width=420;c.height=294;return c;
 }
 if(!world.haze){
  const b=layer(),bg=b.getContext('2d');
  bg.fillStyle=color(1);bg.fillRect(0,0,b.width,b.height);
  draw(bg,small,0,ranges[0],0);
  world.haze=layer();
  const fog=world.haze.getContext('2d');
  fog.filter='blur(5px)';fog.drawImage(b,0,0);
 }
 g.fillStyle=color(1);g.fillRect(-1200,-1200,3800,3400);
 g.drawImage(world.haze,-200+5*sin(t),-200+3*cos(t),2000,1400);
 if(grouped){
  const sprigs=data.subarray(ranges[0]*16,ranges[1]*16);
  driftPlanes(g,world,t,sprigs,(ctx,d,t)=>draw(ctx,ctx.getTransform(),0,d.length/16,t,d,false));
 }else draw(g,m,ranges[0],ranges[1],t);
 const front=world.close||(world.close=layer()),ctx=front.getContext('2d');
 ctx.clearRect(0,0,front.width,front.height);
 draw(ctx,small,ranges[1],ranges[2],t);
 g.save();g.filter='blur('+Math.max(1,abs(m.a)*9)+'px)';
 g.drawImage(front,-200,-200,2000,1400);g.restore();
}

// GPU geometry is built once per seed. Each vertex stores the parameters
// of a living shape, never a raster frame from the animation.
const vertexHeader=`#version 300 es
precision highp float;
uniform float t,wind,light,lightY;
uniform vec2 zoom;
vec4 project(vec2 p){return vec4((p/vec2(800.,500.)-1.)*zoom,0.,1.);}
float sat(float x){return clamp(x,0.,1.);}
`;
const paletteShader=`
uniform vec3 ramp[7];
uniform float contrast;
vec3 paint(float s){
 float k=clamp(.58+(s-.58)*contrast,0.,.99999)*6.;
 return mix(ramp[int(k)],ramp[int(k)+1],fract(k));
}
`;
const leafVertex=vertexHeader+`
layout(location=0) in vec4 axis;
layout(location=1) in vec4 form;
layout(location=2) in vec4 ink;
layout(location=3) in vec4 twist;
uniform float detail,pixelWidth;
uniform int species;
out vec4 dye;
out vec4 face;
vec2 turn(vec2 v){return vec2(-v.y,v.x);}
vec2 gust(vec2 p,float q){
 float a=t+dot(p,vec2(.0038,.0026))+q*2.7;
 return wind*(4.+17.*q)*vec2(sin(a)+.33*cos(t*2.+a),.53*cos(a)+.14*sin(a*2.));
}
void main(){
 float u=float(gl_VertexID/2)/7.;
 float v=float(gl_VertexID%2)*2.-1.;
 float q=ink.w;
 vec2 pos=axis.xy;
 vec2 stepTo=axis.zw;
 float bell=4.*u*(1.-u);
 float tone=ink.x,opacity=ink.z,spark=0.;
 float scale=length(stepTo);
 if(form.w<.5){
  if(twist.w>0.)u=twist.z+twist.w*u;
  bell=4.*u*(1.-u);
  pos+=stepTo*u+form.xy*bell+turn(stepTo)*twist.y*(sin(9.424778*u)+.29*sin(21.991149*u));
  pos+=gust(pos,q);
  vec2 normal=normalize(turn(stepTo+4.*(1.-2.*u)*form.xy));
  float edge=form.z*(.96-u*.67)*(.96+.14*cos(16.*u+twist.y*500.)+.056*sin(41.*u));
  float stroke=max(edge,pixelWidth*.88);
  pos+=normal*v*stroke;
  opacity*=edge/stroke;
  float faceLight=dot(normal,normalize(vec2(light,lightY)-pos));
  tone=mix(tone,1.-length((vec2(light,lightY)-pos)*vec2(.00072,.00098))-.25*q,.45);
  tone+=.092*v*faceLight+.037*sin(17.*u);
 }else{
  float s=sin(3.*t+twist.x);
  float br=cos(2.*t+twist.x+q);
  float flutter=.19*s+.084*br;
  float thin=1.-detail;
  float growth=1.+thin*(q>.96?.28:1.94+.25*twist.y);
  float appear=1.-smoothstep(detail*.98-.06,detail*.98+.18,twist.w);
  opacity*=mix(.066,1.,appear);
  stepTo=(stepTo+turn(stepTo)*flutter)*growth;
  vec2 normal=normalize(turn(stepTo));
  float width=form.z*growth*(1.+.23*br+.19*s);
  float w=width*bell*(.66-.34*u+twist.y*.095);
  float along=u;
  if(species==3){
   w=width*pow(max(0.,bell),.54)*(.19+.77*u);
   along=u*(1.64-.64*u);
  }else if(species==7){
   w*=.59;along*=1.26;
  }else if(species==1){
   w*=1.+.143*cos(24.*u+twist.x);
  }
  vec2 mid=pos+stepTo*along+form.xy*bell*growth;
  pos=mid+gust(mid,q)+normal*w*v;
  vec2 beam=normalize(vec2(light,lightY)-mid);
  float dotLight=dot(normal,beam);
  float angle=dot(normalize(stepTo),beam);
  spark=ink.y*sat(.36+.34*dotLight*v+.31*angle+.16*br+.1*s);
  tone+=.045*br+.034*s+(u-.43)*(.11+.13*angle)+spark*.46;
 }
 gl_Position=project(pos);
 dye=vec4(tone,opacity,spark,form.w);
 face=vec4(u,form.w>.5?v*bell:v,form.w>.5?twist.z:0.,scale);
}`;
const leafFragment=`#version 300 es
precision highp float;
in vec4 dye;
in vec4 face;
out vec4 frag;
`+paletteShader+`
void main(){
 float side=face.y/(dye.w>.5?max(.01,4.*face.x*(1.-face.x)):1.);
 float fold=smoothstep(-.04,.13,side)*face.z;
 float glint=smoothstep(.48,.87,abs(side))*dye.z;
 float vein=(1.-smoothstep(.0,.085,abs(side)))*smoothstep(26.,62.,face.w);
 float a=smoothstep(0.,max(.055,min(1.2,fwidth(side))),1.-abs(side));
 float key=dye.x+dye.w*(fold+glint+.12*vein);
 vec3 albedo=paint(key);
 float skyBounce=clamp(-face.z*10.,0.,1.)*smoothstep(.07,.48,key);
 albedo+=skyBounce*vec3(-.014,.034,.118);
 frag=vec4(albedo,a*dye.y);
}`;

// First project just the plant into a shadow map. Coloured wall paint
// is evaluated once, after the penumbra, so no blurred 8-bit ramp gets
// stretched back over the open areas.
const shadowVertex=vertexHeader+`
layout(location=0) in vec4 stem;
layout(location=1) in vec4 habit;
layout(location=2) in vec4 tip;
layout(location=3) in vec4 wave;
out float density;
vec2 rotate(vec2 p,float a){
 return vec2(p.x*cos(a)-p.y*sin(a),p.y*cos(a)+p.x*sin(a));
}
void main(){
 float f=float(gl_VertexID/2)/10.;
 float side=float(gl_VertexID%2)*2.-1.;
 float air=wind*sin(t);
 float lean=stem.z+.085*air+.062*sin(t+habit.y);
 float u=tip.y==0.?f:tip.x;
 vec2 point=habit.x*vec2(2.*u*(1.-u)*stem.w,u);
 density=habit.z;
 if(tip.y==0.){
  point.x+=side*(11.5-7.75*f);
  density*=.94-.23*cos(f*5.);
 }else{
  float angle=1.570796+tip.w+.17*sin(2.*t+wave.x)+stem.w*(2.*u-1.);
  float w=tip.z*(1.+.24*sin(3.*t+wave.x+habit.y));
  float y=.072*f*f+side*w*4.*f*(1.-f)*(.63-.37*f);
  point+=rotate(tip.y*vec2(f,y),angle);
  density*=wave.y*(.84+.17*sin(wave.x+.33*air));
 }
 vec2 pos=stem.xy+vec2(air*16.,0.)+vec2(1.,habit.w)*rotate(point,-lean);
 gl_Position=project(pos);
}`;
const shadowFragment=`#version 300 es
precision highp float;
in float density;
out vec4 frag;
void main(){frag=vec4(0.,0.,0.,density);}`;
const speckle=`
float toothNoise(vec2 p){
 return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;
}
float dither(vec2 p){
 vec3 n=fract(p.xyx*vec3(.1031,.103,.0973));
 n+=dot(n,n.yzx+33.33);
 return .019*(fract((n.x+n.y)*n.z)-.5)+.004*toothNoise(p);
}
`;
const wallFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D shadeMap;
uniform float film; uniform vec4 windowBox,lamp;
uniform vec2 zoom,pixel;
uniform float t,air,focus,detail;
uniform int mode;
out vec4 frag;
`+paletteShader+speckle+`
vec3 plaster(float v){
 // Piecewise cubic interpolation keeps the rate of change continuous
 // where adjacent paint colours meet.
 float x=clamp(.58+(v-.58)*contrast,0.,.99999)*6.;
 int i=int(x);
 vec3 a=ramp[max(0,i-1)],b=ramp[i],c=ramp[i+1],d=ramp[min(6,i+2)];
 float u=fract(x);
 return b+.5*u*(c-a+u*(2.*a-5.*b+4.*c-d+u*(-a+3.*b-3.*c+d)));
}
float pool(vec2 pos,float radius,float low,float high){
 return mix(high,low,smoothstep(0.,radius,length(pos)));
}
float border(float x,float blur){return smoothstep(-blur,blur,x);}
float between(float x,float a,float b,float blur){
 return border(x-a,blur)*border(b-x,blur);
}
float shadow(float radius){
 float lod=log2(max(1.,radius*.92));
 vec2 stepSize=pixel*radius;
 float s=textureLod(shadeMap,uv,lod).a*.2;
 for(int j=0;j<8;j++){
  float angle=float(j)*.785398;
  vec2 delta=vec2(cos(angle),sin(angle))*stepSize;
  s+=textureLod(shadeMap,uv+delta,lod).a*.1;
 }
 return s;
}
void main(){
 vec2 p=((uv*2.-1.)/zoom+1.)*vec2(800.,500.);
 vec2 v=p-lamp.xy;
 float breath=sin(2.*t+1.27);
 float blur=focus*(1.06+.3*length(v)*.001);
 float leaves=shadow((blur*.91+2.8)/(1600.*pixel.x));
 vec3 col;
 if(mode==4){
  // The broad bounce is warmer at the wall return and cooler just
  // past it. A separate, softer warm patch fills the near plane.
  float level=pool(v*vec2(1.,.94),1060.,.026,.98+.018*breath);
  float corner=border(p.x+.056*p.y-lamp.z,138.);
  level=mix(level,level*.32+.012,corner);
  level+=.045*exp(-length(v*vec2(.0017,.003)));
  col=mix(plaster(level),plaster(.025),leaves*(.35+.61*level));
 }else{
  float tilt=windowBox.w;
  vec2 a=vec2(v.x-.048*v.y,v.y-tilt*v.x)/(1.-tilt*.048);
  vec2 uvw=a+windowBox.xy*vec2(.57,.51);
  float gap=27.+17.*detail;
  float edge=blur*1.75;
  float lit=between(uvw.x,0.,windowBox.x,edge)*between(uvw.y,0.,windowBox.y,edge);
  float direct=pool(a+vec2(55.,52.),1320.,.49,.975+.018*breath);
  if(mode==1){
   float blades=5.+floor(detail*7.+.5);
   float pitch=windowBox.y/blades;
   float row=floor(uvw.y/pitch);
   float through=0.;
   for(int i=-1;i<=1;i++){
    float blade=row+float(i);
    if(blade<0.||blade>=blades)continue;
    float openness=.61+.046*air+.02*sin(t+blade*.32);
    through+=between(uvw.y,pitch*blade,pitch*(blade+openness),edge);
   }
   lit=between(uvw.x,0.,windowBox.x,edge)*min(through,1.);
  }else{
   lit*=1.-between(uvw.x,windowBox.z-gap,windowBox.z,edge);
   if(mode==0)lit*=1.-between(uvw.y,windowBox.y*.63-gap,windowBox.y*.63,edge);
   if(mode==3){
    float cloth=a.x-windowBox.x*.14-28.*air+46.*sin(a.y*.003+t);
    float fold=cloth*(.027+.003*air)-a.y*.002;
    float shade=.44+.135*sin(fold)+.071*cos(fold*1.74+breath);
    direct=mix(direct,shade,border(cloth,edge)*.79);
   }
  }
  float bounce=pool(v,1580.,.098,.45+.022*breath);
  col=mix(plaster(bounce),mix(plaster(direct),plaster(.04),leaves),lit);
 }
 frag=vec4(col+vec3(film*dither(gl_FragCoord.xy)),1.);
}`;

// Both the ground colour and the paint refer to the same moving axis
// through the light. Distances are measured at the actual brush centre.
const fieldShader=`
uniform float abstraction,lean;
uniform vec3 grainAxis;
uniform vec2 fold;
uniform vec2 opening;
uniform vec2 source;
vec2 lightSpace(vec2 point){
 float k=abstraction;
 float theta=mix(lean,grainAxis.x,k);
 vec2 along=vec2(cos(theta),sin(theta));
 vec2 delta=point-source;
 vec2 p=vec2(dot(delta,along),dot(delta,vec2(-along.y,along.x)));
 float phase=grainAxis.z;
 p.x+=k*fold.x*171.*(sin(p.y*.0053+fold.y)-sin(fold.y));
 p.y+=k*grainAxis.y*(211.*(sin(p.x*.0047+phase)-sin(phase))+
                       39.*(sin(p.x*.0091-phase)+sin(phase)));
 return p;
}
float clearance(vec2 p){
 float a=.004*p.x+grainAxis.z+.83*sin(.0047*p.y+fold.y);
 float v=p.y+136.*(sin(a)-sin(grainAxis.z+.83*sin(fold.y)));
 return min(v-opening.x,opening.y-v);
}
`;
const airFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 zoom;
uniform float horizon,dir,shine,falloff,flow;
uniform sampler2D tooth;
uniform vec3 air[5];
out vec4 frag;
`+speckle+fieldShader+`
void main(){
 vec2 p=((uv*2.-1.)/zoom+1.)*vec2(800.,500.);
 vec2 sun=p-source;
 float d=dir*(horizon+lean*(p.x-800.)-p.y);
 // Slender veils of thinner or thicker air stretch along the
 // vanishing line. A gust changes their path through the sunlight.
 vec2 wind=vec2(.17*sin(flow),.05*cos(flow));
 vec2 plane=lightSpace(p);
 vec2 field=mix(vec2(p.x*.0034,d*.012),plane*vec2(.0034,.012),abstraction)+wind;
 vec3 vapor=texture(tooth,field/256.).rgb-.5;
 vapor+=.54*(texture(tooth,field*3.79/256.).rgb-.5);
 vapor+=.27*(texture(tooth,field*8.16/256.).rgb-.5);
 float view=dir>0.?horizon:1000.-horizon;
 float distanceToLight=length(plane*vec2(.0006,.00122));
 distanceToLight=sqrt(distanceToLight*distanceToLight+.0096*abstraction);
 distanceToLight*=1.+.11*vapor.x;
 float path=max(0.,d*(1.+.057*vapor.x)+3.2*vapor.y);
 float dissolve=smoothstep(0.,.88,abstraction);
 float x=clamp(1.-mix(pow(path/(view*.91),falloff),pow(distanceToLight*.88,falloff),dissolve),0.,.99999)*4.;
 vec3 sky=mix(air[int(x)],air[int(x)+1],fract(x));
 float scatter=exp(-mix(length(sun*vec2(.00145,.0037)),length(plane*vec2(.0011,.0031)),abstraction))*(.96+.17*vapor.z);
 vec3 blush=mix(air[4],vec3(1.,.92,.8),shine);
 sky=mix(sky,blush,scatter*(dir<0.?.13:.27));
 float amber=exp(-abs(d-4.*vapor.x)*.025)*(1.+.36*vapor.z)*(1.-smoothstep(0.,.52,abstraction));
 float glare=shine*exp(-mix(length(sun*vec2(.005,.008)),length(plane*vec2(.0014,.0042)),abstraction))*(.97+.19*vapor.z);
 sky+=vec3(.225,.163,.105)*(glare+scatter*.37+.43*amber);
 sky+=vec3(.19,.15,.11)*(shine*(1.-abstraction))*exp(-length(sun*vec2(.007,.009)));
 float layer=smoothstep(0.,108.+300.*abstraction,-d)*(1.-smoothstep(0.,.78,abstraction));
 sky=mix(sky,mix(air[1],air[3],.29),layer*.89);
 frag=vec4(sky+toothNoise(gl_FragCoord.xy)/255.,1.);
}`;
const cloudVertex=vertexHeader+fieldShader+`
layout(location=0) in vec4 center;
layout(location=1) in vec4 shape;
layout(location=2) in vec4 cap;
layout(location=3) in vec4 jitter;
layout(location=4) in vec4 stroke;
layout(location=5) in vec4 paintInfo;
uniform float dir,detail,day;
uniform vec3 air[5],keys;
out vec4 tint;
out vec2 exposure;
flat out float broad;
out vec2 local,patchCoord;
flat out vec4 pigments;
flat out vec4 facing;
flat out vec2 cut;
out vec2 position;
void main(){
 float q=cap.w,phase=cap.z,small=jitter.w;
 // Trim the transparent corners before running the brush shader.
 int row=gl_VertexID/2;
 bool mid=row==1||row==2;
 vec2 v=vec2((gl_VertexID&1)==0?-1.:1.,row<2?-1.:1.)*
  (mid?vec2(1.34,.57):vec2(.57,1.34));
 float fine=smoothstep(.01,.99,detail);
 float size=dot(center.zw,vec2(.34,.66));
 broad=smoothstep(28.,175.,size);
 float factor=max(.28,1.-small*.72);
 float threshold=1.45+48.*pow(1.-fine,2.);
 float keep=smoothstep(.12*threshold,threshold*1.5,size*factor)+.16*small;
 float opacity=mix(1.,min(1.,keep),smoothstep(.03,.38,small));
 float pulse=sin(t*(small>.59?3.:2.)+jitter.x);
 float breathe=sin(t+phase+center.x*.002);
 vec2 drift=vec2((7.+q*32.)*wind*sin(t+phase),dir*(.7+q*6.)*cos(t+phase));
 drift+=vec2(1.45*small*pulse+q*6.*breathe,dir*(2.*small*pulse+q*4.*breathe));
 vec2 extent=center.zw*vec2(1.+.021*breathe+(.02+.064*small)*pulse,
                            1.+.049*breathe+(.04+.086*small)*pulse);
 extent*=mix(1.26,1.,fine)+.22*(1.-fine)*small;
 float k=abstraction;
 float angle=stroke.z*k;
 vec2 axis=vec2(cos(angle),sin(angle));
 mat2 frame=mat2(axis,vec2(-axis.y,axis.x));
 vec2 offset=v*extent;
 vec2 anchor=mix(center.xy,stroke.xy,k);
 vec2 p=anchor+frame*drift;
 p+=frame*vec2(offset.x-shape.y*offset.y,dir*offset.y+shape.x*offset.x);
 gl_Position=project(p);
 position=p;
 local=v;
 patchCoord=jitter.yz*153.+vec2(.24*cos(t+jitter.x),.2*breathe)+
            v*(2.7+sqrt(max(center.zw,vec2(.01)))*.29);
 vec2 path=lightSpace(anchor);
 vec2 lightPath=mix(path,lightSpace(p),broad*.81);
 float end=sign(dot(vec2(800.,500.)-source,vec2(cos(grainAxis.x),sin(grainAxis.x))));
 vec2 reach=vec2(.00043+.00066*smoothstep(-190.,476.,path.x*end),.00395);
 // Break up the pool of light where two bands of paint overlap.
 float split=paintInfo.w;
 float fork=.85*sin(path.x*.0047-path.y*.0051+grainAxis.z);
 float tilt=sin(path.y*.0044+fold.y+fork);
 float bank=path.y+(126.*split+38.*fork)*tilt;
 vec2 ray=vec2(path.x,bank)*reach;
 float glow=exp(-dot(ray,ray));
 exposure=(lightPath+vec2(0.,bank-path.y))*reach;
 float shift=.93*sin(path.x*.0045+bank*.002+grainAxis.z);
 float grain=.174*sin(bank*.0123+grainAxis.z+shift)+.094*sin(.031*path.y+phase)+.041*paintInfo.z;
 float localTone=shape.z-mix(.24,.415,day);
 float stray=smoothstep(.18,.92,glow+.19*grain+.36*small);
 float body=keys.x+(grain+paintInfo.x)*(.82+.31*stray-broad*.13)+mix(.46,.594,day)*localTone;
 body+=paintInfo.y*(.09+.08*glow);
 float rim=body+(keys.y+.747*(shape.w-shape.z)+.185*stray)*(1.-broad*.57);
 float litBand=exp(-abs(path.y)*.0039-abs(path.x)*.0007);
 vec2 color=mix(shape.zw,vec2(body,rim),k);
 color+=k*(1.-k)*litBand*mix(1.,.62,day)*vec2(.565,.74);
 color.y+=k*(1.-k)*.36*(.42+small);
 float dist=clearance(lightPath)+84.*fork+67.*tilt;
 float skyMix=clamp(3.94-abs(lightPath.y)*.0035-abs(lightPath.x)*.00116+paintInfo.x*3.4,0.,3.999);
 vec3 hue=mix(air[int(skyMix)],air[int(skyMix)+1],fract(skyMix));
 float openAir=smoothstep(-221.,126.,dist+grain*326.);
 tint=vec4(hue,mix(keys.z*(1.-glow),.84-.137*paintInfo.y,openAir)*k);
 pigments=vec4(color+.014*breathe,cap.x*opacity,cap.y*(.48+.52*fine));
 facing=vec4(clamp((light-center.x)*.00133,-.97,.97),small,smoothstep(1.5,6.,center.z/max(.1,center.w)),q);
 float arc=stroke.w*k;
 cut=vec2(cos(arc),sin(arc));
}`;
const cloudFragment=`#version 300 es
precision highp float;
in vec2 local,patchCoord,position;
uniform vec2 source;
uniform vec3 mist;
uniform float lean,horizon,dir,shine,abstraction;
flat in vec4 pigments;
flat in vec4 facing;
flat in vec2 cut;
in vec4 tint;
in vec2 exposure;
uniform float day;
flat in float broad;
uniform sampler2D tooth;
uniform float detail;
out vec4 frag;
`+paletteShader+`
void main(){
 // Dry and wet edges from the same patch of pigment. Low frequencies
 // carry the swell and the fine octaves split the exposed tips.
 vec2 p=patchCoord/256.;
 float torn=facing.z*.95+facing.y*.81;
 float bias=-.27-.85*torn;
 vec4 a=texture(tooth,p,bias)-.5;
 vec4 b=texture(tooth,p*2.39,bias)-.5;
 vec4 c=texture(tooth,p*5.31,bias)-.5;
 vec4 d=texture(tooth,p*12.27,bias)-.5;
 vec4 n=a+.56*b+detail*(.32*c+.21*d);
 vec2 v=local+(.141+.218*torn)*(.58+.49*detail)*n.xy;
 float k=abstraction;
 float r=length(v);
 vec2 side=normalize(vec2(facing.x,-.83));
 float lit=dot(v,side*cut.x+vec2(-side.y,side.x)*cut.y)+.27*n.z;
 float f=smoothstep(-.05,.86,lit);
 float edge=1.-r+(.102+.29*torn)*n.w;
 float wet=mix(.49,.042,clamp(pigments.a*(.57+.82*f),0.,1.));
 float alpha=smoothstep(-.53*wet,wet,edge);
 alpha*=mix(1.,smoothstep(-.42,.24,n.z+.31*n.w),min(.89,.71*torn));
 float top=smoothstep(.49,.88,lit+.104*n.y);
 top=mix(top,smoothstep(.65,.82,lit+.075*n.y),.36);
 float illumination=exp(-dot(exposure,exposure));
 float value=mix(pigments.x,pigments.y,top)+(.031+.034*f)*n.z
             +abstraction*mix(.566-.091*shine,.312,day)*illumination;
 vec3 col=paint(value);
 col=mix(col,tint.rgb,tint.a*(1.-top*.61));
 float depth=dir*(position.y-horizon-lean*(position.x-800.));
 float glow=exp(-abs(position.x-source.x)*.0029);
 float air=mix(exp(-facing.w*9.8-abs(depth)*.002),
               .04*glow+.76*exp(-facing.w*mix(9.8,9.6,day))*(.66+.34*glow),k);
 vec3 ochre=mix(mist,vec3(1.,.966,.795),shine*(.29+.71*glow));
 col=mix(col,ochre,air*(.79+.11*glow));
 frag=vec4(col,alpha*pigments.b*(.94+.14*n.w));
}`;

const screenVertex=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const finishFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D scene;
uniform sampler2D front;
uniform vec2 pixel;
uniform float radius;
uniform int stage;
uniform vec2 sun,extent;
uniform float shine,diffusion,presence,abstraction;
uniform float film; uniform vec3 tone;
out vec4 frag;
vec4 lens(sampler2D src,float blur){
 if(blur<.48)return textureLod(src,uv,0.);
 float level=max(0.,log2(blur)-.065);
 vec2 d=blur*pixel;
 vec4 sum=textureLod(src,uv,level)*.2;
 for(int j=0;j<8;j++){
  float a=float(j)*.785398;
  sum+=textureLod(src,uv+d*vec2(cos(a),sin(a))*1.29,level)*.1;
 }
 return sum;
}
void main(){
 vec4 c=lens(scene,radius);
 if(stage==4){
  vec4 f=lens(front,.006/pixel.x);
  frag=c*(1.-f.a)+f;return;
 }
 if(stage==1){
  vec3 canopy=textureLod(scene,uv,3.62).rgb;
  c.rgb=mix(c.rgb,canopy,.12);
  c.rgb+=max(canopy-vec3(.29),vec3(0.))*.126*(1.-c.rgb);
  vec4 f=lens(front,.006/pixel.x);
  c.rgb=c.rgb*(1.-f.a)+f.rgb;
 }
 if(stage==2){
  vec2 s=(uv-sun)*extent;
  // The broad glow follows the breaks in the painted cloud cover.
  vec3 nearSun=textureLod(scene,clamp(sun,vec2(0.),vec2(1.)),3.).rgb;
  float clear=mix(smoothstep(.74,.96,nearSun.g),.8,abstraction)*shine;
  vec3 bloom=textureLod(scene,uv,4.).rgb;
  float haze=exp(-length(s*vec2(.0031,.0057)));
  float warm=exp(-length(s*vec2(.009,.016)));
  float backlight=.23+.44*c.g+.33*bloom.g;
  c.rgb+=vec3(1.,.73,.46)*clear*(warm*(.139-.127*abstraction)+haze*(.163*diffusion+.147*abstraction))*backlight*(1.-.47*c.rgb);
  // Diffusion stays tied to the painted highlights. The source of
  // each shaft is an exposed edge a little farther up the light ray.
  vec3 shafts=vec3(0.);
  for(int i=1;i<=6;i++){
   vec3 v=textureLod(scene,mix(uv,sun,.044*float(i)),2.2+.39*float(i)).rgb;
   shafts+=max(v-.455,vec3(0.));
  }
  c.rgb=mix(c.rgb,bloom,.049+.065*(1.-smoothstep(.27,.64,c.g)));
  c.rgb+=max(vec3(0.),bloom-.65)*.094;
  c.rgb+=shafts*vec3(1.,.82,.72)*(.041+.044*clear)*(1.-c.rgb);
  // Leave a little colour in the brightest reflected light.
  vec3 shoulder=max(vec3(0.),c.rgb-.91);
  c.rgb=min(c.rgb,vec3(.91))+shoulder/(1.+6.*shoulder);
  c.rgb=mix(tone,c.rgb,clamp(presence*1.61,.24,1.));
 }
 if(stage==3){frag=c;return;}
 if(stage!=0 && film>0.){
  vec3 n=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
  n+=dot(n,n.yzx+33.33);
  float noise=fract((n.x+n.y)*n.z);
  c.rgb+=(noise-.5)*.022;
 }
 frag=vec4(c.rgb,1.);
}`;
function createRenderer(){
 if(!gl)return null;
 function program(vertex,fragment){
  const p=gl.createProgram();
  for(let [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,code);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(p,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(p,i).name.replace('[0]','');
   loc[name]=gl.getUniformLocation(p,name);
  }
  return {p,...loc};
 }
 const atmosphere=program(screenVertex,airFragment);
 const shadow=program(shadowVertex,shadowFragment),wall=program(screenVertex,wallFragment);
 // One tile of deterministic, independent pigment channels, with
 // mipmaps to keep subpixel fragments quiet in the smaller previews.
 const tooth=gl.createTexture(), flecks=new Uint8Array(256*256*4), brush=dice('dry brush');
 for(let i=0;i<flecks.length;i++)flecks[i]=brush()*256;
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tooth);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,flecks);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);
 const sky=program(cloudVertex,cloudFragment),tree=program(leafVertex,leafFragment),post=program(screenVertex,finishFragment);
 const buffer=gl.createBuffer(),vao=gl.createVertexArray();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 const textures=[gl.createTexture(),gl.createTexture()];
 const distant=gl.createTexture();
 let backW=0,backH=0,lastW,lastH;
 function allocate(tex,w,h){
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.generateMipmap(gl.TEXTURE_2D);
 }
 function store(i,blur,w=surface.width,h=surface.height){
  gl.activeTexture(gl.TEXTURE0+i);
  gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
  if(blur>=.48)gl.generateMipmap(gl.TEXTURE_2D);
 }
 function compose(stage,radius,world,scale){
  if(stage===2&&radius<.48)gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.useProgram(post.p);
  gl.uniform1i(post.scene,0);gl.uniform1i(post.front,1);
  if(stage===2){
   const u=world.mirror?-scale:scale;
   gl.uniform2f(post.sun,.5+(world.light/1600-.5)*u,.5-(world.sunY/1000-.5)*scale);
   gl.uniform2f(post.extent,1600/scale,1000/scale);gl.uniform1f(post.shine,world.shine);
   gl.uniform1f(post.diffusion,world.diffusion);gl.uniform1f(post.presence,world.contrast);
   gl.uniform1f(post.abstraction,progress(world.abstract));
   gl.uniform3fv(post.tone,world.rgb.slice(9,12));
  }
  gl.uniform1i(post.stage,stage);gl.uniform1f(post.radius,radius);
  if(stage===0)gl.uniform2f(post.pixel,1/backW,1/backH);
  else gl.uniform2f(post.pixel,1/surface.width,1/surface.height);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindVertexArray(vao);
 }
 let current;
 return (c,world,t)=>{
  let w=c.width,h=c.height;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  if(surface.width!==w||surface.height!==h||w!==lastW||h!==lastH){
   lastW=w;lastH=h;
   surface.width=w;surface.height=h;gl.viewport(0,0,w,h);
   textures.forEach((tex,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);allocate(tex,w,h);
   });
  }
  gl.viewport(0,0,w,h);
  const canopy=world.kind==='l',room=world.kind==='w',p=canopy?tree:room?shadow:sky,zoom=.88+world.z*1.13;
  if(!world.mesh)world.mesh=canopy?canopyData(world):skyData(world);
  const {data,ranges,light}=world.mesh;gl.useProgram(post.p);gl.uniform1f(post.film,world.settings.tv?0:1);
  if(current!==world.mesh){
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);current=world.mesh;
  }
  gl.useProgram(p.p);
  gl.uniform1f(p.t,t);gl.uniform1f(p.wind,world.wind);if(!room)gl.uniform1f(p.light,light);
  if(canopy){
   gl.uniform1f(p.lightY,world.lightY);gl.uniform1f(p.detail,world.d);
   gl.uniform1i(p.species,+world.seed[1]);gl.uniform1f(p.pixelWidth,1600/(w*zoom));
  }
  gl.uniform2f(p.zoom,world.mirror?-zoom:zoom,-zoom);
  if(!room){gl.uniform3fv(p.ramp,world.rgb);gl.uniform1f(p.contrast,world.contrast)}
  if(room)gl.clearColor(0,0,0,0);
  else gl.clearColor(...world.paper,1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const radius=(world.soft/100)**2*23*w/1600;
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function attributes(n,offset=0){
   for(let j=0;j<6;j++){
    if(j>=n){gl.disableVertexAttribArray(j);continue}
    gl.enableVertexAttribArray(j);gl.vertexAttribDivisor(j,1);
    gl.vertexAttribPointer(j,4,gl.FLOAT,false,n*16,(offset*n+j)*16);
   }
  }
  if(room){
   const m=world.mesh,air=sin(t)*world.wind;
   attributes(4);gl.enable(gl.BLEND);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,22,m.count);
   store(0,1);
   gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.useProgram(wall.p);
   gl.uniform3fv(wall.ramp,world.rgb);gl.uniform1f(wall.contrast,world.contrast);
   gl.uniform4fv(wall.windowBox,m.box);
   gl.uniform4f(wall.lamp,m.x+21*air,m.y+14*cos(t),m.corner,0);
   gl.uniform2f(wall.zoom,world.mirror?-zoom:zoom,-zoom);
   gl.uniform2f(wall.pixel,1/w,1/h);
   gl.uniform1i(wall.shadeMap,0);gl.uniform1i(wall.mode,m.mode);gl.uniform1f(wall.film,world.settings.tv?0:1);
   gl.uniform1f(wall.t,t);gl.uniform1f(wall.air,air);
   gl.uniform1f(wall.detail,world.d);
   gl.uniform1f(wall.focus,2+world.fog*49+radius*1600/w);
   gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(vao);
  }else if(canopy){
   function foliage(a,b){
    gl.useProgram(tree.p);gl.enable(gl.BLEND);attributes(4,a);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,16,b-a);
   }
   const [back,middle,front]=ranges;
   // Deep foliage is several blur radii out of focus. Project that
   // plane at lower resolution, retaining the full live positions.
   const small=Math.min(w,Math.max(144,Math.round(w/4)));
   gl.activeTexture(gl.TEXTURE0);
   if(backW!==small){
    backW=small;backH=Math.round(small*.625);allocate(distant,backW,backH);
   }else gl.bindTexture(gl.TEXTURE_2D,distant);
   const defocus=backW*(.008+.009*world.z);
   gl.viewport(0,0,backW,backH);
   foliage(0,back);store(0,defocus,backW,backH);
   gl.viewport(0,0,w,h);compose(0,defocus);
   gl.bindTexture(gl.TEXTURE_2D,textures[0]);
   if(world.front){
    const cut=Math.floor(back+(middle-back)*.64);
    foliage(back,cut);store(0,Math.max(.49,radius));
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    store(1,w*.006);compose(1,radius);
    c.getContext('2d').drawImage(surface,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    foliage(cut,middle);store(0,Math.max(.49,radius));
    gl.clear(gl.COLOR_BUFFER_BIT);
    foliage(middle,front);store(1,w*.006);compose(4,radius);
    world.front.getContext('2d').drawImage(surface,0,0);
    return;
   }
   foliage(back,middle);store(0,Math.max(.49,radius));
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   foliage(middle,front);store(1,w*.006);compose(1,radius);
  }else{
   const bg=atmosphere;
   gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(bg.p);
   gl.uniform2f(bg.zoom,world.mirror?-zoom:zoom,-zoom);
   gl.uniform2f(bg.source,light,world.sunY);
   gl.uniform1i(bg.tooth,2);gl.uniform1f(bg.flow,t+world.flow);
   gl.uniform1f(bg.dir,world.dir);gl.uniform1f(bg.lean,world.lean);
   gl.uniform1f(bg.abstraction,progress(world.abstract));
   gl.uniform3f(bg.grainAxis,world.axis,world.curl,world.twist);
   gl.uniform2f(bg.fold,world.bend,world.flow);
   gl.uniform1f(bg.shine,world.shine);gl.uniform1f(bg.horizon,world.horizon);
   gl.uniform3fv(bg.air,world.air);gl.uniform1f(bg.falloff,world.id===0||world.id===4?.55:.71);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindVertexArray(vao);gl.useProgram(p.p);
   attributes(skyStride/4);
   gl.uniform1f(p.abstraction,progress(world.abstract));
   gl.uniform1f(p.day,world.day?1:0);
   gl.uniform3fv(p.air,world.air);
   gl.uniform3f(p.keys,world.bodyKey,world.rimKey,world.airKey);
   gl.uniform3f(p.grainAxis,world.axis,world.curl,world.twist);
   gl.uniform2f(p.fold,world.bend,world.flow);
   gl.uniform2fv(p.opening,world.channel);
   gl.uniform1i(p.tooth,2);gl.uniform1f(p.detail,world.d);
   gl.uniform1f(p.dir,world.dir);
   gl.uniform1f(p.horizon,world.horizon);gl.uniform1f(p.lean,world.lean);
   gl.uniform1f(p.shine,world.shine);gl.uniform2f(p.source,light,world.sunY);
   gl.uniform3fv(p.mist,world.air.slice(12));
   gl.enable(gl.BLEND);
   if(world.front){
    const cut=Math.floor(world.mesh.count*.72);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,cut);
    store(0,radius);compose(2,radius,world,zoom);
    c.getContext('2d').drawImage(surface,0,0);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p.p);gl.enable(gl.BLEND);attributes(skyStride/4,cut);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,world.mesh.count-cut);
    store(0,radius);compose(3,radius);
    world.front.getContext('2d').drawImage(surface,0,0);
    return;
   }
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,world.mesh.count);
   store(0,radius);compose(2,radius,world,zoom);
  }
  c.getContext('2d',{alpha:false}).drawImage(surface,0,0);
 }
}
const surface=newCanvas(),gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false});
let gpu;
surface.addEventListener('webglcontextlost',event=>{event.preventDefault();gpu=null});

surface.addEventListener('webglcontextrestored',()=>gpu=undefined)

let grain;
function finish(c,g,world){
 if(!grain){
  const a=newCanvas();a.width=a.height=256;
  const ctx=a.getContext('2d'),im=ctx.createImageData(256,256),r=dice('paper');
  for(let i=0;i<im.data.length;i+=4){
   im.data[i]=im.data[i+1]=im.data[i+2]=r()*255;im.data[i+3]=6;
  }
  ctx.putImageData(im,0,0);grain=ctx.createPattern(a,'repeat');
 }
 g.resetTransform();
 let blur=((world.soft/100)**2*23+(world.kind==='w'?2+world.fog*49:0))*c.width/1600;
 if(blur>.48){
  // Overscan keeps the blur from exposing a sharp fringe at the edge.
  let scale=Math.min(1,4/blur),pad=16;
  let w=Math.round(c.width*scale),h=Math.round(c.height*scale);
  let a=world.buffer||(world.buffer=newCanvas());
  if(a.width!==w+pad*2||a.height!==h+pad*2){a.width=w+pad*2;a.height=h+pad*2}
  const b=a.getContext('2d',{alpha:false});
  b.clearRect(0,0,a.width,a.height);
  b.drawImage(c,pad,pad,w,h);
  b.drawImage(a,pad,pad,1,h,0,pad,pad,h);
  b.drawImage(a,pad+w-1,pad,1,h,pad+w,pad,pad,h);
  b.drawImage(a,0,pad,a.width,1,0,0,a.width,pad);
  b.drawImage(a,0,pad+h-1,a.width,1,0,pad+h,a.width,pad);
  b.filter='blur('+blur*scale+'px)';b.drawImage(a,0,0);b.filter='none';
  g.drawImage(a,pad,pad,w,h,0,0,c.width,c.height);
 }
 g.fillStyle=grain;g.fillRect(0,0,c.width,c.height);
}
function progress(k){return k+.35*k*(1-k)}
function paint(c,world,turn=0){
 if(gpu)return gpu(c,world,(turn%1)*TAU);
 paint2D(c,world,turn);
}
function paint2D(c,world,turn){
 const g=c.getContext('2d',{alpha:false}),k=c.width/1600;
 g.setTransform(k,0,0,c.height/1000,0,0);
 g.translate(800,500);
 let zoom=.88+world.z*1.13;
 g.scale(world.mirror?-zoom:zoom,zoom);g.translate(-800,-500);
 world.draw(g,(turn%1)*TAU);finish(c,g,world);
}
function render(world,w,turn=0){
 const c=newCanvas();c.width=w;c.height=Math.round(w*.625);
 paint(c,world,turn);return c;
}
const classic=(()=>{
const TAU = Math.PI * 2;

/* ---------------- seeded randomness ---------------- */
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rng(str) {
  const f = mulberry32(hashStr(str));
  return {
    f, range: (a, b) => a + (b - a) * f(), int: (a, b) => Math.floor(a + (b - a + 1) * f()),
    pick: arr => arr[Math.floor(f() * arr.length)], chance: p => f() < p,
    weighted(obj) { const ks = Object.keys(obj); let tot = 0; ks.forEach(k => tot += obj[k]); let x = f() * tot; for (const k of ks) { x -= obj[k]; if (x <= 0) return k; } return ks[ks.length - 1]; }
  };
}
const randSeed = () => Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');

/* ---------------- colour science: OKLab / OKLCH ---------------- */
const s2l = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const l2s = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
function labToLin(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
function linToLab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
const lchToLab = (L, C, h) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
function labToLch(L, a, b) { let h = Math.atan2(b, a) * 180 / Math.PI; if (h < 0) h += 360; return [L, Math.hypot(a, b), h]; }
const inGamut = v => v[0] >= -1e-4 && v[0] <= 1.0001 && v[1] >= -1e-4 && v[1] <= 1.0001 && v[2] >= -1e-4 && v[2] <= 1.0001;
const wrapH = h => ((h % 360) + 360) % 360;
const hueDist = (a, b) => { const d = Math.abs(wrapH(a) - wrapH(b)); return Math.min(d, 360 - d); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function gamutMap(L, C, h) {
  L = clamp(L, 0, 1); h = wrapH(h);
  if (inGamut(labToLin(...lchToLab(L, C, h)))) return [L, C, h];
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(labToLin(...lchToLab(L, mid, h)))) lo = mid; else hi = mid; }
  return [L, lo, h];
}
function labToHex(lab) {
  return '#' + labToLin(...lab).map(v => Math.round(clamp(l2s(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('');
}
const lumLin = v => 0.2126 * clamp(v[0], 0, 1) + 0.7152 * clamp(v[1], 0, 1) + 0.0722 * clamp(v[2], 0, 1);
const contrast = (y1, y2) => (Math.max(y1, y2) + 0.05) / (Math.min(y1, y2) + 0.05);
const INK = '#121317';
const Y_INK = lumLin([s2l(0x12 / 255), s2l(0x13 / 255), s2l(0x17 / 255)]);
const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// shared with the shader: piecewise OKLab blend, softened at the joints
function rampLab(labs, pos, t) {
  t = clamp(t, 0, 1);
  let c = labs[0].slice();
  for (let i = 1; i < labs.length; i++) {
    let k = clamp((t - pos[i - 1]) / Math.max(pos[i] - pos[i - 1], 1e-4), 0, 1);
    k = k + (k * k * (3 - 2 * k) - k) * 0.5;
    c = [c[0] + (labs[i][0] - c[0]) * k, c[1] + (labs[i][1] - c[1]) * k, c[2] + (labs[i][2] - c[2]) * k];
  }
  return c;
}

/* ---------------- palette families ---------------- */
// hue: hue of the deep end; shift: hue drift from deep to bright (degrees); chroma: peak chroma range
const FAMILIES = {
  ember: { label: 'Ember', hue: [24, 34], shift: [30, 46], chroma: [0.14, 0.19], grounds: ['dark', 'light'], nouns: ['Oxblood', 'Amber', 'Kiln', 'Cinder', 'Hearth', 'Embers', 'Saffron'] },
  dawn: { label: 'Dawn', hue: [6, 20], shift: [42, 66], chroma: [0.08, 0.13], grounds: ['light'], nouns: ['Peach', 'Rose', 'Apricot', 'Blush', 'Daybreak', 'Honey', 'Petal'] },
  indigo: { label: 'Indigo night', hue: [280, 292], shift: [-26, -42], chroma: [0.12, 0.18], grounds: ['dark'], nouns: ['Indigo', 'Nightfall', 'Iris', 'Velvet', 'Orbit', 'Lapis'] },
  cobalt: { label: 'Cobalt', hue: [262, 270], shift: [-12, -24], chroma: [0.13, 0.19], grounds: ['dark', 'light'], nouns: ['Cobalt', 'Signal', 'Sky', 'Neon blue', 'Current', 'Glacier'] },
  seaglass: { label: 'Sea glass', hue: [208, 224], shift: [-34, -56], chroma: [0.06, 0.11], grounds: ['light', 'dark'], nouns: ['Sea glass', 'Lagoon', 'Spray', 'Tidepool', 'Aqua', 'Shallows'] },
  moss: { label: 'Moss and stone', hue: [52, 72], shift: [-6, 8], chroma: [0.022, 0.036], grounds: ['light', 'dark'], spark: 'whisper', whisper: [142, 150, 78], nouns: ['Stone', 'Moss', 'Flint', 'Lichen', 'Slate', 'Clay'] },
  ink: { label: 'Ink and paper', hue: [60, 80], shift: [-4, 4], chroma: [0.004, 0.012], grounds: ['light', 'dark'], spark: 'accent', accents: [30, 40, 255, 150, 330, 85], nouns: ['Ink', 'Paper', 'Graphite', 'Newsprint', 'Vellum', 'Pencil'] },
  spectrum: { label: 'Spectrum whisper', hue: [252, 296], shift: [100, 140], chroma: [0.045, 0.08], grounds: ['dark', 'light'], multi: true, nouns: ['Prism', 'Opal', 'Pearl', 'Halo', 'Mirage', 'Glass'] },
  aurora: { label: 'Aurora', hue: [292, 306], shift: [-100, -124], chroma: [0.11, 0.16], grounds: ['dark'], multi: true, nouns: ['Aurora', 'Borealis', 'Veil', 'Lumen', 'Flare', 'Drift'] },
  storm: { label: 'Storm light', hue: [178, 192], shift: [-55, -75], chroma: [0.08, 0.13], grounds: ['dark'], nouns: ['Squall', 'Thunderhead', 'Gale', 'Monsoon', 'Downpour', 'Weather'] },
  plum: { label: 'Plum', hue: [316, 330], shift: [24, 44], chroma: [0.11, 0.17], grounds: ['dark', 'light'], nouns: ['Plum', 'Mulberry', 'Fig', 'Orchid', 'Berry', 'Damson'] }
};

/* ---------------- vibes: parameter ranges ---------------- */
const VIBES = {
  cosy: { fam: { ember: 3, dawn: 2, moss: 1, plum: 1 }, dark: 0.55, L0: [0.17, 0.25], span: [0.4, 0.52], spanL: [0.24, 0.36], chroma: 0.85, shift: 0.8, stops: [3, 4], spark: 0.15, sparkOff: [45, 80], period: [28, 38], amp: 0.55, grain: 0.024, warp: 1.1, adj: ['Hearth', 'Mellow', 'Slow', 'Tender', 'Low', 'Warm'] },
  exact: { fam: { indigo: 2, cobalt: 3, seaglass: 2, ink: 2, spectrum: 1 }, dark: 0.6, L0: [0.14, 0.21], span: [0.52, 0.68], spanL: [0.34, 0.46], chroma: 0.9, shift: 0.7, stops: [3, 4], spark: 0.12, sparkOff: [40, 70], period: [20, 30], amp: 0.32, grain: 0.017, warp: 0.6, adj: ['Plumb', 'Fine', 'Clear', 'True', 'Level', 'Exact'] },
  bold: { fam: { ember: 3, cobalt: 2, plum: 2, aurora: 2, indigo: 1, storm: 1 }, dark: 1, L0: [0.12, 0.17], span: [0.66, 0.8], spanL: [0.4, 0.5], chroma: 1.15, shift: 1, stops: [4, 5], spark: 0.35, sparkOff: [50, 90], period: [14, 22], amp: 0.85, grain: 0.03, warp: 1, adj: ['Loud', 'Deep', 'Full', 'Big', 'Hot', 'Brave'] },
  calm: { fam: { dawn: 2, seaglass: 3, spectrum: 2, moss: 2, ink: 1, cobalt: 1 }, dark: 0.2, L0: [0.2, 0.27], span: [0.32, 0.42], spanL: [0.21, 0.3], chroma: 0.66, shift: 0.9, stops: [3, 4], spark: 0.08, sparkOff: [40, 70], period: [32, 40], amp: 0.45, grain: 0.015, warp: 0.8, adj: ['Still', 'Quiet', 'Pale', 'Airy', 'Hushed', 'Soft'] },
  playful: { fam: { dawn: 2, spectrum: 2, aurora: 2, plum: 2, seaglass: 1, ember: 1, storm: 1 }, dark: 0.5, L0: [0.16, 0.23], span: [0.46, 0.6], spanL: [0.28, 0.4], chroma: 1.05, shift: 1.35, stops: [4, 5], spark: 0.85, sparkOff: [90, 150], period: [12, 18], amp: 1, grain: 0.021, warp: 1.3, adj: ['Sunny', 'Fizzy', 'Jolly', 'Bouncy', 'Merry', 'Zippy'] },
  night: { fam: { indigo: 3, aurora: 2, cobalt: 2, ember: 1, spectrum: 1, plum: 1 }, dark: 1, L0: [0.1, 0.145], span: [0.62, 0.8], spanL: [0.4, 0.5], chroma: 1, shift: 1, stops: [4, 5], spark: 0.3, sparkOff: [50, 100], period: [22, 34], amp: 0.65, grain: 0.03, warp: 1, adj: ['Midnight', 'Late', 'Lunar', 'Starlit', 'Dim', 'Owl'] }
};
const VIBE_KEYS = Object.keys(VIBES);
function vibeDef(key) {
  const parts = String(key).split('+').filter(k => VIBES[k]);
  if (!parts.length) parts.push('calm');
  if (parts.length === 1) return Object.assign({ key: parts[0] }, VIBES[parts[0]]);
  const A = VIBES[parts[0]], B = VIBES[parts[1]], out = { key: parts.join('+') };
  for (const k of Object.keys(A)) {
    const a = A[k], b = B[k];
    if (k === 'fam') { out.fam = Object.assign({}, a); for (const f in b) out.fam[f] = (out.fam[f] || 0) + b[f]; }
    else if (k === 'adj') out.adj = a.concat(b);
    else if (b === undefined) out[k] = a;
    else if (Array.isArray(a)) out[k] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    else out[k] = (a + b) / 2;
  }
  out.stops = [Math.round(out.stops[0]), Math.round(out.stops[1])];
  return out;
}

/* ---------------- forms ---------------- */
// dark: form needs a dark ground. top: label corner is top left instead of bottom left.
const FORMS = {
  soft: { label: 'Soft field', dark: false, top: false },
  studio: { label: 'Studio backdrop', dark: false, top: true },
  edge: { label: 'Edge glow', dark: true, top: true },
  fluted: { label: 'Fluted glass', dark: false, top: true },
  dots: { label: 'Dot screen', dark: true, top: false },
  arc: { label: 'Arc', dark: true, top: true },
  contour: { label: 'Contour bands', dark: false, top: false },
  halo: { label: 'Halo border', dark: false, top: false, inset: true },
  sky: { label: 'Painted sky', dark: true, top: true, painted: true },
  water: { label: 'Painted water', dark: true, top: true, painted: true },
  canopy: { label: 'Painted canopy', dark: true, top: true, painted: true }
};
const FORM_KEYS = Object.keys(FORMS);
const AFFINITY = {
  cosy: { sky: 1, water: 1, canopy: 1, studio: 3, soft: 3, halo: 2, fluted: 2, contour: 1, edge: 1 },
  exact: { sky: 1, water: 1, canopy: 1, dots: 3, contour: 2, fluted: 2, edge: 2, arc: 1, soft: 1, halo: 1 },
  bold: { sky: 1, water: 1, canopy: 1, fluted: 3, arc: 2, studio: 2, edge: 2, dots: 1, soft: 1 },
  calm: { sky: 1, water: 1, canopy: 1, soft: 3, halo: 3, studio: 2, contour: 2, fluted: 1 },
  playful: { sky: 1, water: 1, canopy: 1, dots: 2, soft: 3, edge: 2, contour: 2, fluted: 1, halo: 1 },
  night: { sky: 1, water: 1, canopy: 1, arc: 3, edge: 3, dots: 2, soft: 2, fluted: 1, halo: 1 }
};

/* ---------------- palette builder with checks and repairs ---------------- */
function isMud(L, C, h) { return h >= 78 && h <= 130 && L >= 0.3 && L <= 0.7 && C >= 0.035 && C <= 0.15; }
// warm low chroma mid darks read as brown sludge
function isBrown(L, C, h) { return h >= 35 && h <= 85 && L >= 0.27 && L <= 0.56 && C >= 0.028 && C < 0.085; }

// the blend from a spark into any stop must not pass through olive or brown, and sparks never sit in yellow green
function sparkPathClean(stops, sl, sc, hh) {
  if (hh >= 84 && hh <= 136) return false;
  const sp = lchToLab(...gamutMap(sl, sc, hh));
  for (const q of stops) {
    const b = lchToLab(...q);
    for (const k of [0.25, 0.5, 0.75]) { const c = labToLch(...b.map((v, j) => v + (sp[j] - v) * k)); if (isMud(c[0], c[1], c[2]) || isBrown(c[0], c[1], c[2])) return false; }
  }
  return true;
}
function genStops(p) {
  const out = [];
  for (let i = 0; i < p.n; i++) {
    const t = i / (p.n - 1);
    const L = p.L0 + (p.L1 - p.L0) * Math.pow(t, p.gamma);
    let h = wrapH(p.hueA + p.shift * t);
    if (p.mudFix && h >= 76 && h <= 132) h = h < 104 ? 72 : 138;
    const bell = 0.38 + 0.62 * Math.sin(Math.PI * (0.08 + 0.86 * t));
    const C = p.cPeak * bell * (p.cScale[i] || 1);
    out.push(gamutMap(L, C, h));
  }
  return out;
}

function buildPalette(pseed, vibeKey, form, hue) {
  const V = vibeDef(vibeKey);
  const r = rng('p|' + pseed + '|' + V.key + '|' + (hue == null ? '' : hue));
  let fam = Object.assign({}, V.fam);
  if (hue != null) {
    const near = {};
    for (const k in fam) {
      const F = FAMILIES[k];
      const mids = [F.hue[0] + F.shift[0] / 2, F.hue[1] + F.shift[1] / 2, (F.hue[0] + F.hue[1]) / 2 + (F.shift[0] + F.shift[1]) / 4];
      if (mids.some(m => hueDist(m, hue) <= 32)) near[k] = fam[k];
    }
    if (Object.keys(near).length) fam = near;
  }
  const famKey = r.weighted(fam);
  const F = FAMILIES[famKey];
  let ground = r.chance(V.dark) ? 'dark' : 'light';
  if (!F.grounds.includes(ground)) ground = F.grounds[0];
  if (FORMS[form] && FORMS[form].dark) ground = 'dark';

  const p = { n: r.int(V.stops[0], V.stops[1]), gamma: r.range(0.85, 1.3), cScale: [] };
  p.shift = r.range(F.shift[0], F.shift[1]) * (F.multi ? Math.min(V.shift, 1.15) : V.shift);
  if (famKey === 'spectrum' && r.chance(0.5)) p.shift = -p.shift * 0.95;   // cool way round toward mint, or warm way toward peach
  if (!F.multi) p.shift = clamp(p.shift, -70, 70);
  if (!F.multi && F.chroma[1] >= 0.05 && Math.abs(p.shift) < 24) p.shift = (p.shift < 0 ? -1 : 1) * r.range(24, 32);
  p.hueA = r.range(F.hue[0], F.hue[1]);
  if (hue != null) p.hueA = hue - p.shift / 2 + r.range(-6, 6);
  if (F.multi) p.n = Math.max(p.n, Math.min(5, Math.ceil(Math.abs(p.shift) / 50) + 1));
  p.cPeak = Math.max(r.range(F.chroma[0], F.chroma[1]) * V.chroma, F.chroma[0] * (F.multi ? 0.95 : 0.8));
  if (famKey === 'spectrum' && ground === 'dark') p.cPeak = Math.max(p.cPeak * 1.45, 0.075);   // low chroma on black reads murky
  const painted = !!(FORMS[form] && FORMS[form].painted), nightV = V.key.indexOf('night') >= 0;
  const lightLed = FORMS[form] && FORMS[form].dark && !painted;   // edge, arc, dots: light is the subject
  if (painted) {
    p.cPeak = Math.max(p.cPeak, 0.075);
    // warm families paint a dusk sky: violet rose overhead warming to peach and gold
    if (form !== 'canopy' && hue == null && (famKey === 'ember' || famKey === 'dawn')) { p.hueA = r.range(318, 340); p.shift = r.range(55, 72); }
  }
  if (ground === 'dark') {
    p.L0 = r.range(V.L0[0], V.L0[1]);
    if (lightLed) p.L0 = Math.min(p.L0, r.range(0.1, 0.16));
    p.L1 = Math.min(0.955, p.L0 + r.range(V.span[0], V.span[1]));
    if (lightLed || F.chroma[1] < 0.05) p.L1 = Math.max(p.L1, r.range(0.8, 0.9));
    if (painted) { p.L0 = nightV ? r.range(0.12, 0.17) : r.range(0.2, 0.28); p.L1 = Math.max(p.L1, r.range(0.93, 0.965)); }
  }
  else { p.L1 = r.range(0.935, 0.972); p.L0 = Math.max(0.5, p.L1 - r.range(V.spanL[0], V.spanL[1])); }

  // spark: a small area of a further hue
  let spark = null, sparkAmt = 0;
  if (F.spark || r.chance(V.spark)) {
    let sl, sc, sh;
    if (F.spark === 'accent') { sh = r.pick(F.accents); sc = r.range(0.11, 0.15); sl = r.range(0.6, 0.72); }
    else if (F.spark === 'whisper') { sh = r.pick(F.whisper) + r.range(-4, 4); sc = r.range(0.045, 0.07); sl = ground === 'dark' ? r.range(0.55, 0.68) : r.range(0.62, 0.72); }
    else {
      const off = r.range(V.sparkOff[0], V.sparkOff[1]), sign = r.chance(0.5) ? 1 : -1;
      sc = Math.min(p.cPeak * r.range(0.75, 1.0), 0.15);
      sl = ground === 'dark' ? r.range(0.64, 0.8) : r.range(0.64, 0.76);
      sh = null;
      for (const sg of [sign, -sign]) { const hh = wrapH(p.hueA + p.shift / 2 + off * sg); if (sparkPathClean(genStops(p), sl, sc, hh)) { sh = hh; break; } }
    }
    if (sh != null && F.spark === 'accent' && !sparkPathClean(genStops(p), sl, sc, sh)) sh = 30;
    if (sh != null) {
      spark = gamutMap(sl, sc, sh);
      sparkAmt = F.spark === 'whisper' ? r.range(0.3, 0.5) : r.range(0.5, 0.85);
    }
  }

  if (painted) {
    // one warm accent light, complementary to the sky: lemon or peach on cool skies, gold on rose and violet, rose on warm ones
    const body = wrapH(p.hueA + p.shift / 2), night = V.key.indexOf('night') >= 0;
    const ah = body >= 160 && body <= 300 ? r.pick([102, 96, 62]) : (body > 300 || body < 25) ? r.pick([78, 58]) : body < 75 ? r.pick([350, 338]) : r.pick([352, 320, 12]);
    spark = gamutMap(night ? 0.86 : 0.91, night ? 0.07 : 0.15, ah); sparkAmt = r.range(0.55, 0.8);
  }
  const label = ground === 'dark' ? 'light' : 'dark';
  const checks = [];
  let stops, labs, pos, cap = 1;
  for (let iter = 0; iter < 14; iter++) {
    stops = genStops(p);
    labs = stops.map(s => lchToLab(...s));
    let issue = null;
    // 1 neighbouring stops must be distinct
    for (let i = 1; i < labs.length && !issue; i++) if (dE(labs[i - 1], labs[i]) < 0.045) issue = 'close';
    if (issue) { checks.push(issue); if (ground === 'dark') p.L1 = Math.min(0.96, p.L1 + 0.04); else p.L0 = Math.max(0.45, p.L0 - 0.04); if (p.n > 3 && iter > 3) p.n--; continue; }
    // 2 olive mud anywhere along the blend
    const ord = ground === 'dark' ? labs : labs.slice().reverse();
    pos = ord.map((_, i) => i / (ord.length - 1));
    for (let k = 0; k <= 32 && !issue; k++) { const c = labToLch(...rampLab(ord, pos, k / 32)); if (isMud(c[0], c[1], c[2])) issue = 'mud'; }
    if (issue) { checks.push(issue); if (!p.mudFix) p.mudFix = true; else p.cPeak *= 0.8; continue; }
    // brown: count how much of the blend sits in muddy browns
    let brown = 0;
    for (let k = 0; k <= 32; k++) { const c = labToLch(...rampLab(ord, pos, k / 32)); if (isBrown(c[0], c[1], c[2])) brown++; }
    if (brown > 4 && famKey !== 'moss') { checks.push('brown'); p.browns = (p.browns || 0) + 1; if (p.browns <= 2) p.cPeak = Math.min(0.2, p.cPeak * 1.25); else { p.L0 = Math.max(0.09, p.L0 - 0.04); p.gamma = Math.max(0.6, p.gamma - 0.12); p.L1 = Math.min(0.95, p.L1 + 0.03); } continue; }
    // 3 grey middles between chromatic neighbours
    for (let i = 1; i < labs.length && !issue; i++) {
      const a = stops[i - 1][1], b = stops[i][1];
      if (a > 0.05 && b > 0.05) { const mid = labToLch(...labs[i - 1].map((v, j) => (v + labs[i][j]) / 2)); if (mid[1] < 0.62 * Math.min(a, b)) issue = 'grey'; }
    }
    if (issue) { checks.push(issue); p.shift *= 0.78; continue; }
    // 4 neon clash: two loud colours far apart in hue
    for (let i = 1; i < stops.length && !issue; i++) if (stops[i - 1][1] > 0.16 && stops[i][1] > 0.16 && hueDist(stops[i - 1][2], stops[i][2]) > 45) issue = 'neon';
    if (issue) { checks.push(issue); p.cPeak *= 0.85; continue; }
    const maxC = Math.max(...stops.map(s => s[1]));
    const body = stops[Math.floor(stops.length / 2)];
    if (spark && !painted && spark[1] > 0.115 && maxC > 0.115 && hueDist(spark[2], body[2]) > 95) { checks.push('neon'); spark = gamutMap(Math.min(0.86, spark[0] + 0.05), 0.095, spark[2]); continue; }
    // 5 flat ramp
    const span = dE(labs[0], labs[labs.length - 1]);
    const mono = maxC < 0.05;
    if (span < (ground === 'dark' ? (mono ? 0.46 : 0.3) : (mono ? 0.24 : 0.19))) { checks.push('flat'); if (ground === 'dark') p.L1 = Math.min(0.96, p.L1 + 0.05); else { p.L0 = Math.max(0.45, p.L0 - 0.04); p.cPeak *= 1.1; } continue; }
    // 6 label contrast: find how much light the label corner may hold
    cap = labelCap(ord, pos, label);
    if (cap < 0.34) { checks.push('label'); if (ground === 'dark') { p.L0 = Math.max(0.08, p.L0 - 0.025); p.gamma = Math.min(1.6, p.gamma + 0.08); } else { p.L1 = Math.min(0.98, p.L1 + 0.008); p.gamma = Math.max(0.6, p.gamma - 0.08); } continue; }
    break;
  }
  // ramp order: ground first, subject last
  const ordStops = ground === 'dark' ? stops : stops.slice().reverse();
  const ordLabs = ordStops.map(s => lchToLab(...s));
  pos = ordLabs.map((_, i) => i / (ordLabs.length - 1));
  cap = labelCap(ordLabs, pos, label);
  return {
    family: famKey, familyLabel: F.label, nouns: F.nouns, ground, label, cap,
    stops: ordStops.map((s, i) => ({ l: s[0], c: s[1], h: s[2], lab: ordLabs[i], hex: labToHex(ordLabs[i]) })),
    pos,
    spark: spark ? { l: spark[0], c: spark[1], h: spark[2], lab: lchToLab(...spark), hex: labToHex(lchToLab(...spark)), amt: sparkAmt } : null,
    checks
  };
}
function labelCap(labs, pos, label) {
  const Yt = label === 'light' ? 1 : Y_INK;
  const ok = t => contrast(lumLin(labToLin(...rampLab(labs, pos, t))), Yt) >= 4.85;
  if (!ok(0)) return 0;
  let lo = 0, hi = 1;
  const allOk = t => { for (let k = 0; k <= 10; k++) if (!ok(t * k / 10)) return false; return true; };
  if (allOk(1)) return 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (allOk(m)) lo = m; else hi = m; }
  return lo;
}

/* ---------------- form parameters ---------------- */
// painted sky per vibe: zenith and horizon positions on the ramp, lit top, tonal bands, speck density
const SKY = { cosy: [0.4, 0.74, 0.95, 4, 0], exact: [0.42, 0.72, 0.97, 3, 0], bold: [0.33, 0.7, 1, 4, 0.025], calm: [0.56, 0.83, 0.98, 3, 0], playful: [0.45, 0.78, 0.98, 5, 0.04], night: [0.1, 0.36, 0.74, 4, 0.03] };
function skyVibe(key) { const parts = key.split('+').map(k => SKY[k] || SKY.calm); return parts[0].map((v, i) => parts.reduce((a, q) => a + q[i], 0) / parts.length); }
function buildForm(fseed, vibeKey, form) {
  const V = vibeDef(vibeKey);
  const r = rng('f|' + fseed + '|' + form + '|' + V.key);
  const period = Math.round(r.range(V.period[0], V.period[1]));
  const amp = V.amp * r.range(0.85, 1.1);
  let grain = V.grain * r.range(0.9, 1.15);
  const seed = r.range(0, 60);
  const exact = V.key.indexOf('exact') >= 0, calm = V.key.indexOf('calm') >= 0, playful = V.key.indexOf('playful') >= 0;
  let P = [0, 0, 0, 0], Q = [0, 0, 0, 0], Rr = [0, 0, 0, 0];
  const deg = d => d * Math.PI / 180;
  switch (form) {
    case 'soft':
      P = [r.int(3, playful ? 4 : 3), r.range(0.3, 0.46) * (calm ? 1.2 : 1), r.range(0.14, 0.3), deg(r.range(25, 65))];
      Q = [r.range(0.1, 0.24) * V.warp, r.range(0.5, 0.85), r.range(0.45, 0.8), r.range(0.2, 0.3)];
      break;
    case 'studio':
      P = [r.range(0.26, 0.36), r.range(0.42, 0.6), r.range(0.1, 0.2), r.range(0.82, 1.0)];
      Q = [r.range(0.45, 0.7), 0, 0, 0];
      break;
    case 'edge':
      P = [r.range(0.16, 0.3), r.range(0.55, 0.82), r.range(0.12, 0.28) * (exact ? 0.6 : 1), r.range(0.25, 0.6)];
      Q = [0, 0, 0, 0];
      break;
    case 'fluted':
      P = [exact ? r.int(18, 26) : r.int(9, 18), r.range(0.35, 0.85), 0, deg(r.range(-65, -15))];
      Q = [r.range(0.1, 0.2), 0, 1, 0];
      break;
    case 'dots':
      P = [exact ? r.int(70, 96) : r.int(46, 76), r.range(1.3, 2.4), playful ? r.range(0.18, 0.32) : r.range(0.06, 0.16), deg(r.range(25, 65))];
      Q = [0, 0, 0, 0];
      grain *= 0.7;
      break;
    case 'arc':
      P = [r.range(1.3, 2.6), r.range(0.3, 0.46), r.range(0.006, 0.013), r.range(4, 9)];
      Q = [r.range(-0.5, 0.5), r.range(-0.12, 0.12), 0, 0];
      grain = Math.max(grain, 0.045) * r.range(1, 1.3);
      break;
    case 'sky': case 'water': {
      const sv = skyVibe(V.key);
      const mode = form === 'water' ? r.pick(['mid', 'mid', 'low']) : r.pick(['mid', 'mid', 'low', 'none']);
      const yH = mode === 'mid' ? r.range(0.36, 0.55) : mode === 'low' ? r.range(0.16, 0.26) : -0.12;
      P = [yH, mode === 'none' ? r.range(0.6, 0.8) : r.range(0.32, 0.5), r.range(0.85, 1.25), deg(r.range(55, 125))];
      Q = [sv[0] + r.range(-0.03, 0.03), sv[1] + r.range(-0.03, 0.03), 0, Math.round(sv[3])];
      Rr = [0, sv[2], sv[4] > 0 && r.chance(0.7) ? sv[4] : 0, 0];
      break;
    }
    case 'canopy': {
      const sv = skyVibe(V.key);
      P = [deg(r.pick([r.range(55, 75), r.range(105, 125)])), r.range(0.3, 0.7), r.range(0.85, 1.2), deg(r.range(50, 130))];
      Q = [clamp(sv[1] + 0.02, 0.6, 0.85) + r.range(-0.03, 0.03), 0.95, r.range(0.43, 0.5), Math.round(sv[3])];
      Rr = [0, sv[2], 0, 0];
      break;
    }
    case 'halo':
      P = [r.range(0.07, 0.11), r.range(0.05, 0.09), r.range(0, TAU), r.range(0.6, 1)];
      Q = [0, 0, 0, 0];
      break;
    case 'contour':
      P = [r.int(exact ? 8 : 6, exact ? 12 : 9), r.range(1.0, 1.9), r.range(0.04, 0.1), deg(r.range(25, 65))];
      Q = [r.range(0.08, 0.16), 0, 0, 0];
      break;
  }
  return { period, amp, grain, seed, P, Q, Rr, labelTop: FORMS[form].top ? 1 : 0, offset: r.range(0, period) };
}

/* ---------------- the generator ---------------- */
function gradient(seed, vibe, form, opts) {
  opts = opts || {};
  if (typeof seed === 'string' && seed.indexOf('ma1.') === 0) return fromString(seed);
  vibe = vibe || 'calm';
  if (!FORMS[form]) form = rng('form|' + seed + '|' + vibe).weighted(AFFINITY[vibe.split('+')[0]] || AFFINITY.calm);
  const pseed = clean(opts.paletteSeed != null ? opts.paletteSeed : seed);
  const fseed = clean(opts.formSeed != null ? opts.formSeed : seed);
  const hue = opts.hue == null ? null : Math.round(opts.hue);
  const pal = buildPalette(pseed, vibe, form, hue);
  const fm = buildForm(fseed, vibe, form);
  const nr = rng('n|' + pseed + '|' + fseed + '|' + vibe);
  const V = vibeDef(vibe);
  const name = nr.pick(V.adj) + ' ' + nr.pick(pal.nouns);
  const rec = Object.assign({ v: 1, vibe, form, pseed, fseed, hue, name }, pal, fm);
  rec.str = 'ma1.' + vibe + '.' + form + '.' + pseed + '.' + fseed + (hue == null ? '' : '.h' + hue);
  return rec;
}
function clean(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || '0'; }
function fromString(str) {
  const p = String(str).trim().split('.');
  if (p[0] !== 'ma1' || p.length < 5) throw new Error('Not a gradient recipe: ' + str);
  const hue = p[5] && p[5][0] === 'h' ? +p[5].slice(1) : null;
  return gradient(p[3], p[1], p[2], { formSeed: p[4], hue });
}

/* ---------------- CSS fallback ---------------- */
function rampHex(rec, t) { return labToHex(rampLab(rec.stops.map(s => s.lab), rec.pos, t)); }
function hexLin(h) { const n = parseInt(h.slice(1), 16); return [s2l((n >> 16) / 255), s2l((n >> 8 & 255) / 255), s2l((n & 255) / 255)]; }
const VERT = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*0.5+0.5;gl_Position=vec4(a,0.,1.);}';
const COMMON = `precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime,uPeriod,uAmp,uGrain,uCap,uSparkAmt,uSeed,uLabelOn,uLabelTop,uN,uInvert;
uniform vec3 uStops[5];
uniform float uPos[5];
uniform vec3 uSpark;
uniform vec4 uP,uQ,uR;
#define TAU 6.2831853
float hash1(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float hashF(float n){return fract(sin(n*12.9898+uSeed*7.137)*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);vec2 o=vec2(uSeed,uSeed*1.7);
 float a=hash1(i+o),b=hash1(i+vec2(1.,0.)+o),c=hash1(i+vec2(0.,1.)+o),d=hash1(i+vec2(1.,1.)+o);
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p){float s=0.,a=0.5;for(int i=0;i<3;i++){s+=a*vnoise(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s/0.875;}
vec3 ramp(float t){t=clamp(t,0.,1.);vec3 c=uStops[0];
 for(int i=1;i<5;i++){if(float(i)<uN){float a=uPos[i-1],b=uPos[i];float k=clamp((t-a)/max(b-a,1e-4),0.,1.);k=k+(k*k*(3.-2.*k)-k)*0.5;c=mix(c,uStops[i],k);}}
 return c;}
vec3 lab2rgb(vec3 c){
 float l_=c.x+0.3963377774*c.y+0.2158037573*c.z;float m_=c.x-0.1055613458*c.y-0.0638541728*c.z;float s_=c.x-0.0894841775*c.y-1.2914855480*c.z;
 float l=l_*l_*l_,m=m_*m_*m_,s=s_*s_*s_;
 vec3 lin=vec3(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s);
 lin=clamp(lin,0.,1.);
 return mix(lin*12.92,1.055*pow(lin,vec3(1./2.4))-0.055,step(vec3(0.0031308),lin));}
float labelMask(vec2 uv){float y=mix(uv.y,1.-uv.y,uLabelTop);
 return (1.-smoothstep(0.55,0.86,uv.x))*(1.-smoothstep(0.3,0.62,y))*uLabelOn;}
`;
const FIELDS = {
soft: `float field(vec2 uv,float asp,float ph,out float sp){
 vec2 p=vec2(uv.x*asp,uv.y);vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.6;
 p+=uQ.x*(vec2(vnoise(p*1.3+co+3.1),vnoise(p*1.3-co+7.7))-0.5);
 float s=0.;
 for(int i=0;i<4;i++){float fi=float(i);if(fi<uP.x){
  vec2 c=fi<0.5?vec2(0.6+0.28*hashF(1.),0.56+0.3*hashF(2.)):vec2(0.08+0.84*hashF(fi*3.1+1.),0.08+0.84*hashF(fi*5.7+2.));
  c.x*=asp;
  float r=uP.y*(0.75+0.5*hashF(fi*9.3+3.))*(fi<0.5?1.15:1.);
  float k1=hashF(fi+11.)<0.5?1.:2.;
  vec2 off=uAmp*0.15*vec2(cos(ph*k1+fi*2.1)*asp,sin(ph+fi*1.3));
  float d=length(p-c-off);
  s+=(fi<0.5?1.:0.5+0.45*hashF(fi*4.4+5.))*exp(-d*d/(r*r));}}
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 float base=clamp(dot(uv-0.5,ld)+0.5,0.,1.);
 float f=1.-exp(-1.7*s);
 f=clamp(mix(f,base,uP.z),0.,1.);
 vec2 c0=vec2((0.6+0.28*hashF(1.))*asp,0.56+0.3*hashF(2.));
 vec2 sc=c0+vec2((uQ.y-0.68)*0.6*asp,(uQ.z-0.62)*0.6)+uAmp*0.1*vec2(sin(ph*2.+1.)*asp,cos(ph+2.));
 float sd=length(p-sc);
 sp=0.75*exp(-sd*sd/(uQ.w*uQ.w))*smoothstep(0.25,0.8,f);
 return f;}`,
studio: `float field(vec2 uv,float asp,float ph,out float sp){
 float hz=uP.x+0.012*uAmp*sin(ph);
 vec2 spot=vec2(uP.y+0.1*uAmp*sin(ph),0.56+0.04*uAmp*cos(ph*2.));
 vec2 d=(uv-spot)*vec2(asp*0.62,0.85);
 float wall=0.14+0.62*exp(-dot(d,d)/(uP.z*2.2));
 wall*=1.-0.45*smoothstep(0.45,1.05,uv.y);
 float fy=clamp(uv.y/hz,0.,1.);
 vec2 pd=(uv-vec2(spot.x,hz*0.4))*vec2(asp*0.5,2.2);
 float pool=exp(-dot(pd,pd)*1.6);
 float flo=(0.5+0.32*pow(1.-fy,0.8)+0.2*pool)*uP.w;
 float t=smoothstep(hz+0.12,hz-0.1,uv.y);
 float f=mix(wall,max(wall,flo),t);
 float sx=abs(uv.x-0.5)*2.;
 f*=1.-uQ.x*(0.55*smoothstep(0.35,1.,sx)+0.45*smoothstep(0.55,1.,uv.y))*(1.-0.6*t);
 float side=uSeed>30.?uv.x:1.-uv.x;
 sp=exp(-pow((1.-side)/0.32,2.))*(1.-0.7*t)*smoothstep(0.15,0.5,f)*0.7;
 if(uInvert>0.5)f=0.12+0.8*(1.-f);
 return clamp(f,0.,1.);}`,
edge: `float field(vec2 uv,float asp,float ph,out float sp){
 float x=uv.x,y=uv.y;
 float bx=uP.y+0.07*uAmp*sin(ph);
 float h=uP.x*(1.+0.22*uAmp*sin(ph+x*3.5+uSeed));
 h+=uP.z*exp(-pow((x-bx)/0.17,2.))*(0.85+0.15*cos(ph*2.));
 float g=exp(-y/max(h,0.03));
 float side=mix(0.45,1.,smoothstep(0.,0.2,x)*smoothstep(1.,0.8,x));
 float line=exp(-pow((y-0.028)/0.007,2.))*uP.w*side;
 float f=clamp(g*side*0.97+line,0.,1.);
 float sx=1.-bx+0.05*uAmp*cos(ph);
 sp=exp(-pow((x-sx)/0.13,2.))*g*1.2;
 return f;}`,
fluted: `float field(vec2 uv,float asp,float ph,out float sp){
 float N=uP.x;float sx=uv.x*N;float id=floor(sx);float s=fract(sx);
 float rnd=hashF(id*1.7+3.);
 float rx=(id+0.5+(s-0.5)*uP.y)/N;
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 vec2 q=vec2(rx,uv.y+(rnd-0.5)*0.1);
 float dd=dot(q-0.5,ld);
 float base=clamp(dd*1.05+0.42,0.,1.);base=base*base*(3.-2.*base);
 float pos=mix(-0.95,0.95,fract(uTime/uPeriod));
 float band=exp(-pow((dd-pos)/uQ.x,2.))*uAmp;
 float shade=mix(0.5,1.06,smoothstep(0.,1.,s))*(0.86+0.28*rnd);
 float f=(base*0.92+band*0.42)*shade;
 f*=0.72+0.28*smoothstep(0.,0.06,s);
 sp=band*smoothstep(0.4,1.,s);
 return clamp(f,0.,1.);}`,
dots: `float field(vec2 uv,float asp,float ph,out float sp){
 float N=uP.x;
 vec2 g=vec2(uv.x*N,uv.y*N/asp);
 float row=floor(g.y);float odd=mod(row,2.);
 g.x+=odd*0.5;
 vec2 id=floor(g);vec2 cu=fract(g)-0.5;
 vec2 c=vec2((id.x+0.5-odd*0.5)/N,(id.y+0.5)*asp/N);
 vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.55;
 vec2 pp=vec2(c.x*asp,c.y)*uP.y;
 float v=fbm(pp+co+1.3*fbm(pp*0.7-co+4.));
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 v=mix(v,dot(c-0.5,ld)+0.5,0.35);
 v=smoothstep(0.28,0.78,v);
 float jit=(hashF(id.x*13.1+id.y*7.3)-0.5)*uP.z;
 float r=mix(0.1,0.47,v);
 float aa=1.2*N/uRes.x;
 float dm=1.-smoothstep(r-aa,r+aa,length(cu));
 sp=dm*step(0.93,hashF(id.x*3.7+id.y*11.9+5.))*v;
 return dm*clamp(v*0.94+0.07+jit,0.,1.);}`,
arc: `float field(vec2 uv,float asp,float ph,out float sp){
 float R=uP.x;
 float top=uP.y+0.012*uAmp*sin(ph);
 vec2 c=vec2(0.5+uQ.y,top-R);
 vec2 p=vec2((uv.x-c.x)*asp,uv.y-c.y);
 float d=length(p)-R;
 float w=uP.z;
 float core=exp(-pow(d/w,2.));
 float halo=d>0.?exp(-d/(w*uP.w)):exp(d/(w*1.6));
 float ang=atan(p.x,p.y);
 float along=ang*R;
 float span=1.-smoothstep(0.25,1.1,abs(along)/max(asp,1.));
 float fa=(uQ.x+0.22*uAmp*sin(ph))/R;
 vec2 fp=vec2(sin(fa),cos(fa))*R;
 float fd=length(p-fp);
 float flare=0.75*exp(-fd*fd/0.0025)+0.4*exp(-fd/0.09)+0.25*exp(-pow((along-fa*R)/0.25,2.))*core;
 float f=(core*0.95+halo*0.45)*mix(0.3,1.,span)+flare*0.85;
 f+=d<0.?0.05*exp(d*5.):0.;
 sp=flare*0.9+halo*0.35*(0.5+0.5*sin(along*3.+ph));
 return clamp(f,0.,1.);}`,
halo: `float field(vec2 uv,float asp,float ph,out float sp){
 vec2 p=(uv-0.5)*vec2(asp,1.);
 float m=uP.x;vec2 hs=vec2(asp*0.5-m,0.5-m);float rad=uP.y;
 vec2 q=abs(p)-hs+rad;float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
 float ang=atan(p.y,p.x);
 vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.45;
 float n=fbm(p*1.6+co+3.);
 float a=0.5+0.5*sin(ang+uP.z+ph);
 float t=mix(0.3,1.,clamp(0.55*a+0.6*n-0.1,0.,1.));
 float band=smoothstep(-0.01,0.03,sd);
 float outer=1.-0.3*smoothstep(m*0.5,m*1.2,sd);
 float inner=(1.-band)*exp(sd/0.045)*0.55;
 float f=t*(band*outer*uP.w+inner);
 sp=band*smoothstep(0.62,0.95,n)*0.7;
 return clamp(f,0.,1.);}`,
contour: `float field(vec2 uv,float asp,float ph,out float sp){
 vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.35;
 vec2 p=vec2(uv.x*asp,uv.y)*uP.y;
 float v=fbm(p+co+0.6*fbm(p*0.8-co+2.));
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 v=clamp(mix(v,dot(uv-0.5,ld)+0.5,0.42),0.,1.);
 v=smoothstep(0.12,0.88,v);
 float B=uP.x;float x=v*B;float b=floor(x);float e=fract(x);
 float f=mix(b/(B-1.),(b+1.)/(B-1.),smoothstep(1.-uQ.x,1.,e));
 float line=1.-smoothstep(0.,0.07,min(e,1.-e));
 f=clamp(f+line*uP.z,0.,1.);
 sp=line*step(0.6,hashF(b+2.));
 return f;}`
};
// painted light: sky, water and canopy share one technique.
// flat tonal steps with definite edges, smooth gradient across the whole and inside each step; light is the subject.
const PAINT = `float poster(float x,float n,float e){x=clamp(x,0.,1.);float y=x*(n-1.);float b=floor(y);return mix((b+smoothstep(0.5-e,0.5+e,y-b))/(n-1.),x,0.22);}
vec2 wob(vec2 p,float fq,float a){return p+(vec2(vnoise(p*fq),vnoise(p*fq+vec2(5.2,1.3)))-0.5)*a;}
`;
const SKYCORE = `// a cumulus bank: round puffs on a jittered grid under a noise envelope, cut flat at the base. returns cover, light, rim
vec3 bank(vec2 p,float base,float w,float topH,float k,vec3 L,float aa){
 if(p.y<base-0.01)return vec3(0.);
 vec2 g=vec2(p.x/w,(p.y-base)/(w*0.75));vec2 gi=floor(g);
 // soft union of the puffs, so lobes merge into one lit mass instead of separate pebbles
 float ed=-9.,acc=0.,hra=0.;vec2 gr=vec2(0.);float kz=7./w;
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
  vec2 c=gi+vec2(float(i),float(j));
  if(c.y<0.)continue;
  float h1=hash1(c+vec2(k*17.,3.)),h2=hash1(c*1.7+vec2(5.,k*5.)),h3=hash1(c*2.3+vec2(k*9.,7.));
  float env=topH*smoothstep(0.22,0.8,vnoise(vec2(c.x*0.21+k*11.,k*3.)));
  float cy=(c.y+0.25+0.5*h2)*w*0.75;
  if(cy>env)continue;
  vec2 ctr=vec2((c.x+0.2+0.6*h1)*w,base+cy);
  float r=w*(0.62+0.45*h3)*(1.-0.32*cy/max(env,1e-3));
  vec2 d=p-ctr;float dl=length(d);
  ed=max(ed,r-dl);
  float z2=r*r-dl*dl;if(z2<=0.)continue;
  float z=max(sqrt(z2),r*0.12);
  float e=exp(kz*(z-cy*0.1-w));
  acc+=e;gr+=e*(-d/z);hra+=e*clamp((cy+d.y)/max(env,w),0.,1.);
 }}
 if(ed<=0.||acc<=0.)return vec3(0.);
 gr/=acc;float hr=hra/acc;
 vec3 n=normalize(vec3(-gr,1.));
 float cov=smoothstep(0.,aa,ed)*smoothstep(base-aa*0.5,base+aa*0.5,p.y);
 float lt=clamp(dot(n,L)*0.55+hr*0.5+0.1,0.,1.)*mix(0.55,1.,smoothstep(0.,w*0.9,p.y-base));
 float rim=(1.-smoothstep(aa*0.6,aa*4.,ed))*smoothstep(0.05,0.55,dot(normalize(n.xy+1e-5),L.xy));
 return vec3(cov,lt,rim);}
float specks(vec2 uv,float asp,float ph){
 if(uR.z<=0.)return 0.;
 vec2 gp=vec2(uv.x*asp,uv.y)*230.;vec2 id=floor(gp);vec2 cu=fract(gp)-0.5;
 float tr=9.;
 for(int k=0;k<2;k++){float fk=float(k);float yc=0.58+0.22*fk+0.07*sin(uv.x*asp*(2.2+fk)+hashF(fk+20.)*6.28+ph);tr=min(tr,abs(uv.y-yc));}
 float band=1.-smoothstep(0.,0.045*(0.55+0.45*sin(uv.x*asp*3.1+hashF(31.)*6.28)),tr);
 float on=step(1.-band*uR.z*10.,hash1(id+vec2(uSeed*13.,1.)));
 return on*(1.-smoothstep(0.16,0.32,length(cu)));}
float upperSky(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec3 L=normalize(vec3(cos(uP.w),sin(uP.w),0.75));
 float y0=max(yH,0.);
 float ys=clamp((uv.y-y0)/max(1.-y0,0.15),0.,1.);
 float f=mix(Hh,Z,pow(ys,0.8));
 float shF=mix(Z,Hh,0.42);
 sp=0.;
 vec2 p=vec2(uv.x*asp,uv.y);float aa=1.6/uRes.y;
 for(int k=0;k<3;k++){float fk=float(k);
  float w=uP.z*(0.022+0.022*fk);
  vec2 q=p+vec2(sin(ph)*uAmp*0.022*(fk+1.)+fk*3.7,0.);
  q=wob(q,5./w,w*0.08);
  vec3 b=bank(q,yH+0.004*(2.-fk),w,uP.y*(0.36+0.22*fk),fk+1.+uSeed*3.1,L,aa);
  float t=poster(b.y,N,0.05);
  float fade=(2.-fk)*0.2;
  float fc=mix(mix(shF,litF,t),Hh,fade);
  fc=mix(fc,min(1.,litF+0.05),b.z*0.9);
  f=mix(f,fc,b.x);
  float pool=smoothstep(0.5,0.74,vnoise(q*1.4+vec2(fk*5.,0.)+0.4*vec2(cos(ph),sin(ph))));
  sp=mix(sp,pool*smoothstep(0.55,0.9,t)*(1.-fade),b.x);
 }
 float sk=specks(uv,asp,ph);
 f=mix(f,Z*0.75,sk);
 return f;}
float seaRows(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec3 L=normalize(vec3(cos(uP.w),sin(uP.w),0.75));
 float dy=yH-uv.y;
 float shF=mix(Z,Hh,0.42);
 float f=mix(mix(Z,Hh,0.6),mix(Z,shF,0.4),smoothstep(0.,0.5,dy));
 sp=0.;
 vec2 p=vec2(uv.x*asp,uv.y);float aa=1.6/uRes.y;
 for(int r=0;r<6;r++){float fr=float(r);
  float dist=0.016*pow(1.75,fr);
  float w=uP.z*0.011*pow(1.75,fr);
  vec2 q=p+vec2(sin(ph)*uAmp*0.016*(fr+1.)+fr*2.3,0.);
  q=wob(q,5./w,w*0.08);
  vec3 b=bank(q,yH-dist-w*0.9,w,w*1.8,fr+7.+uSeed*3.1,L,aa*(1.+fr*0.25));
  float t=poster(b.y,N,0.05);
  float fade=max(0.,3.-fr)*0.16;
  float fc=mix(mix(shF,litF,t),Hh,fade);
  fc=mix(fc,min(1.,litF+0.05),b.z*0.9);
  f=mix(f,fc,b.x);
  float pool=smoothstep(0.5,0.72,vnoise(q*vec2(1.,2.6)/(0.3+fr*0.2)+vec2(fr*3.,0.)+0.4*vec2(cos(ph),sin(ph))));
  sp=mix(sp,pool*smoothstep(0.5,0.9,t)*(1.-fade),b.x);
 }
 return f;}
float water(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y;
 float dy=yH-uv.y;
 float zd=0.1/(dy+0.012);
 vec2 P=vec2((uv.x-0.5)*asp*zd,zd);
 float rl=0.;
 for(int i=0;i<3;i++){float fi=float(i);
  vec2 c=vec2((hashF(fi+3.)-0.5)*1.4,0.35+hashF(fi+9.)*1.6);
  float R=fract(uTime/uPeriod+hashF(fi+5.))*0.9;
  float dd=length(P-c);float wl=0.012*zd;
  for(int j=0;j<3;j++){float rr=R-float(j)*0.09;if(rr>0.)rl+=(1.-smoothstep(0.,wl,abs(dd-rr)))*(1.-R/0.9);}
 }
 vec2 m=vec2(uv.x+rl*0.003,yH+dy*0.9);
 float spr;float fr=upperSky(m,asp,ph,spr);
 float f=mix(fr,Z,0.16+0.3*smoothstep(0.,0.5,dy));
 float st=vnoise(vec2(P.x*1.2,P.y*9.)+vec2(sin(ph)*0.3,0.));
 f=mix(f,min(1.,f+0.07),smoothstep(0.62,0.66,st)*0.55*(1.-smoothstep(0.,0.4,dy)));
 f=mix(f,min(1.,Hh+0.06),clamp(rl,0.,1.)*0.75);
 sp=spr*0.55;
 return f;}
`;
FIELDS.sky = PAINT + SKYCORE + `float field(vec2 uv,float asp,float ph,out float sp){if(uv.y>=uP.x)return upperSky(uv,asp,ph,sp);return seaRows(uv,asp,ph,sp);}`;
FIELDS.water = PAINT + SKYCORE + `float field(vec2 uv,float asp,float ph,out float sp){if(uv.y>=uP.x)return upperSky(uv,asp,ph,sp);return water(uv,asp,ph,sp);}`;
FIELDS.canopy = PAINT + `// leaf dabs on a jittered grid, kept where a mass noise is high, so they cluster into boughs
float mass(vec2 c,vec2 mo){return vnoise(c*1.5+mo)*0.6+vnoise(c*3.4+mo.yx)*0.4;}
vec3 dabs(vec2 p,float s,float k,vec2 Ld,float th,float edgeK,float asp,float aa){
 vec2 gi=floor(p/s);
 float bz=-9.,cov=0.,lt=0.5;vec2 mo=vec2(k*4.,uSeed);
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
  vec2 c=gi+vec2(float(i),float(j));
  float h1=hash1(c+vec2(k*13.1,2.)),h2=hash1(c*1.3+vec2(7.7,k*5.)),h3=hash1(c*2.1+vec2(3.3,k*9.));
  vec2 cw=(c+0.5)*s;
  float m=mass(cw,mo);
  vec2 uc=vec2(cw.x/asp,cw.y);
  float edge=max(abs(uc.x-0.5),abs(uc.y-0.5))*2.;
  float keep=m-th+(h3-0.5)*0.08-edgeK*(1.-edge*edge);
  if(keep<0.)continue;
  vec2 ctr=(c+0.15+0.7*vec2(h1,h2))*s;
  float ang=-1.25+0.8*sin(cw.x*2.7+cw.y*1.3+k)+(h3-0.5)*0.9;float ca=cos(ang),sa=sin(ang);
  vec2 d=p-ctr;vec2 q=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y);
  float a=s*(0.85+0.4*h1)*(0.75+0.45*smoothstep(0.,0.2,keep));
  float u=clamp(q.x/a,-1.,1.);float b=a*0.5*(1.-u*u);
  float e=min(a-abs(q.x),(b-abs(q.y))*0.8);
  if(e<=0.)continue;
  cov=max(cov,smoothstep(0.,aa,e));
  float z=keep+h2*0.2;
  if(z>bz){bz=z;
   float m2=mass(cw+Ld*0.08,mo);
   lt=clamp((m-m2)*6.+0.4+keep*0.8+(h1-0.5)*0.14+dot(d,Ld)/a*0.16,0.,1.);}
 }}
 return vec3(cov,lt,bz);}
float field(vec2 uv,float asp,float ph,out float sp){
 float Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 Ld=vec2(cos(uP.w),sin(uP.w));
 float g=dot(p-vec2(asp*0.5,0.5),Ld);
 float f=mix(Z,Hh,smoothstep(-0.5,0.6,g));
 vec2 sd=vec2(cos(uP.x),sin(uP.x));
 float ac=dot(p-vec2(asp*uP.y,0.5),vec2(-sd.y,sd.x));
 float shaft=exp(-ac*ac/0.012)*(0.8+0.2*sin(ph))+0.55*exp(-(ac-0.17)*(ac-0.17)/0.0025)*(0.7+0.3*sin(ph+2.));
 float aa=1.5/uRes.y;
 sp=0.45*smoothstep(-0.4,0.6,g)+0.6*shaft;
 f=mix(f,Hh,shaft*0.35);
 for(int k=0;k<3;k++){float fk=float(k);
  float s=uP.z*0.026*pow(1.9,fk);
  vec2 sw=vec2(sin(ph+p.y*3.+fk),cos(ph+p.x*2.+fk))*uAmp*vec2(0.005,0.0025)*(fk+1.);
  float th=uQ.z+(k==0?-0.06:k==2?0.04:0.);
  vec3 d=dabs(p+sw,s,fk+uSeed*2.,Ld,th,k==2?0.75:0.,asp,k==2?aa*16.:aa);
  float t=poster(d.y,N,0.06);
  float lo=k==0?mix(0.4,Z,0.55):k==1?0.13:0.03;
  float hi=k==0?mix(Z,Hh,0.65):k==1?0.82:0.2;
  float fc=mix(lo,hi,t);
  if(k==1)fc=mix(fc,litF,shaft*t*0.7);
  f=mix(f,fc,d.x);
  sp*=1.-d.x*(k==0?0.45:k==1?0.8:1.);
 }
 vec2 gq=p*12.;vec2 gid=floor(gq);float gh=hash1(gid+vec2(uSeed*7.,4.));
 float gl=0.;
 if(gh<0.07){vec2 gc=gid+0.5+0.3*vec2(sin(ph+gh*90.),cos(ph+gh*70.));gl=(1.-smoothstep(0.02,0.1,length(gq-gc)))*(0.5+0.5*sin(ph*2.+gh*200.))*(0.35+shaft);}
 f=mix(f,1.,clamp(gl,0.,1.));
 return f;}`;
const MAIN = `void main(){
 vec2 uv=vUv;float asp=uRes.x/uRes.y;float ph=TAU*uTime/uPeriod;float sp=0.;
 float f=field(uv,asp,ph,sp);
 float lm=labelMask(uv);
 f*=mix(1.,uCap,lm);
 vec3 lab=ramp(f);
 lab=mix(lab,uSpark,clamp(sp*uSparkAmt,0.,1.)*(1.-lm));
 vec3 rgb=lab2rgb(lab);
 vec2 fc=gl_FragCoord.xy+mod(floor(uTime*24.),61.)*vec2(17.31,29.17);
 float n=hash1(fc)+hash1(fc*1.37+11.3)-1.;
 gl_FragColor=vec4(rgb+n*uGrain,1.);}`;

function Renderer() {
  this.canvas=surface; this.gl=gl; this.progs={};
  if(!gl)return;
  this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  const buf=this.buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
}
Renderer.prototype.prog = function (form) {
  if (this.progs[form]) return this.progs[form];
  const gl = this.gl;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(form + ': ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, COMMON + FIELDS[form] + MAIN));
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  ['uRes', 'uTime', 'uPeriod', 'uAmp', 'uGrain', 'uCap', 'uSparkAmt', 'uSeed', 'uLabelOn', 'uLabelTop', 'uN', 'uInvert', 'uStops[0]', 'uPos[0]', 'uSpark', 'uP', 'uQ', 'uR'].forEach(n => u[n] = gl.getUniformLocation(p, n));
  return (this.progs[form] = { p, u });
};
Renderer.prototype.ensure = function (w, h) {
  if (this.canvas.width < w || this.canvas.height < h) {
    this.canvas.width = Math.max(this.canvas.width, w); this.canvas.height = Math.max(this.canvas.height, h);
  }
};
Renderer.prototype.draw = function (rec, w, h, time, labelOn) {
  const gl = this.gl, P = this.prog(rec.form), u = P.u;
  this.ensure(w, h);gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.disable(gl.BLEND);
  gl.viewport(0, 0, w, h);
  gl.useProgram(P.p);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const st = new Float32Array(15), pos = new Float32Array(5);
  rec.stops.forEach((s, i) => { st.set(s.lab, i * 3); pos[i] = rec.pos[i]; });
  for (let i = rec.stops.length; i < 5; i++) pos[i] = 1;
  gl.uniform2f(u.uRes, w, h);
  gl.uniform1f(u.uTime, time);
  gl.uniform1f(u.uPeriod, rec.period);
  gl.uniform1f(u.uAmp, rec.amp);
  gl.uniform1f(u.uGrain, rec.grain);
  gl.uniform1f(u.uCap, rec.cap);
  gl.uniform1f(u.uSeed, rec.seed);
  gl.uniform1f(u.uLabelOn, labelOn === false || FORMS[rec.form].inset ? 0 : 1);
  gl.uniform1f(u.uLabelTop, rec.labelTop);
  gl.uniform1f(u.uN, rec.stops.length);
  gl.uniform1f(u.uInvert, rec.ground === 'light' ? 1 : 0);
  gl.uniform3fv(u['uStops[0]'], st);
  gl.uniform1fv(u['uPos[0]'], pos);
  gl.uniform3fv(u.uSpark, rec.spark ? rec.spark.lab : rec.stops[rec.stops.length - 1].lab);
  gl.uniform1f(u.uSparkAmt, rec.spark ? rec.spark.amt : 0);
  gl.uniform4fv(u.uP, rec.P);
  gl.uniform4fv(u.uQ, rec.Q);
  gl.uniform4fv(u.uR, rec.Rr || [0, 0, 0, 0]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

/* 2D canvas still, used when WebGL is missing */
function drawFallback(ctx, rec, w, h) {
  const g = t => rampHex(rec, t);
  const lin = ctx.createLinearGradient(0, h, w, 0);
  lin.addColorStop(0, g(0)); lin.addColorStop(0.55, g(0.35)); lin.addColorStop(1, g(0.6));
  ctx.fillStyle = lin; ctx.fillRect(0, 0, w, h);
  const cx = rec.labelTop ? w * 0.68 : w * 0.74, cy = rec.labelTop ? h * 0.85 : h * 0.3;
  const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
  rad.addColorStop(0, g(1)); rad.addColorStop(0.5, g(0.6) + '88'); rad.addColorStop(1, g(0.3) + '00');
  ctx.fillStyle = rad; ctx.fillRect(0, 0, w, h);
}

 let engine;surface.addEventListener('webglcontextrestored',()=>engine=null);
 return {gradient,linToLab,labToLch,lchToLab,gamutMap,labToHex,hexLin,rampLab,labelCap,
 draw(c,recipe,phase){
  const {width:w,height:h}=c,ctx=c.getContext('2d');
  if(!gl||gl.isContextLost())return drawFallback(ctx,recipe,w,h);
  engine??=new Renderer();engine.draw(recipe,w,h,recipe.offset+recipe.period*phase,false);
  ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h);
 }};
})();
const neon=(()=>{
const TAU = Math.PI * 2;

/* ---------------- seeded randomness ---------------- */
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rng(str) {
  const f = mulberry32(hashStr(str));
  return {
    f, range: (a, b) => a + (b - a) * f(), int: (a, b) => Math.floor(a + (b - a + 1) * f()),
    pick: arr => arr[Math.floor(f() * arr.length)], chance: p => f() < p,
    weighted(obj) { const ks = Object.keys(obj); let tot = 0; ks.forEach(k => tot += obj[k]); let x = f() * tot; for (const k of ks) { x -= obj[k]; if (x <= 0) return k; } return ks[ks.length - 1]; }
  };
}
const randSeed = () => Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');

/* ---------------- colour science: OKLab / OKLCH ---------------- */
const s2l = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const l2s = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
function labToLin(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
function linToLab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
const lchToLab = (L, C, h) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
function labToLch(L, a, b) { let h = Math.atan2(b, a) * 180 / Math.PI; if (h < 0) h += 360; return [L, Math.hypot(a, b), h]; }
const inGamut = v => v[0] >= -1e-4 && v[0] <= 1.0001 && v[1] >= -1e-4 && v[1] <= 1.0001 && v[2] >= -1e-4 && v[2] <= 1.0001;
const wrapH = h => ((h % 360) + 360) % 360;
const hueDist = (a, b) => { const d = Math.abs(wrapH(a) - wrapH(b)); return Math.min(d, 360 - d); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function gamutMap(L, C, h) {
  L = clamp(L, 0, 1); h = wrapH(h);
  if (inGamut(labToLin(...lchToLab(L, C, h)))) return [L, C, h];
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(labToLin(...lchToLab(L, mid, h)))) lo = mid; else hi = mid; }
  return [L, lo, h];
}
function labToHex(lab) {
  return '#' + labToLin(...lab).map(v => Math.round(clamp(l2s(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('');
}
const lumLin = v => 0.2126 * clamp(v[0], 0, 1) + 0.7152 * clamp(v[1], 0, 1) + 0.0722 * clamp(v[2], 0, 1);
const contrast = (y1, y2) => (Math.max(y1, y2) + 0.05) / (Math.min(y1, y2) + 0.05);
const INK = '#121317';
const Y_INK = lumLin([s2l(0x12 / 255), s2l(0x13 / 255), s2l(0x17 / 255)]);
const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
function rampLab(labs, pos, t) {
  t = clamp(t, 0, 1);
  let c = labs[0].slice();
  for (let i = 1; i < labs.length; i++) {
    let k = clamp((t - pos[i - 1]) / Math.max(pos[i] - pos[i - 1], 1e-4), 0, 1);
    k = k + (k * k * (3 - 2 * k) - k) * 0.5;
    c = [c[0] + (labs[i][0] - c[0]) * k, c[1] + (labs[i][1] - c[1]) * k, c[2] + (labs[i][2] - c[2]) * k];
  }
  return c;
}

/* ---------------- palette families: cohesive warm-to-studio identity ---------------- */
const FAMILIES = {
  ember: { label: 'Ember', hue: [20, 32], shift: [28, 44], chroma: [0.105, 0.158], grounds: ['dark', 'light'], nouns: ['Oxblood', 'Amber', 'Kiln', 'Cinder', 'Hearth', 'Ember', 'Saffron'] },
  dawn: { label: 'Dawn', hue: [10, 26], shift: [36, 56], chroma: [0.068, 0.112], grounds: ['light'], nouns: ['Peach', 'Rose', 'Apricot', 'Blush', 'Daybreak', 'Honey', 'Petal'] },
  indigo: { label: 'Indigo night', hue: [268, 286], shift: [-20, -38], chroma: [0.082, 0.138], grounds: ['dark'], nouns: ['Indigo', 'Nightfall', 'Iris', 'Velvet', 'Orbit', 'Lapis'] },
  cobalt: { label: 'Cobalt', hue: [252, 265], shift: [-16, -30], chroma: [0.095, 0.145], grounds: ['dark', 'light'], nouns: ['Cobalt', 'Cerulean', 'Signal', 'Current', 'Glacier', 'Marine'] },
  seaglass: { label: 'Sea glass', hue: [206, 224], shift: [-24, -42], chroma: [0.052, 0.092], grounds: ['light', 'dark'], nouns: ['Sea glass', 'Lagoon', 'Spray', 'Tidepool', 'Mist', 'Shallows'] },
  moss: { label: 'Moss and stone', hue: [56, 72], shift: [-10, 10], chroma: [0.022, 0.036], grounds: ['light', 'dark'], spark: 'whisper', whisper: [152, 166, 66], nouns: ['Stone', 'Moss', 'Flint', 'Lichen', 'Slate', 'Clay'] },
  ink: { label: 'Ink and paper', hue: [58, 78], shift: [-5, 6], chroma: [0.008, 0.018], grounds: ['light', 'dark'], spark: 'accent', accents: [34, 48, 248, 198, 342], nouns: ['Ink', 'Paper', 'Graphite', 'Linen', 'Vellum', 'Carbon'] },
  spectrum: { label: 'Spectrum whisper', hue: [256, 298], shift: [96, 134], chroma: [0.048, 0.082], grounds: ['dark', 'light'], multi: true, nouns: ['Prism', 'Opal', 'Pearl', 'Halo', 'Mirage', 'Glass'] },
  aurora: { label: 'Aurora', hue: [288, 304], shift: [-94, -118], chroma: [0.085, 0.132], grounds: ['dark'], multi: true, nouns: ['Aurora', 'Borealis', 'Veil', 'Lumen', 'Corona', 'Drift'] },
  storm: { label: 'Storm light', hue: [228, 246], shift: [-30, -50], chroma: [0.055, 0.098], grounds: ['dark'], spark: 'whisper', whisper: [48, 62, 196], nouns: ['Squall', 'Thunderhead', 'Gale', 'Swell', 'Overcast', 'Tempest'] },
  plum: { label: 'Plum', hue: [322, 338], shift: [26, 44], chroma: [0.085, 0.138], grounds: ['dark', 'light'], nouns: ['Plum', 'Mulberry', 'Fig', 'Orchid', 'Berry', 'Damson'] }
};

/* ---------------- vibes: distinct moods under one identity ---------------- */
const VIBES = {
  cosy: { fam: { ember: 3, dawn: 2, moss: 2, plum: 1, spectrum: 1 }, dark: 0.45, L0: [0.15, 0.22], span: [0.46, 0.6], spanL: [0.27, 0.38], chroma: 0.88, shift: 0.85, stops: [3, 4], spark: 0.25, sparkOff: [42, 74], period: [28, 38], amp: 0.52, grain: 0.022, warp: 1.05, adj: ['Hearth', 'Mellow', 'Warm', 'Golden', 'Slow', 'Tender'] },
  exact: { fam: { indigo: 2, cobalt: 3, seaglass: 2, ink: 2, storm: 2, spectrum: 1 }, dark: 0.62, L0: [0.12, 0.18], span: [0.54, 0.68], spanL: [0.32, 0.42], chroma: 0.88, shift: 0.72, stops: [3, 4], spark: 0.16, sparkOff: [36, 64], period: [22, 32], amp: 0.36, grain: 0.015, warp: 0.58, adj: ['Plumb', 'Fine', 'Clear', 'True', 'Measured', 'Exact'] },
  bold: { fam: { ember: 3, plum: 2, cobalt: 2, indigo: 2, aurora: 1, storm: 1 }, dark: 1, L0: [0.095, 0.14], span: [0.64, 0.78], spanL: [0.38, 0.48], chroma: 1.06, shift: 1.0, stops: [4, 5], spark: 0.36, sparkOff: [46, 84], period: [16, 24], amp: 0.78, grain: 0.022, warp: 0.95, adj: ['Deep', 'Rich', 'Full', 'Vivid', 'Stark', 'Dense'] },
  calm: { fam: { dawn: 2, seaglass: 3, spectrum: 3, moss: 2, ink: 1, indigo: 1 }, dark: 0.28, L0: [0.18, 0.24], span: [0.38, 0.48], spanL: [0.24, 0.33], chroma: 0.68, shift: 0.92, stops: [3, 4], spark: 0.14, sparkOff: [38, 66], period: [32, 42], amp: 0.42, grain: 0.014, warp: 0.78, adj: ['Still', 'Quiet', 'Pale', 'Airy', 'Hushed', 'Soft'] },
  playful: { fam: { dawn: 2, spectrum: 3, aurora: 2, plum: 2, seaglass: 1, ember: 1 }, dark: 0.48, L0: [0.15, 0.21], span: [0.48, 0.62], spanL: [0.29, 0.39], chroma: 0.98, shift: 1.24, stops: [4, 5], spark: 0.85, sparkOff: [62, 118], period: [14, 20], amp: 0.88, grain: 0.018, warp: 1.2, adj: ['Sunlit', 'Bright', 'Fresh', 'Lively', 'Crisp', 'Radiant'] },
  night: { fam: { indigo: 3, aurora: 2, cobalt: 2, storm: 2, plum: 1, ember: 1 }, dark: 1, L0: [0.08, 0.125], span: [0.62, 0.78], spanL: [0.38, 0.48], chroma: 0.95, shift: 0.96, stops: [4, 5], spark: 0.34, sparkOff: [48, 92], period: [24, 36], amp: 0.58, grain: 0.018, warp: 0.95, adj: ['Midnight', 'Late', 'Lunar', 'Nocturne', 'Velvet', 'Dusk'] }
};
const VIBE_KEYS = Object.keys(VIBES);
function vibeDef(key) {
  const parts = String(key).split('+').filter(k => VIBES[k]);
  if (!parts.length) parts.push('calm');
  if (parts.length === 1) return Object.assign({ key: parts[0] }, VIBES[parts[0]]);
  const A = VIBES[parts[0]], B = VIBES[parts[1]], out = { key: parts.join('+') };
  for (const k of Object.keys(A)) {
    const a = A[k], b = B[k];
    if (k === 'fam') { out.fam = Object.assign({}, a); for (const f in b) out.fam[f] = (out.fam[f] || 0) + b[f]; }
    else if (k === 'adj') out.adj = a.concat(b);
    else if (b === undefined) out[k] = a;
    else if (Array.isArray(a)) out[k] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    else out[k] = (a + b) / 2;
  }
  out.stops = [Math.round(out.stops[0]), Math.round(out.stops[1])];
  return out;
}

/* ---------------- forms (11 main + 3 archived painted studies) ---------------- */
const FORMS = {
  soft: { label: 'Soft field', chip: 'soft', dark: false, top: false },
  studio: { label: 'Studio backdrop', chip: 'studio', dark: false, top: true },
  edge: { label: 'Edge glow', chip: 'edge', dark: true, top: true },
  fluted: { label: 'Fluted glass', chip: 'fluted', dark: false, top: true },
  dots: { label: 'Dot screen', chip: 'dots', dark: true, top: false },
  arc: { label: 'Arc', chip: 'arc', dark: true, top: true },
  contour: { label: 'Contour bands', chip: 'contour', dark: false, top: false },
  halo: { label: 'Halo border', chip: 'halo', dark: false, top: false, inset: true },
  glass: { label: 'Frosted glass', chip: 'glass', dark: false, top: false },
  caustic: { label: 'Light veil', chip: 'veil', dark: false, top: true },
  lens: { label: 'Optical lens', chip: 'lens', dark: false, top: true },
  sky: { label: 'Painted sky', chip: 'sky', dark: true, top: true, painted: true },
  water: { label: 'Painted water', chip: 'water', dark: true, top: true, painted: true },
  canopy: { label: 'Painted canopy', chip: 'canopy', dark: true, top: true, painted: true }
};
const FORM_KEYS = Object.keys(FORMS);
const MAIN_FORMS = FORM_KEYS.filter(k => !FORMS[k].painted);
const PAINTED_FORMS = FORM_KEYS.filter(k => FORMS[k].painted);
const AFFINITY = {
  cosy: { studio: 3, soft: 3, halo: 3, glass: 2, fluted: 2, caustic: 2, contour: 2, lens: 1, edge: 1 },
  exact: { dots: 3, lens: 3, fluted: 2, glass: 2, contour: 2, edge: 2, arc: 1, soft: 1, halo: 1, caustic: 1 },
  bold: { fluted: 3, studio: 3, arc: 2, caustic: 2, edge: 2, lens: 2, dots: 1, glass: 1, soft: 1 },
  calm: { soft: 3, halo: 3, glass: 3, studio: 2, caustic: 2, contour: 2, lens: 2, fluted: 1 },
  playful: { caustic: 3, dots: 2, soft: 3, edge: 2, glass: 2, contour: 2, lens: 2, halo: 1, fluted: 1 },
  night: { edge: 3, arc: 3, caustic: 2, dots: 2, lens: 2, glass: 2, fluted: 2, soft: 1, halo: 1 }
};

/* ---------------- palette builder with checks and repairs ---------------- */
function isMud(L, C, h) { return h >= 78 && h <= 134 && L >= 0.28 && L <= 0.72 && C >= 0.032 && C <= 0.16; }
function isBrown(L, C, h) { return h >= 36 && h <= 84 && L >= 0.26 && L <= 0.55 && C >= 0.028 && C < 0.082; }

function sparkPathClean(stops, sl, sc, hh) {
  if (hh >= 82 && hh <= 140) return false;
  const sp = lchToLab(...gamutMap(sl, sc, hh));
  for (const q of stops) {
    const b = lchToLab(...q);
    for (const k of [0.25, 0.5, 0.75]) {
      const c = labToLch(...b.map((v, j) => v + (sp[j] - v) * k));
      if (isMud(c[0], c[1], c[2]) || isBrown(c[0], c[1], c[2])) return false;
    }
  }
  return true;
}
function genStops(p) {
  const out = [];
  for (let i = 0; i < p.n; i++) {
    const t = i / (p.n - 1);
    const L = p.L0 + (p.L1 - p.L0) * Math.pow(t, p.gamma);
    let h = wrapH(p.hueA + p.shift * t);
    if (p.mudFix && h >= 76 && h <= 138) h = h < 107 ? 70 : 146;
    const bell = 0.4 + 0.6 * Math.sin(Math.PI * (0.08 + 0.86 * t));
    const C = p.cPeak * bell * (p.cScale[i] || 1);
    out.push(gamutMap(L, C, h));
  }
  return out;
}

function buildPalette(pseed, vibeKey, form, hue) {
  const V = vibeDef(vibeKey);
  const r = rng('p|' + pseed + '|' + V.key + '|' + (hue == null ? '' : hue));
  let fam = Object.assign({}, V.fam);
  if (hue != null) {
    const near = {};
    for (const k in fam) {
      const F = FAMILIES[k];
      const mids = [F.hue[0] + F.shift[0] / 2, F.hue[1] + F.shift[1] / 2, (F.hue[0] + F.hue[1]) / 2 + (F.shift[0] + F.shift[1]) / 4];
      if (mids.some(m => hueDist(m, hue) <= 34)) near[k] = fam[k];
    }
    if (Object.keys(near).length) fam = near;
  }
  const famKey = r.weighted(fam);
  const F = FAMILIES[famKey];
  let ground = r.chance(V.dark) ? 'dark' : 'light';
  if (!F.grounds.includes(ground)) ground = F.grounds[0];
  if (FORMS[form] && FORMS[form].dark) ground = 'dark';

  const p = { n: r.int(V.stops[0], V.stops[1]), gamma: r.range(0.86, 1.24), cScale: [] };
  p.shift = r.range(F.shift[0], F.shift[1]) * (F.multi ? Math.min(V.shift, 1.12) : V.shift);
  if (famKey === 'spectrum' && r.chance(0.5)) p.shift = -p.shift * 0.95;
  if (!F.multi) p.shift = clamp(p.shift, -68, 68);
  if (!F.multi && F.chroma[1] >= 0.05 && Math.abs(p.shift) < 22) p.shift = (p.shift < 0 ? -1 : 1) * r.range(22, 32);
  p.hueA = r.range(F.hue[0], F.hue[1]);
  if (hue != null) p.hueA = hue - p.shift / 2 + r.range(-6, 6);
  if (F.multi) p.n = Math.max(p.n, Math.min(5, Math.ceil(Math.abs(p.shift) / 48) + 1));
  p.cPeak = Math.max(r.range(F.chroma[0], F.chroma[1]) * V.chroma, F.chroma[0] * (F.multi ? 0.92 : 0.8));
  if (famKey === 'spectrum' && ground === 'dark') p.cPeak = Math.max(p.cPeak * 1.4, 0.072);
  const painted = !!(FORMS[form] && FORMS[form].painted), nightV = V.key.indexOf('night') >= 0;
  const lightLed = FORMS[form] && FORMS[form].dark && !painted;
  if (painted) {
    p.cPeak = Math.max(p.cPeak, 0.075);
    if (form !== 'canopy' && hue == null && (famKey === 'ember' || famKey === 'dawn')) { p.hueA = r.range(318, 340); p.shift = r.range(55, 72); }
  }
  if (ground === 'dark') {
    p.L0 = r.range(V.L0[0], V.L0[1]);
    if (lightLed) p.L0 = Math.min(p.L0, r.range(0.085, 0.135));
    p.L1 = Math.min(0.95, p.L0 + r.range(V.span[0], V.span[1]));
    if (lightLed || F.chroma[1] < 0.05) p.L1 = Math.max(p.L1, r.range(0.78, 0.88));
    if (painted) { p.L0 = nightV ? r.range(0.12, 0.17) : r.range(0.2, 0.28); p.L1 = Math.max(p.L1, r.range(0.93, 0.965)); }
  } else {
    p.L1 = r.range(0.942, 0.972);
    p.L0 = Math.max(0.50, p.L1 - r.range(V.spanL[0], V.spanL[1]));
  }

  let spark = null, sparkAmt = 0;
  if (F.spark || r.chance(V.spark)) {
    let sl, sc, sh;
    if (F.spark === 'accent') { sh = r.pick(F.accents); sc = r.range(0.065, 0.098); sl = ground === 'dark' ? r.range(0.56, 0.7) : r.range(0.64, 0.76); }
    else if (F.spark === 'whisper') { sh = r.pick(F.whisper) + r.range(-4, 4); sc = r.range(0.042, 0.068); sl = ground === 'dark' ? r.range(0.56, 0.68) : r.range(0.64, 0.74); }
    else {
      const off = r.range(V.sparkOff[0], V.sparkOff[1]), sign = r.chance(0.5) ? 1 : -1;
      sc = Math.min(p.cPeak * r.range(0.72, 0.95), 0.125);
      sl = ground === 'dark' ? r.range(0.62, 0.78) : r.range(0.66, 0.78);
      sh = null;
      for (const sg of [sign, -sign]) { const hh = wrapH(p.hueA + p.shift / 2 + off * sg); if (sparkPathClean(genStops(p), sl, sc, hh)) { sh = hh; break; } }
    }
    if (sh != null && F.spark === 'accent' && !sparkPathClean(genStops(p), sl, sc, sh)) sh = 34;
    if (sh != null) {
      spark = gamutMap(sl, sc, sh);
      sparkAmt = F.spark === 'whisper' ? r.range(0.28, 0.45) : F.spark === 'accent' ? r.range(0.32, 0.5) : r.range(0.38, 0.68);
    }
  }

  if (painted) {
    const body = wrapH(p.hueA + p.shift / 2), night = V.key.indexOf('night') >= 0;
    const ah = body >= 160 && body <= 300 ? r.pick([102, 96, 62]) : (body > 300 || body < 25) ? r.pick([78, 58]) : body < 75 ? r.pick([350, 338]) : r.pick([352, 320, 12]);
    spark = gamutMap(night ? 0.86 : 0.91, night ? 0.07 : 0.15, ah); sparkAmt = r.range(0.55, 0.8);
  }

  const label = ground === 'dark' ? 'light' : 'dark';
  const checks = [];
  let stops, labs, pos, cap = 1;
  for (let iter = 0; iter < 14; iter++) {
    stops = genStops(p);
    labs = stops.map(s => lchToLab(...s));
    let issue = null;
    for (let i = 1; i < labs.length && !issue; i++) if (dE(labs[i - 1], labs[i]) < 0.045) issue = 'close';
    if (issue) { checks.push(issue); if (ground === 'dark') p.L1 = Math.min(0.955, p.L1 + 0.04); else p.L0 = Math.max(0.46, p.L0 - 0.04); if (p.n > 3 && iter > 3) p.n--; continue; }
    const ord = ground === 'dark' ? labs : labs.slice().reverse();
    pos = ord.map((_, i) => i / (ord.length - 1));
    for (let k = 0; k <= 32 && !issue; k++) { const c = labToLch(...rampLab(ord, pos, k / 32)); if (isMud(c[0], c[1], c[2])) issue = 'mud'; }
    if (issue) { checks.push(issue); if (!p.mudFix) p.mudFix = true; else p.cPeak *= 0.82; continue; }
    let brown = 0;
    for (let k = 0; k <= 32; k++) { const c = labToLch(...rampLab(ord, pos, k / 32)); if (isBrown(c[0], c[1], c[2])) brown++; }
    if (brown > 4 && famKey !== 'moss') { checks.push('brown'); p.browns = (p.browns || 0) + 1; if (p.browns <= 2) p.cPeak = Math.min(0.175, p.cPeak * 1.2); else { p.L0 = Math.max(0.085, p.L0 - 0.035); p.gamma = Math.max(0.65, p.gamma - 0.1); p.L1 = Math.min(0.95, p.L1 + 0.03); } continue; }
    for (let i = 1; i < labs.length && !issue; i++) {
      const a = stops[i - 1][1], b = stops[i][1];
      if (a > 0.05 && b > 0.05) { const mid = labToLch(...labs[i - 1].map((v, j) => (v + labs[i][j]) / 2)); if (mid[1] < 0.62 * Math.min(a, b)) issue = 'grey'; }
    }
    if (issue) { checks.push(issue); p.shift *= 0.8; continue; }
    for (let i = 1; i < stops.length && !issue; i++) if (stops[i - 1][1] > 0.145 && stops[i][1] > 0.145 && hueDist(stops[i - 1][2], stops[i][2]) > 44) issue = 'neon';
    if (issue) { checks.push(issue); p.cPeak *= 0.86; continue; }
    const maxC = Math.max(...stops.map(s => s[1]));
    const body = stops[Math.floor(stops.length / 2)];
    if (spark && !painted && spark[1] > 0.11 && maxC > 0.11 && hueDist(spark[2], body[2]) > 92) { checks.push('neon'); spark = gamutMap(Math.min(0.86, spark[0] + 0.04), 0.088, spark[2]); continue; }
    const span = dE(labs[0], labs[labs.length - 1]);
    const mono = maxC < 0.045;
    if (span < (ground === 'dark' ? (mono ? 0.44 : 0.30) : (mono ? 0.25 : 0.22))) { checks.push('flat'); if (ground === 'dark') p.L1 = Math.min(0.955, p.L1 + 0.05); else { p.L0 = Math.max(0.46, p.L0 - 0.045); p.cPeak *= 1.08; } continue; }
    cap = labelCap(ord, pos, label);
    if (cap < 0.36) { checks.push('label'); if (ground === 'dark') { p.L0 = Math.max(0.075, p.L0 - 0.022); p.gamma = Math.min(1.55, p.gamma + 0.08); } else { p.L1 = Math.min(0.98, p.L1 + 0.008); p.gamma = Math.max(0.62, p.gamma - 0.08); } continue; }
    break;
  }

  const ordStops = ground === 'dark' ? stops : stops.slice().reverse();
  const ordLabs = ordStops.map(s => lchToLab(...s));
  pos = ordLabs.map((_, i) => i / (ordLabs.length - 1));
  cap = labelCap(ordLabs, pos, label);

  // independent neighbouring drift colour: enables low-contrast multi-hue travel separate from brightness
  const midS = ordStops[Math.min(ordStops.length - 1, Math.floor(ordStops.length * 0.55))];
  const driftDir = (p.shift >= 0 ? 1 : -1) * (ground === 'dark' ? 1 : -1);
  let driftH = wrapH(midS[2] + driftDir * r.range(32, 52));
  const driftL = clamp(midS[0] + (ground === 'dark' ? 0.06 : -0.02), 0.34, 0.86);
  const driftC = clamp(Math.max(midS[1] * 0.96, F.chroma[0] * 0.85, 0.032), 0.024, 0.125);
  if (!sparkPathClean(stops, driftL, driftC, driftH)) {
    const alt = wrapH(midS[2] - driftDir * r.range(28, 44));
    driftH = sparkPathClean(stops, driftL, driftC, alt) ? alt : wrapH(midS[2] + (midS[2] > 100 && midS[2] < 200 ? 46 : -30));
  }
  const driftLch = gamutMap(driftL, driftC, driftH);
  const driftLab = lchToLab(...driftLch);

  // tinted optical specular rim colour for thin lit glass edges
  const hiStop = stops[stops.length - 1];
  const rimLch = gamutMap(ground === 'dark' ? 0.945 : 0.992, Math.min(hiStop[1] * 0.36, 0.042), hiStop[2]);
  const rimLab = lchToLab(...rimLch);

  // safe luminance ceiling/floor in OKLab for seamless elliptical label-corner protection
  const safeLab = rampLab(ordLabs, pos, Math.max(0.14, cap * 0.88));
  const safeL = ground === 'dark' ? clamp(safeLab[0] - 0.048, 0.14, 0.52) : clamp(safeLab[0] + 0.036, 0.72, 0.96);

  return {
    family: famKey, familyLabel: F.label, nouns: F.nouns, ground, label, cap, safeL,
    stops: ordStops.map((s, i) => ({ l: s[0], c: s[1], h: s[2], lab: ordLabs[i], hex: labToHex(ordLabs[i]) })),
    pos,
    drift: { l: driftLch[0], c: driftLch[1], h: driftLch[2], lab: driftLab, hex: labToHex(driftLab) },
    rim: { l: rimLch[0], c: rimLch[1], h: rimLch[2], lab: rimLab, hex: labToHex(rimLab) },
    spark: spark ? { l: spark[0], c: spark[1], h: spark[2], lab: lchToLab(...spark), hex: labToHex(lchToLab(...spark)), amt: sparkAmt } : null,
    checks
  };
}
function labelCap(labs, pos, label) {
  const Yt = label === 'light' ? 1 : Y_INK;
  const ok = t => contrast(lumLin(labToLin(...rampLab(labs, pos, t))), Yt) >= 4.9;
  if (!ok(0)) return 0;
  let lo = 0, hi = 1;
  const allOk = t => { for (let k = 0; k <= 10; k++) if (!ok(t * k / 10)) return false; return true; };
  if (allOk(1)) return 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (allOk(m)) lo = m; else hi = m; }
  return lo;
}

/* ---------------- form parameters ---------------- */
const SKY = { cosy: [0.4, 0.74, 0.95, 4, 0], exact: [0.42, 0.72, 0.97, 3, 0], bold: [0.33, 0.7, 1, 4, 0.025], calm: [0.56, 0.83, 0.98, 3, 0], playful: [0.45, 0.78, 0.98, 5, 0.04], night: [0.1, 0.36, 0.74, 4, 0.03] };
function skyVibe(key) { const parts = key.split('+').map(k => SKY[k] || SKY.calm); return parts[0].map((v, i) => parts.reduce((a, q) => a + q[i], 0) / parts.length); }
function buildForm(fseed, vibeKey, form) {
  const V = vibeDef(vibeKey);
  const r = rng('f|' + fseed + '|' + form + '|' + V.key);
  const period = Math.round(r.range(V.period[0], V.period[1]));
  const amp = V.amp * r.range(0.86, 1.12);
  let grain = V.grain * r.range(0.9, 1.12);
  const seed = r.range(0, 60);
  const exact = V.key.indexOf('exact') >= 0, calm = V.key.indexOf('calm') >= 0, playful = V.key.indexOf('playful') >= 0, bold = V.key.indexOf('bold') >= 0;
  let P = [0, 0, 0, 0], Q = [0, 0, 0, 0], Rr = [0, 0, 0, 0];
  const deg = d => d * Math.PI / 180;
  switch (form) {
    case 'soft':
      P = [r.range(0.58, 0.84), r.range(0.46, 0.78), deg(r.range(-36, 44)), r.range(0.42, 0.64) * (calm ? 1.15 : 1)];
      Q = [r.range(0.16, 0.30) * V.warp, r.range(0.42, 0.72), r.range(0.36, 0.68), r.range(0.45, 0.85)];
      break;
    case 'studio':
      P = [r.range(0.20, 0.28), r.range(0.48, 0.66), r.range(0.24, 0.38), r.range(0.92, 1.08)];
      Q = [r.range(0.62, 0.86), r.range(0.42, 0.56), r.range(0.32, 0.62), r.range(-0.14, 0.14)];
      break;
    case 'edge':
      P = [r.range(0.065, 0.12), r.range(0.22, 0.34), r.range(0.42, 0.72), r.range(0.032, 0.062) * (exact ? 0.55 : 1)];
      Q = [r.range(0.35, 0.72) * (playful ? 1.2 : 1), r.range(0.24, 0.44), r.range(0.75, 1.15), r.range(0.0, TAU)];
      break;
    case 'fluted':
      P = [exact ? r.int(22, 30) : bold ? r.int(16, 22) : r.int(18, 25), r.range(0.42, 0.76), r.range(0.22, 0.52), deg(r.range(-44, -14))];
      Q = [r.range(0.54, 0.82), r.range(0.16, 0.36), r.range(0.28, 0.58), r.range(0.45, 0.85)];
      break;
    case 'dots':
      P = [exact ? r.int(48, 62) : r.int(40, 56), r.range(1.15, 1.85), deg(r.range(20, 58)), r.range(0.26, 0.38) * (playful ? 1.15 : 1)];
      Q = [r.range(0.065, 0.115) * V.warp, r.range(0.26, 0.44), r.range(0.68, 0.96), r.range(0.0, TAU)];
      grain *= 0.62;
      break;
    case 'arc':
      P = [r.range(1.15, 2.15), r.range(0.26, 0.44), r.range(0.0055, 0.011), r.range(5.5, 10.5)];
      Q = [r.range(-0.42, 0.42), r.range(-0.18, 0.22), deg(r.range(-24, 24)), r.range(0.22, 0.52)];
      grain = Math.min(grain, 0.017);
      break;
    case 'contour':
      P = [r.int(exact ? 8 : 6, exact ? 11 : 9), r.range(0.95, 1.55), r.range(0.28, 0.52), deg(r.range(24, 62))];
      Q = [r.range(0.12, 0.24) * V.warp, r.range(0.35, 0.68), deg(r.range(35, 135)), r.range(0.35, 0.65)];
      break;
    case 'halo':
      P = [r.range(0.078, 0.102), r.range(0.072, 0.096), r.range(0, TAU), r.range(0.45, 0.85)];
      Q = [r.range(0.38, 0.72), r.range(0.22, 0.46), r.range(0.85, 1.35), r.range(0.0, TAU)];
      grain = Math.max(grain, 0.02);
      break;
    case 'glass':
      P = [r.range(0.48, 0.72), r.range(0.36, 0.64), deg(r.range(-24, 24)), r.range(0.09, 0.17)];
      Q = [r.range(0.32, 0.56), r.range(0.44, 0.76), r.range(0.25, 0.55), r.range(0.35, 0.68)];
      Rr = [r.range(0.25, 0.6), r.range(0.55, 0.85), r.range(0.0, TAU), 0];
      break;
    case 'caustic':
      P = [r.range(3.2, 4.8), deg(r.range(-38, 38)), r.range(0.52, 0.82), r.range(0.38, 0.66)];
      Q = [r.range(0.52, 0.86) * V.warp, r.range(0.30, 0.54), r.range(0.55, 0.88), r.range(0.0, TAU)];
      Rr = [r.range(0.35, 0.68), r.range(0.55, 0.85), 0, 0];
      break;
    case 'lens':
      // Off-axis anamorphic curved glass dish + single distant eccentric glass arc (replaces bullseye rings)
      P = [r.range(0.68, 0.92), r.range(0.22, 0.50), r.range(0.42, 0.58), r.range(1.06, 1.38)];
      Q = [deg(r.range(24, 152)), r.range(0.14, 0.24), r.range(0.44, 0.74), r.range(0.52, 0.86)];
      Rr = [r.range(1.62, 2.05), r.range(0.62, 0.90), deg(r.range(-36, 36)), 0];
      break;
    case 'sky': case 'water': {
      const sv = skyVibe(V.key);
      const mode = form === 'water' ? r.pick(['mid', 'mid', 'low']) : r.pick(['mid', 'mid', 'low', 'none']);
      const yH = mode === 'mid' ? r.range(0.36, 0.55) : mode === 'low' ? r.range(0.16, 0.26) : -0.12;
      P = [yH, mode === 'none' ? r.range(0.6, 0.8) : r.range(0.32, 0.5), r.range(0.85, 1.25), deg(r.range(55, 125))];
      Q = [sv[0] + r.range(-0.03, 0.03), sv[1] + r.range(-0.03, 0.03), 0, Math.round(sv[3])];
      Rr = [0, sv[2], sv[4] > 0 && r.chance(0.7) ? sv[4] : 0, 0];
      break;
    }
    case 'canopy': {
      const sv = skyVibe(V.key);
      P = [deg(r.pick([r.range(55, 75), r.range(105, 125)])), r.range(0.3, 0.7), r.range(0.85, 1.2), deg(r.range(50, 130))];
      Q = [clamp(sv[1] + 0.02, 0.6, 0.85) + r.range(-0.03, 0.03), 0.95, r.range(0.43, 0.5), Math.round(sv[3])];
      Rr = [0, sv[2], 0, 0];
      break;
    }
  }
  return { period, amp, grain, seed, P, Q, Rr, labelTop: FORMS[form].top ? 1 : 0, offset: r.range(0, period) };
}

/* ---------------- the generator ---------------- */
function gradient(seed, vibe, form, opts) {
  opts = opts || {};
  if (typeof seed === 'string' && seed.indexOf('ma1.') === 0) return fromString(seed);
  vibe = vibe || 'calm';
  if (!FORMS[form]) form = rng('form|' + seed + '|' + vibe).weighted(AFFINITY[vibe.split('+')[0]] || AFFINITY.calm);
  const pseed = clean(opts.paletteSeed != null ? opts.paletteSeed : seed);
  const fseed = clean(opts.formSeed != null ? opts.formSeed : seed);
  const hue = opts.hue == null ? null : Math.round(opts.hue);
  const pal = buildPalette(pseed, vibe, form, hue);
  const fm = buildForm(fseed, vibe, form);
  const nr = rng('n|' + pseed + '|' + fseed + '|' + vibe);
  const V = vibeDef(vibe);
  const adj = nr.pick(V.adj);
  let noun = nr.pick(pal.nouns);
  if (noun.toLowerCase() === adj.toLowerCase()) noun = pal.nouns[(pal.nouns.indexOf(noun) + 1) % pal.nouns.length];
  const name = adj + ' ' + noun;
  const rec = Object.assign({ v: 1, vibe, form, pseed, fseed, hue, name }, pal, fm);
  rec.str = 'ma1.' + vibe + '.' + form + '.' + pseed + '.' + fseed + (hue == null ? '' : '.h' + hue);
  return rec;
}
function clean(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || '0'; }
function fromString(str) {
  const p = String(str).trim().split('.');
  if (p[0] !== 'ma1' || p.length < 5) throw new Error('Not a gradient recipe: ' + str);
  const hue = p[5] && p[5][0] === 'h' ? +p[5].slice(1) : null;
  return gradient(p[3], p[1], p[2], { formSeed: p[4], hue });
}

/* ---------------- CSS small uses and fallbacks ---------------- */
function rampHex(rec, t) { return labToHex(rampLab(rec.stops.map(s => s.lab), rec.pos, t)); }
function hexLin(h) { const n = parseInt(h.slice(1), 16); return [s2l((n >> 16) / 255), s2l((n >> 8 & 255) / 255), s2l((n & 255) / 255)]; }
const VERT = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*0.5+0.5;gl_Position=vec4(a,0.,1.);}';
const COMMON = `precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime,uPeriod,uAmp,uGrain,uCap,uSafeL,uSparkAmt,uSeed,uLabelOn,uLabelTop,uN,uInvert;
uniform vec3 uStops[5];
uniform float uPos[5];
uniform vec3 uSpark,uDrift,uRim;
uniform vec4 uP,uQ,uR;
#define TAU 6.2831853
float hash1(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float hashF(float n){return fract(sin(n*12.9898+uSeed*7.137)*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);vec2 o=vec2(uSeed,uSeed*1.7);
 float a=hash1(i+o),b=hash1(i+vec2(1.,0.)+o),c=hash1(i+vec2(0.,1.)+o),d=hash1(i+vec2(1.,1.)+o);
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p){float s=0.,a=0.5;for(int i=0;i<3;i++){s+=a*vnoise(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s/0.875;}
mat2 rot2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec2 orbit(float ph,float k){return vec2(cos(ph+k)+0.32*sin(ph*2.+k*1.7),sin(ph+k*1.3)+0.28*cos(ph*2.-k));}
vec3 ramp(float t){t=clamp(t,0.,1.);vec3 c=uStops[0];
 for(int i=1;i<5;i++){if(float(i)<uN){float a=uPos[i-1],b=uPos[i];float k=clamp((t-a)/max(b-a,1e-4),0.,1.);k=k+(k*k*(3.-2.*k)-k)*0.5;c=mix(c,uStops[i],k);}}
 return c;}
vec3 lab2rgb(vec3 c){
 float l_=c.x+0.3963377774*c.y+0.2158037573*c.z;float m_=c.x-0.1055613458*c.y-0.0638541728*c.z;float s_=c.x-0.0894841775*c.y-1.2914855480*c.z;
 float l=l_*l_*l_,m=m_*m_*m_,s=s_*s_*s_;
 vec3 lin=vec3(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s);
 lin=clamp(lin,0.,1.);
 return mix(lin*12.92,1.055*pow(lin,vec3(1./2.4))-0.055,step(vec3(0.0031308),lin));}
// smooth rounded-corner radial label mask covering the full label zone with wide silky falloff
float labelMask(vec2 uv){float y=mix(uv.y,1.-uv.y,uLabelTop);
 vec2 d=vec2(max(uv.x-0.38,0.)/0.54,max(y-0.20,0.)/0.44);
 return smoothstep(1.0,0.30,length(d))*uLabelOn;}
// guarantee >=4.5:1 contrast across the entire label zone while leaving safe regions untouched
vec3 protectLabel(vec3 lab,vec2 uv){
 float lm=labelMask(uv);
 if(lm<=0.001)return lab;
 float excess=uInvert<0.5?smoothstep(uSafeL-0.08,uSafeL+0.04,lab.x):smoothstep(uSafeL+0.08,uSafeL-0.04,lab.x);
 vec3 safeCol=mix(uStops[0],lab,0.18);
 vec3 outLab=mix(lab,safeCol,lm*excess*0.85);
 if(uInvert<0.5){float capL=mix(1.,uSafeL,smoothstep(0.05,0.85,lm));outLab.x=min(outLab.x,capL);}
 else{float flrL=mix(0.,uSafeL,smoothstep(0.05,0.85,lm));outLab.x=max(outLab.x,flrL);}
 return outLab;}
// luminosity-aware fine film grain + blue-like interleaved dither (deep clean velvet blacks, zero banding)
vec3 finishRgb(vec3 lab,float grainBoost){
 vec3 rgb=lab2rgb(lab);
 float lum=dot(rgb,vec3(0.2126,0.7152,0.0722));
 float env=smoothstep(0.012,0.16,lum)*(1.-0.52*smoothstep(0.78,1.,lum));
 vec2 fc=gl_FragCoord.xy;
 float ign1=fract(52.9829189*fract(dot(fc+uSeed*13.7,vec2(0.06711056,0.00583715))));
 float ign2=fract(52.9829189*fract(dot(fc+vec2(37.2,19.8)+uSeed*7.3,vec2(0.06711056,0.00583715))));
 float dither=(ign1+ign2-1.)*(1.6/255.);
 float n=hash1(fc+uSeed*19.3)+hash1(fc*1.11+vec2(11.3,5.7)+uSeed*4.1)-1.;
 float film=n*uGrain*grainBoost*(0.2+0.92*env);
 return clamp(rgb+vec3(film+(uGrain>0.?dither:0.)),0.,1.);}
`;

// Main 11 forms implement: vec3 shade(vec2 uv, float asp, float ph, out float gBoost)
const SHADERS = {
soft: `vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=1.0;
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 dr=orbit(ph,uSeed)*uAmp*0.26;
 // silky domain-warped atmospheric curtains (broad low-contrast multi-hue haze, no round blobs)
 vec2 w1=vec2(vnoise(p*1.05+dr+2.1),vnoise(p*1.05-dr*0.8+6.4))-0.5;
 vec2 w2=vec2(vnoise(p*1.9-dr*0.6+w1*1.4+9.3),vnoise(p*1.9+dr*0.5+w1*1.4+1.7))-0.5;
 vec2 pw=p+uQ.x*(w1*0.74+w2*0.26);
 // sweeping broad luminous veil angled away from bottom-left label corner
 vec2 c1=vec2(uP.x*asp,uP.y)+orbit(ph,1.2)*uAmp*vec2(0.08*asp,0.06);
 vec2 d1=rot2(uP.z)*(pw-c1)*vec2(0.46,1.18);
 float r1=uP.w;
 float veil1=exp(-dot(d1,d1)/(r1*r1*1.45));
 // counter-sweeping deeper mist pocket for real uneven light range
 vec2 c2=vec2((0.26+0.42*hashF(4.2))*asp,0.58+0.30*hashF(7.1))+orbit(ph,3.4)*uAmp*vec2(0.07*asp,0.06);
 vec2 d2=rot2(uP.z+1.15)*(pw-c2)*vec2(0.52,1.32);
 float veil2=exp(-dot(d2,d2)/(r1*r1*1.35))*0.64;
 float haze=fbm(pw*1.25+dr*0.6+3.3);
 // wide tonal sweep with gentle uneven decay
 float f=clamp(0.05+veil1*0.78+veil2*0.36+(haze-0.48)*0.28,0.,1.);
 float t=uInvert<0.5?f:smoothstep(0.06,0.92,f);
 vec3 lab=ramp(t);
 // rich low-contrast multi-hue atmospheric drift across the opposite diagonal
 float hueWave=smoothstep(0.16,0.82,fbm(pw*0.95-dr*0.45+vec2(8.4,2.7))+0.32*(uv.x-uv.y*0.8));
 vec3 driftCol=vec3(mix(lab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 lab=mix(lab,driftCol,hueWave*uQ.y*smoothstep(0.05,0.62,f)*1.08);
 // subtle spark atmosphere tucked into the soft luminous shoulder
 vec2 sc=c1+vec2(-0.16*asp,0.12)+orbit(ph,5.1)*uAmp*0.07;
 float sp=exp(-dot(pw-sc,pw-sc)/(uQ.z*uQ.z*0.6))*smoothstep(0.24,0.84,f);
 lab=mix(lab,vec3(mix(lab.x,uSpark.x,0.35),uSpark.y,uSpark.z),clamp(sp*uSparkAmt*0.75,0.,0.68));
 float sheen=pow(veil1,2.4)*smoothstep(0.4,0.85,haze)*(uInvert<0.5?0.14:0.22);
 lab=mix(lab,uRim,sheen*uQ.w*0.52);
 return lab;}`,

studio: `vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=1.06;
 // photographic infinity cyclorama: deep velvet upper shadow, enveloping mid-wall wrap, bright seamless floor sweep
 float curve=0.018*pow((uv.x-0.5)*2.,2.);
 float hz=uP.x+curve+0.006*uAmp*sin(ph);
 // on light grounds, bias key light naturally toward the top-left headline side so warm shadow wraps organically to the right
 float sxSpot=uInvert<0.5?uP.y:(0.88-uP.y*0.68);
 vec2 spot=vec2(sxSpot+0.065*uAmp*sin(ph)+0.018*uAmp*cos(ph*2.),uQ.y+0.025*uAmp*cos(ph));
 // wide enveloping mid-wall studio bounce (NO round floating central spot!)
 vec2 dw=(uv-spot)*vec2(asp*0.42,0.78);
 float keyWrap=exp(-dot(dw,dw)/(uP.z*2.6));
 float wallRise=smoothstep(0.95,hz,uv.y);
 float wall=0.05+0.46*keyWrap+0.30*pow(wallRise,1.35);
 // dramatic velvety Hasselblad upper & side corner falloff
 float vCtr=uInvert<0.5?(0.5+uQ.w*0.22):0.34;
 float sx=abs(uv.x-vCtr)*1.85;
 float vig=1.-uQ.x*(0.58*smoothstep(0.26,1.12,sx)+0.64*smoothstep(0.36,1.02,uv.y)*(uInvert<0.5?1.:0.65));
 wall*=clamp(vig,0.06,1.);
 // bright, wide, diffused studio cyclorama floor catching specular key light
 float fy=clamp(uv.y/max(hz,0.05),0.,1.);
 vec2 pd=(uv-vec2(spot.x*0.92+0.04,hz*0.32))*vec2(asp*0.34,2.4);
 float pool=exp(-dot(pd,pd)*1.2);
 float floorL=(0.64+0.28*pow(1.-fy,0.7)+0.22*pool)*uP.w;
 float cove=smoothstep(hz+0.13,hz-0.09,uv.y);
 float lit=clamp(mix(wall,max(wall*0.88,floorL),cove),0.,1.);
 // authentic studio lighting physics on BOTH dark and light cycloramas
 float t=uInvert<0.5?lit:clamp((1.-lit)*0.82,0.,1.);
 vec3 lab=ramp(t);
 // warm/cool studio bounce drift across the mid-wall transition
 float midMask=smoothstep(0.10,0.52,lit)*(1.-smoothstep(0.68,0.98,lit));
 float sideBias=smoothstep(0.08,0.92,uSeed>30.?uv.x:1.-uv.x);
 vec3 bounce=vec3(mix(lab.x,uDrift.x,0.24),uDrift.y,uDrift.z);
 lab=mix(lab,bounce,midMask*(0.24+0.44*sideBias)*uQ.z);
 float fill=exp(-pow((1.-sideBias)/0.38,2.))*midMask*0.52;
 lab=mix(lab,vec3(mix(lab.x,uSpark.x,0.28),uSpark.y,uSpark.z),clamp(fill*uSparkAmt*0.62,0.,0.52));
 // soft foreground floor sheen
 float spec=pool*cove*(uInvert<0.5?0.24:0.32);
 lab=mix(lab,uRim,spec);
 return lab;}`,

edge: `vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=0.88;
 float x=uv.x,y=uv.y;
 // graceful undulating caustic horizon ridge hovering above a shadowed bottom lip
 float bx=uP.z+0.065*uAmp*sin(ph)+0.025*uAmp*cos(ph*2.+1.1);
 float wave=uP.w*sin((x-bx)*4.6+0.4*uAmp*sin(ph+uQ.w))*exp(-pow((x-bx)/0.52,2.));
 float dome=0.028*exp(-pow((x-bx)/0.34,2.));
 float y0=uP.x+wave+dome;
 float dy=y-y0;
 float side=mix(0.28,1.,smoothstep(0.,0.18,x)*smoothstep(1.,0.82,x));
 // plume height rises asymmetrically over the swell
 float h=uP.y*(0.55+0.68*exp(-pow((x-bx)/0.36,2.))*(0.9+0.1*cos(ph))+0.24*exp(-pow((x-(1.-bx))/0.28,2.)));
 float above=step(0.,dy);
 float plume=above*exp(-max(dy,0.)/max(h,0.04));
 float core=above*exp(-pow(max(dy,0.)/max(0.028+0.022*dome*18.,0.015),2.));
 // shadowed bottom lip beneath the floating ridge (creates 3D underglow depth)
 float under=(1.-above)*exp(dy/0.028)*0.52;
 // razor-clean bright caustic filament hugging the undulating crest
 float filW=0.008+0.007*exp(-pow((x-bx)/0.25,2.));
 float filament=exp(-pow(dy/filW,2.))*side*(0.75+0.25*cos(ph+x*3.));
 float intensity=clamp((plume*0.78+core*0.42+under)*side,0.,1.);
 vec3 lab=ramp(intensity);
 // independent horizontal multi-hue colour travel along the glowing ridge
 float sweep=clamp((x-0.12)*1.28+0.12*sin(ph+uQ.w),0.,1.);
 float driftBand=smoothstep(0.12,0.58,sweep)*(1.-0.38*smoothstep(0.75,1.,sweep));
 float sparkBand=smoothstep(0.52,0.92,sweep);
 float glowMask=clamp((plume+core*0.8+under*0.6)*side,0.,1.);
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 vec3 sCol=vec3(mix(lab.x,uSpark.x,0.38),uSpark.y,uSpark.z);
 lab=mix(lab,dCol,driftBand*glowMask*uQ.x*0.85);
 lab=mix(lab,sCol,sparkBand*glowMask*max(uSparkAmt,0.35)*0.75);
 // crisp luminous Fresnel filament along the crest
 lab=mix(lab,uRim,clamp(filament*0.72,0.,0.82));
 // subtle soft dark lip right at y=0
 lab=mix(lab,uStops[0],(1.-smoothstep(0.,0.032,y))*0.55);
 return lab;}`,

fluted: `vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=1.08;
 float N=uP.x;
 float sx=uv.x*N;
 float id=floor(sx);
 float s=fract(sx);
 float aa=max(0.02,1.25*N/uRes.x);
 // single-sided architectural glass blade refraction (like Firemind/Anthropic fluted glass, not round stripes!)
 float nx=(s-0.5)*2.;
 float rx=(id+0.5+nx*0.44)/N;
 float ry=uv.y+nx*0.036*uP.y;
 vec2 q=vec2(rx,ry);
 // dramatic asymmetric sweeping studio glow behind the glass: deep velvet shadow in upper-left & far-right, rich glowing arc below
 vec2 l1=vec2(uQ.x+0.10*uAmp*sin(ph),uQ.y+0.05*uAmp*cos(ph));
 vec2 d1=rot2(uP.w)*((q-l1)*vec2(asp*0.68,0.92));
 d1*=vec2(0.54,1.35);
 float glow1=exp(-dot(d1,d1)/0.24);
 vec2 l2=vec2(0.18+0.18*uP.z+0.07*uAmp*cos(ph+1.3),0.08+0.08*sin(ph));
 vec2 d2=(q-l2)*vec2(asp*0.58,1.35);
 float glow2=exp(-dot(d2,d2)/0.22)*0.68;
 // smooth periodic travelling highlight sweep
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 float diag=dot(q-vec2(0.58,0.34),ld);
 float sweep=exp(-pow((diag-0.36*sin(ph))/0.28,2.))*0.28*uAmp;
 // strong natural studio falloff toward top-left & far right edge
 float falloff=smoothstep(1.06,0.16,uv.y+0.28*(1.-uv.x))*smoothstep(1.03,0.82,uv.x);
 float bgLit=clamp((0.03+glow1*0.88+glow2*0.48+sweep)*(0.26+0.74*falloff),0.,1.);
 // asymmetric sawtooth curved glass profile: deep dark shadow on left groove, smoothly swelling to luminous glass lip on right!
 float blade=pow(clamp(s,0.,1.),1.25)*(1.-smoothstep(1.-aa*2.2,1.,s)*0.65);
 float reedCurve=mix(0.28,1.08,blade)*mix(0.75,1.,smoothstep(0.,aa*2.4,s));
 float lit=clamp(bgLit*reedCurve,0.,1.);
 float t=uInvert<0.5?lit:clamp(1.-lit*0.76,0.,1.);
 vec3 lab=ramp(t);
 // warm/cool internal dispersion along the illuminated side of each reed
 float disp=smoothstep(0.35,0.95,s)*bgLit;
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.28),uDrift.y,uDrift.z);
 lab=mix(lab,dCol,disp*uQ.z*0.72);
 // razor-clean curved Fresnel edge highlight right before the seam drop
 float edgeRim=exp(-pow((s-0.91)/0.048,2.))*(1.-smoothstep(1.-aa*1.8,1.,s));
 float fresnel=edgeRim*(0.06+0.78*pow(bgLit,1.05))*uQ.w;
 lab=mix(lab,uRim,clamp(fresnel*(uInvert<0.5?0.68:0.55),0.,0.76));
 // crisp razor shadow step right at the flute groove
 float groove=(1.-smoothstep(0.,aa*2.2,s))*(uInvert<0.5?0.62:0.22);
 lab=mix(lab,uInvert<0.5?uStops[0]*0.55:ramp(0.74),groove);
 return lab;}`,

dots: `float dotWave(vec2 uv,float asp,float ph){
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 dr=orbit(ph,uSeed)*uAmp*0.24;
 vec2 ld=vec2(cos(uP.z),sin(uP.z));
 vec2 pd=vec2(-ld.y,ld.x);
 float across=dot(uv-vec2(0.56,0.52),pd)+0.20*sin(dot(uv-0.5,ld)*3.2+ph+uQ.w)+0.11*(vnoise(p*1.45+dr)-0.5);
 float rib=exp(-across*across/0.16);
 float swell=fbm(p*uP.y+dr+0.95*fbm(p*0.72-dr*0.7+3.2));
 float along=smoothstep(-0.68,0.54,dot(uv-0.5,ld));
 float w=clamp(rib*(0.42+0.78*swell)*mix(0.42,1.1,along),0.,1.);
 return smoothstep(0.12,0.88,w);}
float hexDot(vec2 uv,float asp,float N,vec2 off,out vec2 cellUv){
 vec2 g=vec2(uv.x*N,uv.y*N/asp)+off;
 float row=floor(g.y);float odd=mod(row,2.);
 g.x+=odd*0.5;
 vec2 id=floor(g);vec2 cu=fract(g)-0.5;
 cellUv=vec2((id.x+0.5-odd*0.5)/N,(id.y+0.5)*asp/N);
 return length(cu);}
vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=0.68;
 // smooth cloth/lens coordinate warp so dot rows curve gracefully over the luminous swell
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 dr=orbit(ph,uSeed+2.)*uAmp*0.22;
 vec2 warp=vec2(vnoise(p*1.25+dr+1.3)-0.5,vnoise(p*1.25-dr+5.9)-0.5)*uQ.x;
 vec2 uvw=uv+warp;
 float bgW=dotWave(uvw,asp,ph);
 // optical tri-chromatic equilateral prism dot triad (clearly legible sub-dot dispersion like g3 ref!)
 float N=uP.x;
 float aa=1.45*N/uRes.x;
 float sep=uP.w*(0.72+0.42*bgW);
 vec2 oA=rot2(uP.z)*vec2(sep,0.);
 vec2 oB=rot2(uP.z+2.0944)*vec2(sep,0.);
 vec2 oC=rot2(uP.z+4.1888)*vec2(sep,0.);
 vec2 cA,cB,cC;
 float dA=hexDot(uvw,asp,N,oA,cA);
 float dB=hexDot(uvw,asp,N,oB,cB);
 float dC=hexDot(uvw,asp,N,oC,cC);
 float wA=dotWave(cA,asp,ph),wB=dotWave(cB,asp,ph),wC=dotWave(cC,asp,ph);
 float rA=mix(0.0,0.34,pow(wA,0.82))*smoothstep(0.05,0.16,wA);
 float rB=mix(0.0,0.33,pow(wB,0.86))*smoothstep(0.06,0.18,wB);
 float rC=mix(0.0,0.31,pow(wC,0.90))*smoothstep(0.08,0.22,wC);
 float mA=1.-smoothstep(rA-aa,rA+aa,dA);
 float mB=1.-smoothstep(rB-aa,rB+aa,dB);
 float mC=1.-smoothstep(rC-aa,rC+aa,dC);
 // soft velvety out-of-focus optical glow behind the sharp chromatic dots
 vec3 base=ramp(bgW*uQ.y*0.68);
 base=mix(base,vec3(mix(base.x,uDrift.x,0.32),uDrift.y,uDrift.z),bgW*0.36);
 // distinct harmonious chromatic sub-dot hues (palette body + drift neighbour + mud-free spark prism)
 vec3 colA=ramp(clamp(0.45+0.55*wA,0.,1.));
 vec3 colB=vec3(clamp(mix(colA.x,uDrift.x,0.45),0.44,0.88),uDrift.y*1.22,uDrift.z*1.22);
 vec3 colC=vec3(clamp(mix(colA.x,uSpark.x,0.48),0.46,0.88),uSpark.y*1.18,uSpark.z*1.18);
 // subtle clean high-lightness optical prism edge tint (rose-warm vs cool-cyan, never olive mud)
 colB.y+=0.028*smoothstep(0.35,0.9,wB);
 colC.z-=0.032*smoothstep(0.35,0.9,wC);
 vec3 lab=base;
 lab=mix(lab,colB,mB*(0.62+0.34*wB)*uQ.z);
 lab=mix(lab,colC,mC*(0.56+0.34*wC)*0.84);
 lab=mix(lab,colA,mA*(0.68+0.30*wA));
 // luminous soft white-tinted glint where triads fuse at the brightest crest
 float fuse=mA*mB*pow(wA,1.5);
 lab=mix(lab,uRim,fuse*0.34);
 return lab;}`,

arc: `vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=0.82;
 // compositional variety: subtle tilt + radius + sweeping anamorphic crescent bloom
 vec2 ctr=vec2(0.5+uQ.y,0.46);
 vec2 uvR=rot2(uQ.z)*((uv-ctr)*vec2(asp,1.))+vec2(0.,0.46);
 float R=uP.x;
 float top=uP.y+0.01*uAmp*sin(ph);
 vec2 c=vec2(0.,top-R);
 vec2 p=uvR-c;
 float d=length(p)-R;
 float ang=atan(p.x,p.y);
 float along=ang*R;
 // crescent shoulder position breathes smoothly along the arc
 float fa=uQ.x+0.18*uAmp*sin(ph)+0.06*uAmp*cos(ph*2.+0.9);
 float aDist=abs(along-fa);
 // anamorphic crescent thickness: broad silky bloom at the shoulder, razor-thin taper at the horns
 float crescent=exp(-pow(aDist/0.34,2.))*0.85+0.35*exp(-pow(aDist/0.72,2.));
 float span=1.-smoothstep(0.28,1.15,abs(along)/max(asp,1.));
 float w=uP.z*(0.65+0.95*crescent);
 float core=exp(-pow(d/w,2.));
 float halo=d>0.?exp(-d/(w*uP.w*(0.65+0.7*crescent))):exp(d/(w*1.9));
 // faint secondary refractive optical echo ring behind the primary rim
 float d2=d-0.055-0.025*crescent;
 float ghost=exp(-pow(d2/(w*2.6),2.))*0.18*crescent*span;
 // anamorphic horizontal-along-arc glow instead of a hard round white star dot
 float bloom=exp(-pow(d/(w*3.4),2.))*exp(-pow(aDist/0.22,2.))*0.55;
 float f=clamp((core*0.86+halo*0.46+ghost)*mix(0.22,1.,span)+bloom,0.,1.);
 // faint atmospheric interior sheen just inside the dark globe
 f=clamp(f+(d<0.?0.055*exp(d*6.5)*crescent:0.),0.,1.);
 vec3 lab=ramp(f);
 // chromatic scatter: outer atmospheric halo shifts subtly into sister hue + spark whisper
 float outerMask=smoothstep(0.,w*4.,d)*halo*mix(0.3,1.,span);
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 lab=mix(lab,dCol,clamp(outerMask*0.85,0.,0.72));
 float spM=exp(-pow((along-(fa+0.26))/0.35,2.))*halo*0.65;
 lab=mix(lab,vec3(mix(lab.x,uSpark.x,0.38),uSpark.y,uSpark.z),clamp(spM*max(uSparkAmt,0.3)*0.65,0.,0.55));
 // crisp razor-thin specular rim filament along the lit crescent
 float rimF=exp(-pow(d/max(w*0.46,0.003),2.))*(0.35+0.65*crescent)*mix(0.25,1.,span);
 lab=mix(lab,uRim,clamp(rimF*0.85,0.,0.9));
 return lab;}`,

contour: `float topo(vec2 uv,float asp,float ph){
 vec2 dr=orbit(ph,uSeed)*uAmp*0.2;
 vec2 p=vec2(uv.x*asp,uv.y)*uP.y;
 // smooth architectural terrain (broad flowing ridges, no scratchy jitter)
 vec2 w=vec2(vnoise(p*0.72-dr+2.1),vnoise(p*0.72+dr+6.3))-0.5;
 float n1=vnoise(p+w*uQ.x*3.2+dr);
 float n2=vnoise(p*1.85-dr*0.6+w*1.6+4.4);
 float v=n1*0.68+n2*0.32;
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 v=mix(v,dot(uv-0.5,ld)+0.5,0.44);
 return smoothstep(0.14,0.88,v);}
vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=0.96;
 float v=topo(uv,asp,ph);
 // analytical gradient for directional glass edge lighting
 float eps=0.0055;
 vec2 grad=vec2(topo(uv+vec2(eps,0.),asp,ph)-v,topo(uv+vec2(0.,eps),asp,ph)-v);
 float gLen=max(length(grad),1e-4);
 vec2 gDir=grad/gLen;
 vec2 lightD=vec2(cos(uQ.z),sin(uQ.z));
 float facing=dot(gDir,lightD);
 float B=uP.x;
 float x=v*B;
 float b=floor(x);
 float e=fract(x);
 // backlit translucent smoked-glass shading INSIDE each terrace (never flat posterized steps!)
 float baseT=b/max(B-1.,1.);
 float nextT=min(1.,(b+1.)/max(B-1.,1.));
 float innerGrad=(e-0.5)*0.55/(B-1.);
 float castShadow=exp(-e/0.14)*0.075*(uInvert<0.5?-1.:0.75);
 float aa=clamp(gLen*B*0.38,0.015,0.085);
 float stepMix=smoothstep(1.-aa,1.,e);
 float f=clamp(mix(baseT+innerGrad+castShadow,nextT-0.55*0.5/(B-1.),stepMix),0.,1.);
 vec3 lab=ramp(f);
 // independent subtle hue drift across elevation bands
 float driftW=smoothstep(0.15,0.85,uv.x*0.55+(1.-uv.y)*0.45);
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.24),uDrift.y,uDrift.z);
 lab=mix(lab,dCol,driftW*uQ.w*0.52);
 // razor-thin directional Fresnel rim on step lips facing the light, fine shadow crease on opposite side
 float edgeBand=1.-smoothstep(0.,max(aa*1.35,0.045),min(e,1.-e));
 float litRim=edgeBand*smoothstep(-0.15,0.85,facing)*uP.z;
 float darkRim=edgeBand*smoothstep(0.1,-0.8,facing)*0.22;
 lab=mix(lab,uRim,clamp(litRim*(uInvert<0.5?0.62:0.55),0.,0.68));
 lab=mix(lab,uInvert<0.5?uStops[0]*0.6:ramp(0.85),darkRim);
 return lab;}`,

halo: `vec3 shade(vec2 uv,float asp,float ph,out float gb){
 // Stitch-style matte finely grained multi-hue halo border around a crisp calm panel
 vec2 p=(uv-0.5)*vec2(asp,1.);
 float m=uP.x;
 vec2 hs=vec2(asp*0.5-m,0.5-m);
 float rad=min(uP.y,min(hs.x,hs.y)*0.6);
 vec2 q=abs(p)-hs+rad;
 float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
 float aa=1.5/uRes.y;
 // outer frame mask vs crisp inner panel mask
 float outerM=smoothstep(-aa,aa,sd);
 // quiet, tactile, low-contrast multi-hue perimeter drift around the frame
 float ang=atan(p.y,p.x)+uP.z+0.25*uAmp*sin(ph);
 vec2 dr=orbit(ph,uSeed)*uAmp*0.22;
 float cloud=fbm(p*1.35+dr+2.8);
 float p1=0.5+0.5*sin(ang);
 float p2=0.5+0.5*cos(ang*1.0+1.15);
 float frameT=uInvert<0.5?mix(0.32,0.78,clamp(0.55*p1+0.45*cloud,0.,1.)):mix(0.32,0.68,clamp(0.55*p1+0.45*cloud,0.,1.));
 vec3 frameLab=ramp(frameT);
 // multi-hue low-contrast perimeter travel (e.g. warm honey -> dusty rose -> cool sage)
 vec3 dCol=vec3(mix(frameLab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 vec3 sCol=vec3(mix(frameLab.x,uSpark.x,0.32),uSpark.y,uSpark.z);
 frameLab=mix(frameLab,dCol,smoothstep(0.22,0.84,p2)*uQ.x*0.88);
 frameLab=mix(frameLab,sCol,smoothstep(0.45,0.92,1.-p1)*max(uSparkAmt,0.32)*0.65);
 // subtle natural corner vignette on outer edge of halo frame
 float outerFall=1.-0.14*smoothstep(m*0.55,m*1.15,sd);
 frameLab.x*=uInvert<0.5?outerFall:mix(1.,0.97,1.-outerFall);
 // crisp, calm inner card surface with ultra-subtle natural top-to-bottom tone
 float panelGrad=mix(0.0,0.032,1.-uv.y);
 vec3 panelLab=ramp(panelGrad);
 if(uInvert>0.5)panelLab.x=min(0.978,panelLab.x+0.012);
 // whisper-thin ambient light kiss just inside the card rim (zero fuzzy smear!)
 float softKiss=(1.-outerM)*exp(sd/0.014)*0.11;
 panelLab=mix(panelLab,frameLab,softKiss);
 vec3 lab=mix(panelLab,frameLab,outerM);
 // surgical razor-thin glass/paper hairline seam right at sd=0
 float seam=exp(-pow(sd/max(aa*1.25,0.0022),2.));
 float topLight=smoothstep(-0.4,0.8,uv.y-0.35*uv.x);
 vec3 seamCol=mix(uInvert<0.5?uStops[0]*0.6:ramp(0.65),uRim,0.38+0.62*topLight);
 lab=mix(lab,seamCol,seam*(uInvert<0.5?0.52:0.65));
 // extra tactile matte paper grain on the outer halo ring, quieter inside the calm card
 gb=mix(0.75,1.45,outerM);
 return lab;}`,

glass: `vec3 bgGlass(vec2 uv,float asp,float ph){
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 dr=orbit(ph,uSeed)*uAmp*0.24;
 vec2 c1=vec2((0.68+0.14*hashF(1.4))*asp,0.62+0.18*hashF(2.8))+dr*0.35;
 vec2 c2=vec2((0.36+0.22*hashF(4.1))*asp,0.28+0.24*hashF(5.7))-dr*0.3;
 vec2 d1=rot2(uP.z)*(p-c1)*vec2(0.7,1.15);
 vec2 d2=rot2(-uP.z*0.8)*(p-c2)*vec2(0.85,1.0);
 float g1=exp(-dot(d1,d1)/0.24);
 float g2=exp(-dot(d2,d2)/0.28)*0.72;
 float f=clamp(0.06+g1*0.84+g2*0.44,0.,1.);
 vec3 lab=ramp(f);
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 lab=mix(lab,dCol,clamp(g2*0.95*uQ.y,0.,0.76));
 lab=mix(lab,vec3(mix(lab.x,uSpark.x,0.35),uSpark.y,uSpark.z),clamp(pow(g1,1.8)*uSparkAmt*0.62,0.,0.55));
 return lab;}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=1.0;
 float aa=1.8/uRes.y;
 // two overlapping tilted frosted optical glass planes (inspired by Gemini glass card & Apple liquid glass)
 vec2 p=(uv-0.5)*vec2(asp,1.);
 vec2 sh1=orbit(ph,1.5)*uAmp*0.025;
 vec2 p1=rot2(uP.z)*(p-vec2(0.18*asp,0.06)-sh1);
 float sd1=rbox(p1,vec2(0.46*asp,0.44),uP.w);
 vec2 p2=rot2(uP.z-0.22)*(p-vec2(0.34*asp,-0.16)+sh1*0.8);
 float sd2=rbox(p2,vec2(0.38*asp,0.34),uP.w*0.85);
 float m1=1.-smoothstep(-aa,aa*1.6,sd1);
 float m2=1.-smoothstep(-aa,aa*1.6,sd2);
 // optical refraction displacement inside each glass sheet
 vec2 uv1=uv+vec2(0.038,-0.026)*m1+vec2(-0.03,0.032)*m2;
 vec3 bg=bgGlass(uv,asp,ph);
 // frosted diffusion: gentle multi-tap blur approximation across the glass pane
 vec3 refr=(bgGlass(uv1,asp,ph)*0.48+bgGlass(uv1+vec2(0.032,0.02),asp,ph)*0.26+bgGlass(uv1-vec2(0.028,0.024),asp,ph)*0.26);
 // subtle satin frosting lift + diagonal internal sheen across pane 1
 float diag1=smoothstep(-0.45,0.65,p1.x*0.7-p1.y*0.8);
 vec3 pane1=mix(refr,uRim,0.045+0.075*pow(diag1,2.0)*(uInvert<0.5?1.:0.75));
 vec3 lab=mix(bg,pane1,m1*0.92);
 // second overlapping pane adds layered glass depth
 float diag2=smoothstep(-0.35,0.55,p2.y*0.8+p2.x*0.5);
 vec3 pane2=mix(lab,mix(refr,uRim,0.06+0.08*diag2),0.82);
 lab=mix(lab,pane2,m2*0.88);
 // soft glass drop shadow just outside each pane edge
 float shd1=smoothstep(0.,0.065,sd1)*(1.-smoothstep(0.,0.065,sd1))*4.*(1.-m1);
 float shd2=smoothstep(0.,0.05,sd2)*(1.-smoothstep(0.,0.05,sd2))*4.*(1.-m2);
 lab=mix(lab,uInvert<0.5?uStops[0]*0.55:ramp(0.72),clamp((shd1*0.18+shd2*0.14),0.,0.25));
 // anisotropic liquid-glass Fresnel specular bevel (strongest on corners catching light, whisper-thin along shadowed sides)
 float e1=exp(-pow(sd1/max(aa*1.45,0.0028),2.));
 float e2=exp(-pow(sd2/max(aa*1.45,0.0028),2.));
 float glint1=0.16+0.84*pow(smoothstep(-0.35,0.62,p1.y*0.75-p1.x*0.65),1.3);
 float glint2=0.14+0.86*pow(smoothstep(-0.35,0.62,p2.x*0.5+p2.y*0.7),1.3);
 lab=mix(lab,uRim,clamp(e1*glint1*0.78+e2*glint2*0.62,0.,0.86));
 // ultra-delicate frosted micro-dot texture kissing the luminous corner of glass pane 1 (echoing g2 ref)
 vec2 dg=vec2(uv.x*92.,uv.y*92./asp);
 float microDot=1.-smoothstep(0.16,0.34,length(fract(dg)-0.5));
 float cornerGlow=m1*smoothstep(0.28,0.94,uv.x)*smoothstep(0.62,0.04,uv.y);
 lab=mix(lab,uRim,microDot*cornerGlow*(uInvert<0.5?0.17:0.14));
 gb=mix(0.95,1.25,max(m1,m2));
 return lab;}`,

caustic: `vec2 foldPair(vec2 p,float ph,float off){
 vec2 dr=orbit(ph,uSeed+off)*uAmp*0.24;
 vec2 q=rot2(uP.y)*p;
 vec2 w=vec2(vnoise(q*1.15+dr+2.4),vnoise(q*1.15-dr*0.8+7.1))-0.5;
 float psi1=q.x*uP.x+w.x*uQ.x*3.6+0.85*sin(q.y*2.2+ph+uQ.w)+off;
 float psi2=(q.x*0.58+q.y*0.82)*(uP.x*0.86)-w.y*uQ.x*3.1+0.72*cos(q.x*1.8-ph+1.3)+off*0.75;
 // broad silky folded light body + crisp concentrated caustic ridge
 float body=0.5+0.5*cos(psi1)*0.6+0.5*cos(psi2)*0.4;
 float ridge1=pow(clamp(1.-abs(sin(psi1)),0.,1.),3.6);
 float ridge2=pow(clamp(1.-abs(sin(psi2)),0.,1.),3.2);
 float ridge=clamp(ridge1*0.75+ridge2*0.58+ridge1*ridge2*0.42,0.,1.);
 return vec2(clamp(body,0.,1.),ridge);}
vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=0.95;
 vec2 p=vec2(uv.x*asp,uv.y);
 // sweeping diagonal atmospheric light envelope (rich shadow/mist depth away from the label corner!)
 vec2 ctr=vec2((0.62+0.16*hashF(2.1))*asp,0.32+0.24*hashF(3.7));
 vec2 d=rot2(uP.y*0.55)*(p-ctr)*vec2(0.55,1.02);
 float env=exp(-dot(d,d)/0.58);
 float disp=0.22*uP.w;
 vec2 f0=foldPair(p,ph,0.);
 vec2 fP=foldPair(p,ph,disp);
 vec2 fM=foldPair(p,ph,-disp);
 // ensure deep sculptural contrast on BOTH dark grounds and airy light grounds!
 float body=clamp(0.06+0.44*env*f0.x+0.54*(0.28+0.72*env)*f0.y,0.,1.);
 float t=uInvert<0.5?body:smoothstep(0.10,0.78,1.-body);
 vec3 lab=ramp(t);
 // iridescent glass-prism edge fringes flanking each caustic fold
 float prismP=clamp((fP.y-f0.y*0.58)*1.5,0.,1.)*(0.35+0.65*env);
 float prismM=clamp((fM.y-f0.y*0.58)*1.5,0.,1.)*(0.35+0.65*env);
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.36),uDrift.y,uDrift.z);
 vec3 sCol=vec3(mix(lab.x,uSpark.x,0.36),uSpark.y,uSpark.z);
 lab=mix(lab,dCol,clamp(prismP*uQ.z*0.92+env*f0.x*0.32,0.,0.8));
 lab=mix(lab,sCol,clamp(prismM*max(uSparkAmt,0.38)*0.82,0.,0.68));
 // silky glowing caustic crest highlights
 float crest=pow(f0.y,1.9)*(0.3+0.7*env)*uP.z;
 lab=mix(lab,uRim,clamp(crest*(uInvert<0.5?0.74:0.56),0.,0.8));
 return lab;}`,

lens: `vec3 lensBg(vec2 p,float asp,float ph){
 vec2 dr=orbit(ph,uSeed)*uAmp*0.22;
 vec2 lDir=vec2(cos(uQ.x),sin(uQ.x));
 vec2 c1=vec2(uP.x*asp,uP.y)+lDir*0.14+dr*0.25;
 float g1=exp(-dot(p-c1,p-c1)/0.38);
 float g2=exp(-dot(p-(c1-lDir*0.62),p-(c1-lDir*0.62))/0.44)*0.62;
 float n=fbm(p*1.15+dr*0.6+3.1);
 float f=clamp(0.03+g1*0.88+g2*0.44+(n-0.5)*0.24,0.,1.);
 float t=uInvert<0.5?f:clamp(0.02+(1.-f)*0.96,0.,1.);
 vec3 lab=ramp(t);
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 lab=mix(lab,dCol,clamp(g2*0.92*uQ.z+0.20*n,0.,0.74));
 lab=mix(lab,vec3(mix(lab.x,uSpark.x,0.34),uSpark.y,uSpark.z),clamp(pow(g1,1.8)*uSparkAmt*0.58,0.,0.52));
 return lab;}
vec3 shade(vec2 uv,float asp,float ph,out float gb){
 gb=0.96;
 vec2 p=vec2(uv.x*asp,uv.y);
 float aa=1.6/max(uRes.y,300.);
 // one grand off-axis anamorphic optical glass dish + single distant eccentric glass arc (zero concentric target rings)
 vec2 axis=vec2(uP.x*asp,uP.y)+orbit(ph,2.3)*uAmp*0.032;
 vec2 lDir=vec2(cos(uQ.x),sin(uQ.x));
 mat2 tilt=rot2(uR.z);
 vec2 d1=tilt*(p-axis);
 vec2 e1=vec2(d1.x,d1.y*uP.w);
 float dist1=length(e1);
 float r1=uP.z;
 float sd1=dist1-r1;
 float in1=1.-smoothstep(-aa*1.2,aa*1.8,sd1);
 vec2 rad1=rot2(-uR.z)*(e1/max(dist1,1e-4));
 float facing1=dot(rad1,lDir);
 // genuine convex magnification bend inside the primary optical lens
 float lensCurve=smoothstep(r1,0.,dist1);
 vec2 refr=in1*rad1*(0.082+0.048*lensCurve);
 // distant sweeping secondary glass arc kissing the outer field
 vec2 c2=axis-lDir*(r1*0.55+uQ.y);
 vec2 d2=tilt*(p-c2);
 vec2 e2=vec2(d2.x,d2.y*(0.86+0.22/uP.w));
 float dist2=length(e2);
 float r2=r1*uR.x;
 float sd2=dist2-r2;
 float in2=1.-smoothstep(-aa*1.5,aa*2.2,sd2);
 vec2 rad2=rot2(-uR.z)*(e2/max(dist2,1e-4));
 float facing2=dot(rad2,lDir);
 refr-=in2*rad2*0.036;
 vec3 lab=lensBg(p+refr,asp,ph);
 // subtle satin inner lens frost + chromatic dispersion hugging the lit crescent shoulder
 float cres1=pow(smoothstep(-0.22,0.92,facing1),1.55);
 float innerFrost=in1*exp(min(sd1,0.)/0.14)*(0.32+0.68*cres1);
 float outerAura=(1.-in1)*exp(-max(sd1,0.)/0.16)*cres1;
 vec3 dCol=vec3(mix(lab.x,uDrift.x,0.34),uDrift.y,uDrift.z);
 lab=mix(lab,dCol,clamp((innerFrost*0.44+outerAura*0.48)*uQ.w,0.,0.56));
 // delicate shadow depth behind the unlit back bevel for physical glass thickness
 float rim1=exp(-pow(sd1/max(aa*1.5,0.003),2.));
 float rim2=exp(-pow(sd2/max(aa*1.7,0.0035),2.));
 float back1=pow(smoothstep(0.22,-0.85,facing1),1.3);
 lab=mix(lab,uInvert<0.5?uStops[0]*0.58:ramp(0.78),clamp(rim1*back1*0.28+(1.-in1)*exp(-max(sd1,0.)/0.06)*back1*0.14,0.,0.34));
 // razor-refined directional specular crescent highlights
 float lit1=rim1*(0.05+0.95*cres1);
 float lit2=rim2*pow(smoothstep(-0.18,0.9,facing2),1.8)*0.48;
 lab=mix(lab,uRim,clamp((lit1+lit2)*uR.y*(uInvert<0.5?0.78:0.64),0.,0.86));
 return lab;}`
};

const MAIN_SHADE = `void main(){
 vec2 uv=vUv;float asp=uRes.x/uRes.y;float ph=TAU*uTime/uPeriod;float gb=1.;
 vec3 lab=shade(uv,asp,ph,gb);
 lab=protectLabel(lab,uv);
 gl_FragColor=vec4(finishRgb(lab,gb),1.);}`;

/* ---------------- archived painted light shaders (untouched, parked in experiments) ---------------- */
const PAINT = `float poster(float x,float n,float e){x=clamp(x,0.,1.);float y=x*(n-1.);float b=floor(y);return mix((b+smoothstep(0.5-e,0.5+e,y-b))/(n-1.),x,0.22);}
vec2 wob(vec2 p,float fq,float a){return p+(vec2(vnoise(p*fq),vnoise(p*fq+vec2(5.2,1.3)))-0.5)*a;}
`;
const SKYCORE = `vec3 bank(vec2 p,float base,float w,float topH,float k,vec3 L,float aa){
 if(p.y<base-0.01)return vec3(0.);
 vec2 g=vec2(p.x/w,(p.y-base)/(w*0.75));vec2 gi=floor(g);
 float ed=-9.,acc=0.,hra=0.;vec2 gr=vec2(0.);float kz=7./w;
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
  vec2 c=gi+vec2(float(i),float(j));
  if(c.y<0.)continue;
  float h1=hash1(c+vec2(k*17.,3.)),h2=hash1(c*1.7+vec2(5.,k*5.)),h3=hash1(c*2.3+vec2(k*9.,7.));
  float env=topH*smoothstep(0.22,0.8,vnoise(vec2(c.x*0.21+k*11.,k*3.)));
  float cy=(c.y+0.25+0.5*h2)*w*0.75;
  if(cy>env)continue;
  vec2 ctr=vec2((c.x+0.2+0.6*h1)*w,base+cy);
  float r=w*(0.62+0.45*h3)*(1.-0.32*cy/max(env,1e-3));
  vec2 d=p-ctr;float dl=length(d);
  ed=max(ed,r-dl);
  float z2=r*r-dl*dl;if(z2<=0.)continue;
  float z=max(sqrt(z2),r*0.12);
  float e=exp(kz*(z-cy*0.1-w));
  acc+=e;gr+=e*(-d/z);hra+=e*clamp((cy+d.y)/max(env,w),0.,1.);
 }}
 if(ed<=0.||acc<=0.)return vec3(0.);
 gr/=acc;float hr=hra/acc;
 vec3 n=normalize(vec3(-gr,1.));
 float cov=smoothstep(0.,aa,ed)*smoothstep(base-aa*0.5,base+aa*0.5,p.y);
 float lt=clamp(dot(n,L)*0.55+hr*0.5+0.1,0.,1.)*mix(0.55,1.,smoothstep(0.,w*0.9,p.y-base));
 float rim=(1.-smoothstep(aa*0.6,aa*4.,ed))*smoothstep(0.05,0.55,dot(normalize(n.xy+1e-5),L.xy));
 return vec3(cov,lt,rim);}
float specks(vec2 uv,float asp,float ph){
 if(uR.z<=0.)return 0.;
 vec2 gp=vec2(uv.x*asp,uv.y)*230.;vec2 id=floor(gp);vec2 cu=fract(gp)-0.5;
 float tr=9.;
 for(int k=0;k<2;k++){float fk=float(k);float yc=0.58+0.22*fk+0.07*sin(uv.x*asp*(2.2+fk)+hashF(fk+20.)*6.28+ph);tr=min(tr,abs(uv.y-yc));}
 float band=1.-smoothstep(0.,0.045*(0.55+0.45*sin(uv.x*asp*3.1+hashF(31.)*6.28)),tr);
 float on=step(1.-band*uR.z*10.,hash1(id+vec2(uSeed*13.,1.)));
 return on*(1.-smoothstep(0.16,0.32,length(cu)));}
float upperSky(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec3 L=normalize(vec3(cos(uP.w),sin(uP.w),0.75));
 float y0=max(yH,0.);
 float ys=clamp((uv.y-y0)/max(1.-y0,0.15),0.,1.);
 float f=mix(Hh,Z,pow(ys,0.8));
 float shF=mix(Z,Hh,0.42);
 sp=0.;
 vec2 p=vec2(uv.x*asp,uv.y);float aa=1.6/uRes.y;
 for(int k=0;k<3;k++){float fk=float(k);
  float w=uP.z*(0.022+0.022*fk);
  vec2 q=p+vec2(sin(ph)*uAmp*0.022*(fk+1.)+fk*3.7,0.);
  q=wob(q,5./w,w*0.08);
  vec3 b=bank(q,yH+0.004*(2.-fk),w,uP.y*(0.36+0.22*fk),fk+1.+uSeed*3.1,L,aa);
  float t=poster(b.y,N,0.05);
  float fade=(2.-fk)*0.2;
  float fc=mix(mix(shF,litF,t),Hh,fade);
  fc=mix(fc,min(1.,litF+0.05),b.z*0.9);
  f=mix(f,fc,b.x);
  float pool=smoothstep(0.5,0.74,vnoise(q*1.4+vec2(fk*5.,0.)+0.4*vec2(cos(ph),sin(ph))));
  sp=mix(sp,pool*smoothstep(0.55,0.9,t)*(1.-fade),b.x);
 }
 float sk=specks(uv,asp,ph);
 f=mix(f,Z*0.75,sk);
 return f;}
float seaRows(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec3 L=normalize(vec3(cos(uP.w),sin(uP.w),0.75));
 float dy=yH-uv.y;
 float shF=mix(Z,Hh,0.42);
 float f=mix(mix(Z,Hh,0.6),mix(Z,shF,0.4),smoothstep(0.,0.5,dy));
 sp=0.;
 vec2 p=vec2(uv.x*asp,uv.y);float aa=1.6/uRes.y;
 for(int r=0;r<6;r++){float fr=float(r);
  float dist=0.016*pow(1.75,fr);
  float w=uP.z*0.011*pow(1.75,fr);
  vec2 q=p+vec2(sin(ph)*uAmp*0.016*(fr+1.)+fr*2.3,0.);
  q=wob(q,5./w,w*0.08);
  vec3 b=bank(q,yH-dist-w*0.9,w,w*1.8,fr+7.+uSeed*3.1,L,aa*(1.+fr*0.25));
  float t=poster(b.y,N,0.05);
  float fade=max(0.,3.-fr)*0.16;
  float fc=mix(mix(shF,litF,t),Hh,fade);
  fc=mix(fc,min(1.,litF+0.05),b.z*0.9);
  f=mix(f,fc,b.x);
  float pool=smoothstep(0.5,0.72,vnoise(q*vec2(1.,2.6)/(0.3+fr*0.2)+vec2(fr*3.,0.)+0.4*vec2(cos(ph),sin(ph))));
  sp=mix(sp,pool*smoothstep(0.5,0.9,t)*(1.-fade),b.x);
 }
 return f;}
float water(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y;
 float dy=yH-uv.y;
 float zd=0.1/(dy+0.012);
 vec2 P=vec2((uv.x-0.5)*asp*zd,zd);
 float rl=0.;
 for(int i=0;i<3;i++){float fi=float(i);
  vec2 c=vec2((hashF(fi+3.)-0.5)*1.4,0.35+hashF(fi+9.)*1.6);
  float R=fract(uTime/uPeriod+hashF(fi+5.))*0.9;
  float dd=length(P-c);float wl=0.012*zd;
  for(int j=0;j<3;j++){float rr=R-float(j)*0.09;if(rr>0.)rl+=(1.-smoothstep(0.,wl,abs(dd-rr)))*(1.-R/0.9);}
 }
 vec2 m=vec2(uv.x+rl*0.003,yH+dy*0.9);
 float spr;float fr=upperSky(m,asp,ph,spr);
 float f=mix(fr,Z,0.16+0.3*smoothstep(0.,0.5,dy));
 float st=vnoise(vec2(P.x*1.2,P.y*9.)+vec2(sin(ph)*0.3,0.));
 f=mix(f,min(1.,f+0.07),smoothstep(0.62,0.66,st)*0.55*(1.-smoothstep(0.,0.4,dy)));
 f=mix(f,min(1.,Hh+0.06),clamp(rl,0.,1.)*0.75);
 sp=spr*0.55;
 return f;}
`;
const LEGACY_FIELDS = {
  sky: PAINT + SKYCORE + `float field(vec2 uv,float asp,float ph,out float sp){if(uv.y>=uP.x)return upperSky(uv,asp,ph,sp);return seaRows(uv,asp,ph,sp);}`,
  water: PAINT + SKYCORE + `float field(vec2 uv,float asp,float ph,out float sp){if(uv.y>=uP.x)return upperSky(uv,asp,ph,sp);return water(uv,asp,ph,sp);}`,
  canopy: PAINT + `float mass(vec2 c,vec2 mo){return vnoise(c*1.5+mo)*0.6+vnoise(c*3.4+mo.yx)*0.4;}
vec3 dabs(vec2 p,float s,float k,vec2 Ld,float th,float edgeK,float asp,float aa){
 vec2 gi=floor(p/s);
 float bz=-9.,cov=0.,lt=0.5;vec2 mo=vec2(k*4.,uSeed);
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
  vec2 c=gi+vec2(float(i),float(j));
  float h1=hash1(c+vec2(k*13.1,2.)),h2=hash1(c*1.3+vec2(7.7,k*5.)),h3=hash1(c*2.1+vec2(3.3,k*9.));
  vec2 cw=(c+0.5)*s;
  float m=mass(cw,mo);
  vec2 uc=vec2(cw.x/asp,cw.y);
  float edge=max(abs(uc.x-0.5),abs(uc.y-0.5))*2.;
  float keep=m-th+(h3-0.5)*0.08-edgeK*(1.-edge*edge);
  if(keep<0.)continue;
  vec2 ctr=(c+0.15+0.7*vec2(h1,h2))*s;
  float ang=-1.25+0.8*sin(cw.x*2.7+cw.y*1.3+k)+(h3-0.5)*0.9;float ca=cos(ang),sa=sin(ang);
  vec2 d=p-ctr;vec2 q=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y);
  float a=s*(0.85+0.4*h1)*(0.75+0.45*smoothstep(0.,0.2,keep));
  float u=clamp(q.x/a,-1.,1.);float b=a*0.5*(1.-u*u);
  float e=min(a-abs(q.x),(b-abs(q.y))*0.8);
  if(e<=0.)continue;
  cov=max(cov,smoothstep(0.,aa,e));
  float z=keep+h2*0.2;
  if(z>bz){bz=z;
   float m2=mass(cw+Ld*0.08,mo);
   lt=clamp((m-m2)*6.+0.4+keep*0.8+(h1-0.5)*0.14+dot(d,Ld)/a*0.16,0.,1.);}
 }}
 return vec3(cov,lt,bz);}
float field(vec2 uv,float asp,float ph,out float sp){
 float Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 Ld=vec2(cos(uP.w),sin(uP.w));
 float g=dot(p-vec2(asp*0.5,0.5),Ld);
 float f=mix(Z,Hh,smoothstep(-0.5,0.6,g));
 vec2 sd=vec2(cos(uP.x),sin(uP.x));
 float ac=dot(p-vec2(asp*uP.y,0.5),vec2(-sd.y,sd.x));
 float shaft=exp(-ac*ac/0.012)*(0.8+0.2*sin(ph))+0.55*exp(-(ac-0.17)*(ac-0.17)/0.0025)*(0.7+0.3*sin(ph+2.));
 float aa=1.5/uRes.y;
 sp=0.45*smoothstep(-0.4,0.6,g)+0.6*shaft;
 f=mix(f,Hh,shaft*0.35);
 for(int k=0;k<3;k++){float fk=float(k);
  float s=uP.z*0.026*pow(1.9,fk);
  vec2 sw=vec2(sin(ph+p.y*3.+fk),cos(ph+p.x*2.+fk))*uAmp*vec2(0.005,0.0025)*(fk+1.);
  float th=uQ.z+(k==0?-0.06:k==2?0.04:0.);
  vec3 d=dabs(p+sw,s,fk+uSeed*2.,Ld,th,k==2?0.75:0.,asp,k==2?aa*16.:aa);
  float t=poster(d.y,N,0.06);
  float lo=k==0?mix(0.4,Z,0.55):k==1?0.13:0.03;
  float hi=k==0?mix(Z,Hh,0.65):k==1?0.82:0.2;
  float fc=mix(lo,hi,t);
  if(k==1)fc=mix(fc,litF,shaft*t*0.7);
  f=mix(f,fc,d.x);
  sp*=1.-d.x*(k==0?0.45:k==1?0.8:1.);
 }
 vec2 gq=p*12.;vec2 gid=floor(gq);float gh=hash1(gid+vec2(uSeed*7.,4.));
 float gl=0.;
 if(gh<0.07){vec2 gc=gid+0.5+0.3*vec2(sin(ph+gh*90.),cos(ph+gh*70.));gl=(1.-smoothstep(0.02,0.1,length(gq-gc)))*(0.5+0.5*sin(ph*2.+gh*200.))*(0.35+shaft);}
 f=mix(f,1.,clamp(gl,0.,1.));
 return f;}`
};
const MAIN_LEGACY = `void main(){
 vec2 uv=vUv;float asp=uRes.x/uRes.y;float ph=TAU*uTime/uPeriod;float sp=0.;
 float f=field(uv,asp,ph,sp);
 float lm=labelMask(uv);
 f*=mix(1.,uCap,lm);
 vec3 lab=ramp(f);
 lab=mix(lab,uSpark,clamp(sp*uSparkAmt,0.,1.)*(1.-lm));
 gl_FragColor=vec4(finishRgb(lab,1.),1.);}`;

function Renderer() {
  this.canvas=surface; this.gl=gl; this.progs={};
  if(!gl)return;
  this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  const buf=this.buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
}
Renderer.prototype.prog = function (form) {
  if (this.progs[form]) return this.progs[form];
  const gl = this.gl;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(form + ': ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  const frag = SHADERS[form] ? (COMMON + SHADERS[form] + MAIN_SHADE) : (COMMON + LEGACY_FIELDS[form] + MAIN_LEGACY);
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  ['uRes', 'uTime', 'uPeriod', 'uAmp', 'uGrain', 'uCap', 'uSafeL', 'uSparkAmt', 'uSeed', 'uLabelOn', 'uLabelTop', 'uN', 'uInvert', 'uStops[0]', 'uPos[0]', 'uSpark', 'uDrift', 'uRim', 'uP', 'uQ', 'uR'].forEach(n => u[n] = gl.getUniformLocation(p, n));
  return (this.progs[form] = { p, u });
};
Renderer.prototype.ensure = function (w, h) {
  if (this.canvas.width < w || this.canvas.height < h) {
    this.canvas.width = Math.max(this.canvas.width, w); this.canvas.height = Math.max(this.canvas.height, h);
  }
};
Renderer.prototype.draw = function (rec, w, h, time, labelOn) {
  const gl = this.gl, P = this.prog(rec.form), u = P.u;
  this.ensure(w, h);gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.disable(gl.BLEND);
  gl.viewport(0, 0, w, h);
  gl.useProgram(P.p);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const st = new Float32Array(15), pos = new Float32Array(5);
  rec.stops.forEach((s, i) => { st.set(s.lab, i * 3); pos[i] = rec.pos[i]; });
  for (let i = rec.stops.length; i < 5; i++) pos[i] = 1;
  gl.uniform2f(u.uRes, w, h);
  gl.uniform1f(u.uTime, time);
  gl.uniform1f(u.uPeriod, rec.period);
  gl.uniform1f(u.uAmp, rec.amp);
  gl.uniform1f(u.uGrain, rec.grain);
  gl.uniform1f(u.uCap, rec.cap);
  if (u.uSafeL) gl.uniform1f(u.uSafeL, rec.safeL);
  gl.uniform1f(u.uSeed, rec.seed);
  gl.uniform1f(u.uLabelOn, labelOn === false || FORMS[rec.form].inset ? 0 : 1);
  gl.uniform1f(u.uLabelTop, rec.labelTop);
  gl.uniform1f(u.uN, rec.stops.length);
  gl.uniform1f(u.uInvert, rec.ground === 'light' ? 1 : 0);
  gl.uniform3fv(u['uStops[0]'], st);
  gl.uniform1fv(u['uPos[0]'], pos);
  gl.uniform3fv(u.uSpark, rec.spark ? rec.spark.lab : rec.drift.lab);
  if (u.uDrift) gl.uniform3fv(u.uDrift, rec.drift.lab);
  if (u.uRim) gl.uniform3fv(u.uRim, rec.rim.lab);
  gl.uniform1f(u.uSparkAmt, rec.spark ? rec.spark.amt : 0);
  gl.uniform4fv(u.uP, rec.P);
  gl.uniform4fv(u.uQ, rec.Q);
  gl.uniform4fv(u.uR, rec.Rr || [0, 0, 0, 0]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

/* 2D canvas still, used when WebGL is missing */
function drawFallback(ctx, rec, w, h) {
  const g = t => rampHex(rec, t);
  const lin = ctx.createLinearGradient(0, h, w, 0);
  lin.addColorStop(0, g(0)); lin.addColorStop(0.55, g(0.35)); lin.addColorStop(1, g(0.6));
  ctx.fillStyle = lin; ctx.fillRect(0, 0, w, h);
  const cx = rec.labelTop ? w * 0.68 : w * 0.74, cy = rec.labelTop ? h * 0.85 : h * 0.3;
  const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
  rad.addColorStop(0, g(1)); rad.addColorStop(0.5, g(0.6) + '88'); rad.addColorStop(1, g(0.3) + '00');
  ctx.fillStyle = rad; ctx.fillRect(0, 0, w, h);
}

 let engine;surface.addEventListener('webglcontextrestored',()=>engine=null);
 return {gradient,linToLab,labToLch,lchToLab,gamutMap,labToHex,hexLin,rampLab,labelCap,
 draw(c,recipe,phase){
  const {width:w,height:h}=c,ctx=c.getContext('2d');
  if(!gl||gl.isContextLost())return drawFallback(ctx,recipe,w,h);
  engine??=new Renderer();engine.draw(recipe,w,h,recipe.offset+recipe.period*phase,false);
  ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h);
 }};
})();
const fable=(()=>{
const TAU = Math.PI * 2;

/* ---------------- seeded randomness ---------------- */
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rng(str) {
  const f = mulberry32(hashStr(str));
  return {
    f, range: (a, b) => a + (b - a) * f(), int: (a, b) => Math.floor(a + (b - a + 1) * f()),
    pick: arr => arr[Math.floor(f() * arr.length)], chance: p => f() < p,
    weighted(obj) { const ks = Object.keys(obj); let tot = 0; ks.forEach(k => tot += obj[k]); let x = f() * tot; for (const k of ks) { x -= obj[k]; if (x <= 0) return k; } return ks[ks.length - 1]; }
  };
}
const randSeed = () => Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');

/* ---------------- colour science: OKLab / OKLCH ---------------- */
const s2l = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const l2s = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
function labToLin(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
function linToLab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
const lchToLab = (L, C, h) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
function labToLch(L, a, b) { let h = Math.atan2(b, a) * 180 / Math.PI; if (h < 0) h += 360; return [L, Math.hypot(a, b), h]; }
const inGamut = v => v[0] >= -1e-4 && v[0] <= 1.0001 && v[1] >= -1e-4 && v[1] <= 1.0001 && v[2] >= -1e-4 && v[2] <= 1.0001;
const wrapH = h => ((h % 360) + 360) % 360;
const hueDist = (a, b) => { const d = Math.abs(wrapH(a) - wrapH(b)); return Math.min(d, 360 - d); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function gamutMap(L, C, h) {
  L = clamp(L, 0, 1); h = wrapH(h);
  if (inGamut(labToLin(...lchToLab(L, C, h)))) return [L, C, h];
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(labToLin(...lchToLab(L, mid, h)))) lo = mid; else hi = mid; }
  return [L, lo, h];
}
function labToHex(lab) {
  return '#' + labToLin(...lab).map(v => Math.round(clamp(l2s(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('');
}
const lumLin = v => 0.2126 * clamp(v[0], 0, 1) + 0.7152 * clamp(v[1], 0, 1) + 0.0722 * clamp(v[2], 0, 1);
const contrast = (y1, y2) => (Math.max(y1, y2) + 0.05) / (Math.min(y1, y2) + 0.05);
const INK = '#121317';
const Y_INK = lumLin([s2l(0x12 / 255), s2l(0x13 / 255), s2l(0x17 / 255)]);
const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// shared with the shader: piecewise OKLab blend, softened at the joints
function rampLab(labs, pos, t) {
  t = clamp(t, 0, 1);
  let c = labs[0].slice();
  for (let i = 1; i < labs.length; i++) {
    let k = clamp((t - pos[i - 1]) / Math.max(pos[i] - pos[i - 1], 1e-4), 0, 1);
    k = k + (k * k * (3 - 2 * k) - k) * 0.5;
    c = [c[0] + (labs[i][0] - c[0]) * k, c[1] + (labs[i][1] - c[1]) * k, c[2] + (labs[i][2] - c[2]) * k];
  }
  return c;
}

/* ---------------- palette families ---------------- */
// hue: hue of the deep end; shift: hue drift from deep to bright (degrees); chroma: peak chroma range
const FAMILIES = {
  ember: { label: 'Ember', hue: [24, 34], shift: [30, 46], chroma: [0.14, 0.19], grounds: ['dark', 'light'], nouns: ['Oxblood', 'Amber', 'Kiln', 'Cinder', 'Hearth', 'Embers', 'Saffron'] },
  dawn: { label: 'Dawn', hue: [6, 20], shift: [42, 66], chroma: [0.08, 0.13], grounds: ['light'], nouns: ['Peach', 'Rose', 'Apricot', 'Blush', 'Daybreak', 'Honey', 'Petal'] },
  indigo: { label: 'Indigo night', hue: [280, 292], shift: [-26, -42], chroma: [0.12, 0.18], grounds: ['dark'], nouns: ['Indigo', 'Nightfall', 'Iris', 'Velvet', 'Orbit', 'Lapis'] },
  cobalt: { label: 'Cobalt', hue: [262, 270], shift: [-12, -24], chroma: [0.13, 0.19], grounds: ['dark', 'light'], nouns: ['Cobalt', 'Signal', 'Sky', 'Neon blue', 'Current', 'Glacier'] },
  seaglass: { label: 'Sea glass', hue: [208, 224], shift: [-34, -56], chroma: [0.06, 0.11], grounds: ['light', 'dark'], nouns: ['Sea glass', 'Lagoon', 'Spray', 'Tidepool', 'Aqua', 'Shallows'] },
  moss: { label: 'Moss and stone', hue: [52, 72], shift: [-6, 8], chroma: [0.022, 0.036], grounds: ['light', 'dark'], spark: 'whisper', whisper: [142, 150, 78], nouns: ['Stone', 'Moss', 'Flint', 'Lichen', 'Slate', 'Clay'] },
  ink: { label: 'Ink and paper', hue: [60, 80], shift: [-4, 4], chroma: [0.004, 0.012], grounds: ['light', 'dark'], spark: 'accent', accents: [30, 40, 255, 150, 330, 85], nouns: ['Ink', 'Paper', 'Graphite', 'Newsprint', 'Vellum', 'Pencil'] },
  spectrum: { label: 'Spectrum whisper', hue: [252, 296], shift: [100, 140], chroma: [0.045, 0.08], grounds: ['dark', 'light'], multi: true, nouns: ['Prism', 'Opal', 'Pearl', 'Halo', 'Mirage', 'Glass'] },
  aurora: { label: 'Aurora', hue: [292, 306], shift: [-100, -124], chroma: [0.11, 0.16], grounds: ['dark'], multi: true, nouns: ['Aurora', 'Borealis', 'Veil', 'Lumen', 'Flare', 'Drift'] },
  storm: { label: 'Storm light', hue: [178, 192], shift: [-55, -75], chroma: [0.08, 0.13], grounds: ['dark'], nouns: ['Squall', 'Thunderhead', 'Gale', 'Monsoon', 'Downpour', 'Weather'] },
  plum: { label: 'Plum', hue: [316, 330], shift: [24, 44], chroma: [0.11, 0.17], grounds: ['dark', 'light'], nouns: ['Plum', 'Mulberry', 'Fig', 'Orchid', 'Berry', 'Damson'] }
};

/* ---------------- vibes: parameter ranges ---------------- */
const VIBES = {
  cosy: { fam: { ember: 3, dawn: 2, moss: 1, plum: 1 }, dark: 0.55, L0: [0.17, 0.25], span: [0.4, 0.52], spanL: [0.24, 0.36], chroma: 0.85, shift: 0.8, stops: [3, 4], spark: 0.15, sparkOff: [45, 80], period: [28, 38], amp: 0.55, grain: 0.024, warp: 1.1, drift: 17, adj: ['Hearth', 'Mellow', 'Slow', 'Tender', 'Low', 'Warm'] },
  exact: { fam: { indigo: 2, cobalt: 3, seaglass: 2, ink: 2, spectrum: 1 }, dark: 0.6, L0: [0.14, 0.21], span: [0.52, 0.68], spanL: [0.34, 0.46], chroma: 0.9, shift: 0.7, stops: [3, 4], spark: 0.12, sparkOff: [40, 70], period: [20, 30], amp: 0.32, grain: 0.017, warp: 0.6, drift: 10, adj: ['Plumb', 'Fine', 'Clear', 'True', 'Level', 'Exact'] },
  bold: { fam: { ember: 3, cobalt: 2, plum: 2, aurora: 2, indigo: 1, storm: 1 }, dark: 1, L0: [0.12, 0.17], span: [0.66, 0.8], spanL: [0.4, 0.5], chroma: 1.15, shift: 1, stops: [4, 5], spark: 0.35, sparkOff: [50, 90], period: [14, 22], amp: 0.85, grain: 0.03, warp: 1, drift: 20, adj: ['Loud', 'Deep', 'Full', 'Big', 'Hot', 'Brave'] },
  calm: { fam: { dawn: 2, seaglass: 3, spectrum: 2, moss: 2, ink: 1, cobalt: 1 }, dark: 0.2, L0: [0.2, 0.27], span: [0.32, 0.42], spanL: [0.21, 0.3], chroma: 0.66, shift: 0.9, stops: [3, 4], spark: 0.08, sparkOff: [40, 70], period: [32, 40], amp: 0.45, grain: 0.015, warp: 0.8, drift: 15, adj: ['Still', 'Quiet', 'Pale', 'Airy', 'Hushed', 'Soft'] },
  playful: { fam: { dawn: 2, spectrum: 2, aurora: 2, plum: 2, seaglass: 1, ember: 1, storm: 1 }, dark: 0.5, L0: [0.16, 0.23], span: [0.46, 0.6], spanL: [0.28, 0.4], chroma: 1.05, shift: 1.35, stops: [4, 5], spark: 0.85, sparkOff: [90, 150], period: [12, 18], amp: 1, grain: 0.021, warp: 1.3, drift: 28, adj: ['Sunny', 'Fizzy', 'Jolly', 'Bouncy', 'Merry', 'Zippy'] },
  night: { fam: { indigo: 3, aurora: 2, cobalt: 2, ember: 1, spectrum: 1, plum: 1 }, dark: 1, L0: [0.1, 0.145], span: [0.62, 0.8], spanL: [0.4, 0.5], chroma: 1, shift: 1, stops: [4, 5], spark: 0.3, sparkOff: [50, 100], period: [22, 34], amp: 0.65, grain: 0.03, warp: 1, drift: 20, adj: ['Midnight', 'Late', 'Lunar', 'Starlit', 'Dim', 'Owl'] }
};
const VIBE_KEYS = Object.keys(VIBES);
function vibeDef(key) {
  const parts = String(key).split('+').filter(k => VIBES[k]);
  if (!parts.length) parts.push('calm');
  if (parts.length === 1) return Object.assign({ key: parts[0] }, VIBES[parts[0]]);
  const A = VIBES[parts[0]], B = VIBES[parts[1]], out = { key: parts.join('+') };
  for (const k of Object.keys(A)) {
    const a = A[k], b = B[k];
    if (k === 'fam') { out.fam = Object.assign({}, a); for (const f in b) out.fam[f] = (out.fam[f] || 0) + b[f]; }
    else if (k === 'adj') out.adj = a.concat(b);
    else if (b === undefined) out[k] = a;
    else if (Array.isArray(a)) out[k] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    else out[k] = (a + b) / 2;
  }
  out.stops = [Math.round(out.stops[0]), Math.round(out.stops[1])];
  return out;
}

/* ---------------- forms ---------------- */
// dark: form needs a dark ground. top: label corner is top left instead of bottom left.
const FORMS = {
  soft: { label: 'Soft field', dark: false, top: false },
  studio: { label: 'Studio backdrop', dark: false, top: true },
  edge: { label: 'Edge glow', dark: true, top: true },
  fluted: { label: 'Fluted glass', dark: false, top: true },
  dots: { label: 'Dot screen', dark: true, top: false },
  arc: { label: 'Arc', dark: true, top: true },
  contour: { label: 'Contour bands', dark: false, top: false },
  halo: { label: 'Halo border', dark: false, top: false, inset: true },
  glass: { label: 'Glass pane', dark: false, top: false, inset: true },
  sky: { label: 'Painted sky', dark: true, top: true, painted: true },
  water: { label: 'Painted water', dark: true, top: true, painted: true },
  canopy: { label: 'Painted canopy', dark: true, top: true, painted: true }
};
const FORM_KEYS = Object.keys(FORMS);
const MAIN_FORMS = FORM_KEYS.filter(k => !FORMS[k].painted), LAB_FORMS = FORM_KEYS.filter(k => FORMS[k].painted);
const AFFINITY = {
  cosy: { studio: 3, soft: 3, halo: 3, glass: 2, fluted: 2, contour: 1, edge: 1 },
  exact: { dots: 3, contour: 2, fluted: 2, edge: 2, glass: 2, arc: 1, soft: 1, halo: 1 },
  bold: { fluted: 3, arc: 2, studio: 2, edge: 2, glass: 1, dots: 1, soft: 1 },
  calm: { soft: 3, halo: 3, glass: 3, studio: 2, contour: 2, fluted: 1 },
  playful: { dots: 2, soft: 3, edge: 2, contour: 2, glass: 1, fluted: 1, halo: 1 },
  night: { arc: 3, edge: 3, glass: 2, dots: 2, soft: 2, fluted: 1, halo: 1 }
};

/* ---------------- palette builder with checks and repairs ---------------- */
function isMud(L, C, h) { return h >= 78 && h <= 130 && L >= 0.3 && L <= 0.7 && C >= 0.035 && C <= 0.15; }
// warm low chroma mid darks read as brown sludge
function isBrown(L, C, h) { return h >= 35 && h <= 85 && L >= 0.27 && L <= 0.56 && C >= 0.028 && C < 0.085; }

// the blend from a spark into any stop must not pass through olive or brown, and sparks never sit in yellow green
function sparkPathClean(stops, sl, sc, hh) {
  if (hh >= 84 && hh <= 136) return false;
  const sp = lchToLab(...gamutMap(sl, sc, hh));
  for (const q of stops) {
    const b = lchToLab(...q);
    for (const k of [0.25, 0.5, 0.75]) { const c = labToLch(...b.map((v, j) => v + (sp[j] - v) * k)); if (isMud(c[0], c[1], c[2]) || isBrown(c[0], c[1], c[2])) return false; }
  }
  return true;
}
function genStops(p) {
  const out = [];
  for (let i = 0; i < p.n; i++) {
    const t = i / (p.n - 1);
    const L = p.L0 + (p.L1 - p.L0) * Math.pow(t, p.gamma);
    let h = wrapH(p.hueA + p.shift * t);
    if (p.mudFix && h >= 76 && h <= 132) h = h < 104 ? 72 : 138;
    const bell = 0.38 + 0.62 * Math.sin(Math.PI * (0.08 + 0.86 * t));
    const C = p.cPeak * bell * (p.cScale[i] || 1);
    out.push(gamutMap(L, C, h));
  }
  return out;
}

function buildPalette(pseed, vibeKey, form, hue) {
  const V = vibeDef(vibeKey);
  const r = rng('p|' + pseed + '|' + V.key + '|' + (hue == null ? '' : hue));
  let fam = Object.assign({}, V.fam);
  if (hue != null) {
    const near = {};
    for (const k in fam) {
      const F = FAMILIES[k];
      const mids = [F.hue[0] + F.shift[0] / 2, F.hue[1] + F.shift[1] / 2, (F.hue[0] + F.hue[1]) / 2 + (F.shift[0] + F.shift[1]) / 4];
      if (mids.some(m => hueDist(m, hue) <= 32)) near[k] = fam[k];
    }
    if (Object.keys(near).length) fam = near;
  }
  const famKey = r.weighted(fam);
  const F = FAMILIES[famKey];
  let ground = r.chance(V.dark) ? 'dark' : 'light';
  if (!F.grounds.includes(ground)) ground = F.grounds[0];
  if (FORMS[form] && FORMS[form].dark) ground = 'dark';

  const p = { n: r.int(V.stops[0], V.stops[1]), gamma: r.range(0.85, 1.3), cScale: [] };
  p.shift = r.range(F.shift[0], F.shift[1]) * (F.multi ? Math.min(V.shift, 1.15) : V.shift);
  if (famKey === 'spectrum' && r.chance(0.5)) p.shift = -p.shift * 0.95;   // cool way round toward mint, or warm way toward peach
  if (!F.multi) p.shift = clamp(p.shift, -70, 70);
  if (!F.multi && F.chroma[1] >= 0.05 && Math.abs(p.shift) < 24) p.shift = (p.shift < 0 ? -1 : 1) * r.range(24, 32);
  p.hueA = r.range(F.hue[0], F.hue[1]);
  if (hue != null) p.hueA = hue - p.shift / 2 + r.range(-6, 6);
  if (F.multi) p.n = Math.max(p.n, Math.min(5, Math.ceil(Math.abs(p.shift) / 50) + 1));
  p.cPeak = Math.max(r.range(F.chroma[0], F.chroma[1]) * V.chroma, F.chroma[0] * (F.multi ? 0.95 : 0.8));
  if (famKey === 'spectrum' && ground === 'dark') p.cPeak = Math.max(p.cPeak * 1.45, 0.075);   // low chroma on black reads murky
  const painted = !!(FORMS[form] && FORMS[form].painted), nightV = V.key.indexOf('night') >= 0;
  const lightLed = FORMS[form] && FORMS[form].dark && !painted;   // edge, arc, dots: light is the subject
  if (painted) {
    p.cPeak = Math.max(p.cPeak, 0.075);
    // warm families paint a dusk sky: violet rose overhead warming to peach and gold
    if (form !== 'canopy' && hue == null && (famKey === 'ember' || famKey === 'dawn')) { p.hueA = r.range(318, 340); p.shift = r.range(55, 72); }
  }
  if (ground === 'dark') {
    p.L0 = r.range(V.L0[0], V.L0[1]);
    if (lightLed) p.L0 = Math.min(p.L0, r.range(0.1, 0.16));
    p.L1 = Math.min(0.955, p.L0 + r.range(V.span[0], V.span[1]));
    if (lightLed || F.chroma[1] < 0.05) p.L1 = Math.max(p.L1, r.range(0.8, 0.9));
    if (painted) { p.L0 = nightV ? r.range(0.12, 0.17) : r.range(0.2, 0.28); p.L1 = Math.max(p.L1, r.range(0.93, 0.965)); }
  }
  else { p.L1 = r.range(0.935, 0.972); p.L0 = Math.max(0.5, p.L1 - r.range(V.spanL[0], V.spanL[1])); }

  // spark: a small area of a further hue
  let spark = null, sparkAmt = 0;
  if (F.spark || r.chance(V.spark)) {
    let sl, sc, sh;
    if (F.spark === 'accent') { sh = r.pick(F.accents); sc = r.range(0.11, 0.15); sl = r.range(0.6, 0.72); }
    else if (F.spark === 'whisper') { sh = r.pick(F.whisper) + r.range(-4, 4); sc = r.range(0.045, 0.07); sl = ground === 'dark' ? r.range(0.55, 0.68) : r.range(0.62, 0.72); }
    else {
      const off = r.range(V.sparkOff[0], V.sparkOff[1]), sign = r.chance(0.5) ? 1 : -1;
      sc = Math.min(p.cPeak * r.range(0.75, 1.0), 0.15);
      sl = ground === 'dark' ? r.range(0.64, 0.8) : r.range(0.64, 0.76);
      sh = null;
      for (const sg of [sign, -sign]) { const hh = wrapH(p.hueA + p.shift / 2 + off * sg); if (sparkPathClean(genStops(p), sl, sc, hh)) { sh = hh; break; } }
    }
    if (sh != null && F.spark === 'accent' && !sparkPathClean(genStops(p), sl, sc, sh)) sh = 30;
    if (sh != null) {
      spark = gamutMap(sl, sc, sh);
      sparkAmt = F.spark === 'whisper' ? r.range(0.3, 0.5) : r.range(0.5, 0.85);
    }
  }

  if (painted) {
    // one warm accent light, complementary to the sky: lemon or peach on cool skies, gold on rose and violet, rose on warm ones
    const body = wrapH(p.hueA + p.shift / 2), night = V.key.indexOf('night') >= 0;
    const ah = body >= 160 && body <= 300 ? r.pick([102, 96, 62]) : (body > 300 || body < 25) ? r.pick([78, 58]) : body < 75 ? r.pick([350, 338]) : r.pick([352, 320, 12]);
    spark = gamutMap(night ? 0.86 : 0.91, night ? 0.07 : 0.15, ah); sparkAmt = r.range(0.55, 0.8);
  }
  const label = ground === 'dark' ? 'light' : 'dark';
  const checks = [];
  let stops, labs, pos, cap = 1;
  for (let iter = 0; iter < 14; iter++) {
    stops = genStops(p);
    labs = stops.map(s => lchToLab(...s));
    let issue = null;
    // 1 neighbouring stops must be distinct
    for (let i = 1; i < labs.length && !issue; i++) if (dE(labs[i - 1], labs[i]) < 0.045) issue = 'close';
    if (issue) { checks.push(issue); if (ground === 'dark') p.L1 = Math.min(0.96, p.L1 + 0.04); else p.L0 = Math.max(0.45, p.L0 - 0.04); if (p.n > 3 && iter > 3) p.n--; continue; }
    // 2 olive mud anywhere along the blend
    const ord = ground === 'dark' ? labs : labs.slice().reverse();
    pos = ord.map((_, i) => i / (ord.length - 1));
    for (let k = 0; k <= 32 && !issue; k++) { const c = labToLch(...rampLab(ord, pos, k / 32)); if (isMud(c[0], c[1], c[2])) issue = 'mud'; }
    if (issue) { checks.push(issue); if (!p.mudFix) p.mudFix = true; else p.cPeak *= 0.8; continue; }
    // brown: count how much of the blend sits in muddy browns
    let brown = 0;
    for (let k = 0; k <= 32; k++) { const c = labToLch(...rampLab(ord, pos, k / 32)); if (isBrown(c[0], c[1], c[2])) brown++; }
    if (brown > 4 && famKey !== 'moss') { checks.push('brown'); p.browns = (p.browns || 0) + 1; if (p.browns <= 2) p.cPeak = Math.min(0.2, p.cPeak * 1.25); else { p.L0 = Math.max(0.09, p.L0 - 0.04); p.gamma = Math.max(0.6, p.gamma - 0.12); p.L1 = Math.min(0.95, p.L1 + 0.03); } continue; }
    // 3 grey middles between chromatic neighbours
    for (let i = 1; i < labs.length && !issue; i++) {
      const a = stops[i - 1][1], b = stops[i][1];
      if (a > 0.05 && b > 0.05) { const mid = labToLch(...labs[i - 1].map((v, j) => (v + labs[i][j]) / 2)); if (mid[1] < 0.62 * Math.min(a, b)) issue = 'grey'; }
    }
    if (issue) { checks.push(issue); p.shift *= 0.78; continue; }
    // 4 neon clash: two loud colours far apart in hue
    for (let i = 1; i < stops.length && !issue; i++) if (stops[i - 1][1] > 0.16 && stops[i][1] > 0.16 && hueDist(stops[i - 1][2], stops[i][2]) > 45) issue = 'neon';
    if (issue) { checks.push(issue); p.cPeak *= 0.85; continue; }
    const maxC = Math.max(...stops.map(s => s[1]));
    const body = stops[Math.floor(stops.length / 2)];
    if (spark && !painted && spark[1] > 0.115 && maxC > 0.115 && hueDist(spark[2], body[2]) > 95) { checks.push('neon'); spark = gamutMap(Math.min(0.86, spark[0] + 0.05), 0.095, spark[2]); continue; }
    // 5 flat ramp
    const span = dE(labs[0], labs[labs.length - 1]);
    const mono = maxC < 0.05;
    if (span < (ground === 'dark' ? (mono ? 0.46 : 0.3) : (mono ? 0.24 : 0.19))) { checks.push('flat'); if (ground === 'dark') p.L1 = Math.min(0.96, p.L1 + 0.05); else { p.L0 = Math.max(0.45, p.L0 - 0.04); p.cPeak *= 1.1; } continue; }
    // 6 label contrast: find how much light the label corner may hold
    cap = labelCap(ord, pos, label);
    if (cap < 0.34) { checks.push('label'); if (ground === 'dark') { p.L0 = Math.max(0.08, p.L0 - 0.025); p.gamma = Math.min(1.6, p.gamma + 0.08); } else { p.L1 = Math.min(0.98, p.L1 + 0.008); p.gamma = Math.max(0.6, p.gamma - 0.08); } continue; }
    break;
  }
  // ramp order: ground first, subject last
  const ordStops = ground === 'dark' ? stops : stops.slice().reverse();
  const ordLabs = ordStops.map(s => lchToLab(...s));
  pos = ordLabs.map((_, i) => i / (ordLabs.length - 1));
  cap = labelCap(ordLabs, pos, label);
  return {
    family: famKey, familyLabel: F.label, nouns: F.nouns, ground, label, cap,
    stops: ordStops.map((s, i) => ({ l: s[0], c: s[1], h: s[2], lab: ordLabs[i], hex: labToHex(ordLabs[i]) })),
    pos,
    spark: spark ? { l: spark[0], c: spark[1], h: spark[2], lab: lchToLab(...spark), hex: labToHex(lchToLab(...spark)), amt: sparkAmt } : null,
    checks
  };
}
function labelCap(labs, pos, label) {
  const Yt = label === 'light' ? 1 : Y_INK;
  const ok = t => contrast(lumLin(labToLin(...rampLab(labs, pos, t))), Yt) >= 4.85;
  if (!ok(0)) return 0;
  let lo = 0, hi = 1;
  const allOk = t => { for (let k = 0; k <= 10; k++) if (!ok(t * k / 10)) return false; return true; };
  if (allOk(1)) return 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (allOk(m)) lo = m; else hi = m; }
  return lo;
}

/* ---------------- form parameters ---------------- */
// painted sky per vibe: zenith and horizon positions on the ramp, lit top, tonal bands, speck density
const SKY = { cosy: [0.4, 0.74, 0.95, 4, 0], exact: [0.42, 0.72, 0.97, 3, 0], bold: [0.33, 0.7, 1, 4, 0.025], calm: [0.56, 0.83, 0.98, 3, 0], playful: [0.45, 0.78, 0.98, 5, 0.04], night: [0.1, 0.36, 0.74, 4, 0.03] };
function skyVibe(key) { const parts = key.split('+').map(k => SKY[k] || SKY.calm); return parts[0].map((v, i) => parts.reduce((a, q) => a + q[i], 0) / parts.length); }
function buildForm(fseed, vibeKey, form) {
  const V = vibeDef(vibeKey);
  const r = rng('f|' + fseed + '|' + form + '|' + V.key);
  const period = Math.round(r.range(V.period[0], V.period[1]));
  const amp = V.amp * r.range(0.85, 1.1);
  let grain = V.grain * r.range(0.9, 1.15);
  const seed = r.range(0, 60);
  const exact = V.key.indexOf('exact') >= 0, calm = V.key.indexOf('calm') >= 0, playful = V.key.indexOf('playful') >= 0;
  let P = [0, 0, 0, 0], Q = [0, 0, 0, 0], Rr = [0, 0, 0, 0];
  const deg = d => d * Math.PI / 180;
  switch (form) {
    case 'soft':
      P = [r.int(3, playful ? 4 : 3), r.range(0.3, 0.46) * (calm ? 1.2 : 1), r.range(0.14, 0.3), deg(r.range(25, 65))];
      Q = [r.range(0.1, 0.24) * V.warp, r.range(0.5, 0.85), r.range(0.45, 0.8), r.range(0.2, 0.3)];
      break;
    case 'studio':
      P = [r.range(0.22, 0.32), r.range(0.36, 0.64), r.range(0.17, 0.3), r.range(0.75, 1.0)];
      Q = [r.range(0.5, 0.75), r.range(0.56, 0.68), r.range(-0.45, 0.45), 0];
      break;
    case 'edge':
      P = [r.range(0.17, 0.28), r.range(0.36, 0.66), r.range(0.1, 0.24) * (exact ? 0.6 : 1), r.range(0.6, 1)];
      Q = [r.range(0.12, 0.26), (r.chance(0.5) ? 1 : -1) * r.range(0.16, 0.3), r.range(0.05, 0.16) * (exact ? 0.5 : 1), 0];
      break;
    case 'fluted':
      P = [exact ? r.int(18, 26) : r.int(9, 18), r.range(0.35, 0.85), 0, deg(r.range(-65, -15))];
      Q = [r.range(0.1, 0.2), 0, 1, 0];
      break;
    case 'dots':
      P = [exact ? r.int(70, 96) : r.int(46, 76), r.range(1.3, 2.4), playful ? r.range(0.18, 0.32) : r.range(0.06, 0.16), deg(r.range(25, 65))];
      Q = [r.range(0.3, 0.7) * (exact ? 0.5 : 1), playful ? r.range(0.5, 0.8) : r.range(0.25, 0.5), 0, 0];
      grain *= 0.7;
      break;
    case 'arc':
      P = [r.range(1.3, 2.6), r.range(0.3, 0.46), r.range(0.006, 0.013), r.range(4, 9)];
      Q = [r.range(-0.5, 0.5), r.range(-0.12, 0.12), r.range(0.42, 0.8), 0];
      grain = Math.max(grain, 0.02);
      break;
    case 'sky': case 'water': {
      const sv = skyVibe(V.key);
      const mode = form === 'water' ? r.pick(['mid', 'mid', 'low']) : r.pick(['mid', 'mid', 'low', 'none']);
      const yH = mode === 'mid' ? r.range(0.36, 0.55) : mode === 'low' ? r.range(0.16, 0.26) : -0.12;
      P = [yH, mode === 'none' ? r.range(0.6, 0.8) : r.range(0.32, 0.5), r.range(0.85, 1.25), deg(r.range(55, 125))];
      Q = [sv[0] + r.range(-0.03, 0.03), sv[1] + r.range(-0.03, 0.03), 0, Math.round(sv[3])];
      Rr = [0, sv[2], sv[4] > 0 && r.chance(0.7) ? sv[4] : 0, 0];
      break;
    }
    case 'canopy': {
      const sv = skyVibe(V.key);
      P = [deg(r.pick([r.range(55, 75), r.range(105, 125)])), r.range(0.3, 0.7), r.range(0.85, 1.2), deg(r.range(50, 130))];
      Q = [clamp(sv[1] + 0.02, 0.6, 0.85) + r.range(-0.03, 0.03), 0.95, r.range(0.43, 0.5), Math.round(sv[3])];
      Rr = [0, sv[2], 0, 0];
      break;
    }
    case 'halo':
      P = [r.range(0.075, 0.105), r.range(0.05, 0.08), r.range(0, TAU), r.range(0.75, 1)];
      Q = [deg(r.range(112, 150)), r.range(0.75, 1), 0, 0];
      break;
    case 'glass':
      P = [r.range(0.115, 0.15), r.range(0.06, 0.095), r.range(0.74, 0.86), r.range(0.1, 0.26)];
      Q = [deg(r.range(112, 150)), r.range(0.8, 1), r.range(0.34, 0.5) * (calm ? 1.15 : 1), deg(r.range(25, 65))];
      break;
    case 'contour':
      P = [r.int(exact ? 8 : 6, exact ? 12 : 9), r.range(1.0, 1.9), r.range(0.04, 0.1), deg(r.range(25, 65))];
      Q = [r.range(0.08, 0.16), 0, 0, 0];
      break;
  }
  return { period, amp, grain, seed, P, Q, Rr, labelTop: FORMS[form].top ? 1 : 0, offset: r.range(0, period) };
}

/* ---------------- the generator ---------------- */
function gradient(seed, vibe, form, opts) {
  opts = opts || {};
  if (typeof seed === 'string' && seed.indexOf('ma1.') === 0) return fromString(seed);
  vibe = vibe || 'calm';
  if (!FORMS[form]) form = rng('form|' + seed + '|' + vibe).weighted(AFFINITY[vibe.split('+')[0]] || AFFINITY.calm);
  const pseed = clean(opts.paletteSeed != null ? opts.paletteSeed : seed);
  const fseed = clean(opts.formSeed != null ? opts.formSeed : seed);
  const hue = opts.hue == null ? null : Math.round(opts.hue);
  const pal = buildPalette(pseed, vibe, form, hue);
  const fm = buildForm(fseed, vibe, form);
  const nr = rng('n|' + pseed + '|' + fseed + '|' + vibe);
  const V = vibeDef(vibe);
  const name = nr.pick(V.adj) + ' ' + nr.pick(pal.nouns);
  const rec = Object.assign({ v: 1, vibe, form, pseed, fseed, hue, name }, pal, fm);
  rec.drift = hueDrift(pal, V, form);
  const top = pal.stops[pal.ground === 'dark' ? pal.stops.length - 1 : 0].lab;
  rec.hi = pal.ground === 'dark' ? [0.975, top[1] * 0.3, top[2] * 0.3] : [0.995, top[1] * 0.15, top[2] * 0.15];
  rec.str = 'ma1.' + vibe + '.' + form + '.' + pseed + '.' + fseed + (hue == null ? '' : '.h' + hue);
  return rec;
}
// hue drift: how far the colour may turn round the wheel at the same lightness, each way, without going olive or brown
function hueDrift(pal, V, form) {
  if (FORMS[form].painted) return [0, 0];
  const F = FAMILIES[pal.family], A = (V.drift || 16) * (F.multi ? 0.6 : 1);
  if (Math.max(...pal.stops.map(s => s.c)) < 0.03) return [0, 0];
  const labs = pal.stops.map(s => s.lab);
  const pts = []; for (let k = 1; k <= 8; k++) pts.push(labToLch(...rampLab(labs, pal.pos, k / 8)));
  const bad = c => isMud(c[0], c[1], c[2]) || isBrown(c[0], c[1], c[2]);
  const ok = d => [d, d / 2].every(a => pts.every(c => { const t = [c[0], c[1], wrapH(c[2] + a)]; return (!bad(t) || bad(c)) && !(t[2] >= 88 && t[2] <= 128 && c[1] > 0.05 && !(c[2] >= 88 && c[2] <= 128)) && inGamut(labToLin(...lchToLab(t[0], t[1] * 0.8, t[2]))); }));
  const fit = d => { for (let i = 0; i < 4; i++) { if (ok(d)) return d; d *= 0.55; } return 0; };
  return [fit(-A) * Math.PI / 180, fit(A) * Math.PI / 180];
}
function clean(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || '0'; }
function fromString(str) {
  const p = String(str).trim().split('.');
  if (p[0] !== 'ma1' || p.length < 5) throw new Error('Not a gradient recipe: ' + str);
  const hue = p[5] && p[5][0] === 'h' ? +p[5].slice(1) : null;
  return gradient(p[3], p[1], p[2], { formSeed: p[4], hue });
}

/* ---------------- CSS fallback ---------------- */
function rampHex(rec, t) { return labToHex(rampLab(rec.stops.map(s => s.lab), rec.pos, t)); }
function hexLin(h) { const n = parseInt(h.slice(1), 16); return [s2l((n >> 16) / 255), s2l((n >> 8 & 255) / 255), s2l((n & 255) / 255)]; }
const VERT = 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*0.5+0.5;gl_Position=vec4(a,0.,1.);}';
const COMMON = `precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime,uPeriod,uAmp,uGrain,uCap,uSparkAmt,uSeed,uLabelOn,uLabelTop,uN,uInvert;
uniform vec3 uStops[5];
uniform float uPos[5];
uniform vec3 uSpark;
uniform vec4 uP,uQ,uR;
uniform vec2 uDrift;
uniform vec3 uHi;
float gHi;float gSh;float gHue;
#define TAU 6.2831853
float hash1(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float hashF(float n){return fract(sin(n*12.9898+uSeed*7.137)*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*f*(f*(f*6.-15.)+10.);vec2 o=vec2(uSeed,uSeed*1.7);
 float a=hash1(i+o),b=hash1(i+vec2(1.,0.)+o),c=hash1(i+vec2(0.,1.)+o),d=hash1(i+vec2(1.,1.)+o);
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p){float s=0.,a=0.5;for(int i=0;i<3;i++){s+=a*vnoise(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s/0.875;}
vec3 ramp(float t){t=clamp(t,0.,1.);vec3 c=uStops[0];
 for(int i=1;i<5;i++){if(float(i)<uN){float a=uPos[i-1],b=uPos[i];float k=clamp((t-a)/max(b-a,1e-4),0.,1.);k=k+(k*k*(3.-2.*k)-k)*0.5;c=mix(c,uStops[i],k);}}
 return c;}
vec3 lab2rgb(vec3 c){
 float l_=c.x+0.3963377774*c.y+0.2158037573*c.z;float m_=c.x-0.1055613458*c.y-0.0638541728*c.z;float s_=c.x-0.0894841775*c.y-1.2914855480*c.z;
 float l=l_*l_*l_,m=m_*m_*m_,s=s_*s_*s_;
 vec3 lin=vec3(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s);
 lin=clamp(lin,0.,1.);
 return mix(lin*12.92,1.055*pow(lin,vec3(1./2.4))-0.055,step(vec3(0.0031308),lin));}
float sdRR(vec2 p,vec2 hs,float r){vec2 q=abs(p)-hs+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 nRR(vec2 p,vec2 hs,float r){vec2 e=vec2(0.002,0.);return normalize(vec2(sdRR(p+e.xy,hs,r)-sdRR(p-e.xy,hs,r),sdRR(p+e.yx,hs,r)-sdRR(p-e.yx,hs,r))+1e-6);}
float labelMask(vec2 uv){float y=mix(uv.y,1.-uv.y,uLabelTop);
 // a round shoulder, not a box: the held-back corner reads as shade, never as a rectangle
 vec2 q=vec2(uv.x/0.84,y/0.6);float d=pow(pow(q.x,2.5)+pow(q.y,2.5),0.4);
 return (1.-smoothstep(0.7,1.1,d))*uLabelOn;}
`;
const FIELDS = {
soft: `float field(vec2 uv,float asp,float ph,out float sp){
 vec2 p=vec2(uv.x*asp,uv.y);vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.6;
 // warp on a turned grid, so the noise never lines up with the frame
 vec2 pr=mat2(0.8,0.6,-0.6,0.8)*p;
 p+=uQ.x*(vec2(vnoise(pr*1.15+co+3.1),vnoise(pr*1.15-co+7.7))-0.5);
 float s=0.;
 for(int i=0;i<4;i++){float fi=float(i);if(fi<uP.x){
  vec2 c=fi<0.5?vec2(0.6+0.28*hashF(1.),0.56+0.3*hashF(2.)):vec2(0.08+0.84*hashF(fi*3.1+1.),0.08+0.84*hashF(fi*5.7+2.));
  c.x*=asp;
  float r=uP.y*(0.75+0.5*hashF(fi*9.3+3.))*(fi<0.5?1.15:1.);
  float k1=hashF(fi+11.)<0.5?1.:2.;
  vec2 off=uAmp*0.15*vec2(cos(ph*k1+fi*2.1)*asp,sin(ph+fi*1.3));
  vec2 dv=p-c-off;
  // each light is a little oval, with a long weak skirt, so no two fall off the same way
  float an=hashF(fi*2.7+8.)*3.14;float ca=cos(an),sa=sin(an);
  dv=vec2(ca*dv.x+sa*dv.y,-sa*dv.x+ca*dv.y)*vec2(1.,0.72+0.5*hashF(fi*6.1+4.));
  float d2=dot(dv,dv)/(r*r);
  s+=(fi<0.5?1.:0.5+0.45*hashF(fi*4.4+5.))*(0.72*exp(-d2)+0.28/(1.+d2*1.6));}}
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 float base=clamp(dot(uv-0.5,ld)+0.5,0.,1.);
 float f=1.-exp(-1.25*s);
 f=f*f*(3.-2.*f)*0.55+f*0.5;
 f=clamp(mix(f,base,uP.z),0.,1.);
 vec2 c0=vec2((0.6+0.28*hashF(1.))*asp,0.56+0.3*hashF(2.));
 vec2 sc=c0+vec2((uQ.y-0.68)*0.6*asp,(uQ.z-0.62)*0.6)+uAmp*0.1*vec2(sin(ph*2.+1.)*asp,cos(ph+2.));
 float sd=length(p-sc);
 sp=0.75*exp(-sd*sd/(uQ.w*uQ.w))*smoothstep(0.25,0.8,f);
 return f;}`,
studio: `float field(vec2 uv,float asp,float ph,out float sp){
 float hz=uP.x+0.01*uAmp*sin(ph);
 vec2 spot=vec2(uP.y+0.07*uAmp*sin(ph),uQ.y+0.03*uAmp*cos(ph*2.));
 // key light: a tilted oval pool on the wall with a long weak skirt, so it never shows an edge
 vec2 d=(uv-spot)*vec2(asp,1.);float cr=cos(uQ.z),sr=sin(uQ.z);
 d=vec2(cr*d.x+sr*d.y,-sr*d.x+cr*d.y)*vec2(0.6,1.);
 float r2=dot(d,d);
 float pool=0.6*exp(-r2/(uP.z*1.4))+0.4/(1.+r2/(uP.z*0.8));
 // corners fall away unevenly: most at the top and on the side away from the light
 vec2 c=(uv-vec2(spot.x*0.5+0.25,0.4))*vec2(1.2,1.05);
 float vig=1.-uQ.x*smoothstep(0.2,0.95,length(c))-0.2*uQ.x*smoothstep(0.55,1.05,uv.y);
 float f=(0.08+0.8*pool)*max(vig,0.05);
 // the cove: wall rolls into floor with no line, a soft dip where it turns, then the floor lifts toward the camera
 float below=smoothstep(hz+0.14,-0.12,uv.y);
 float fl=uP.w*(0.36+0.3*exp(-pow((uv.x-spot.x)*asp/0.85,2.)))*pow(below,1.25);
 float dip=0.045*exp(-pow((uv.y-hz-0.07)/0.11,2.));
 f=f*(1.-dip)+fl*(1.-0.35*f);
 float side=uSeed>30.?uv.x:1.-uv.x;
 sp=exp(-pow((1.-side)/0.36,2.))*smoothstep(0.12,0.6,uv.y)*smoothstep(0.12,0.5,f)*0.65;
 if(uInvert>0.5)f=0.1+0.82*(1.-f);
 return clamp(f,0.,1.);}`,
edge: `float field(vec2 uv,float asp,float ph,out float sp){
 float x=uv.x,y=uv.y;
 float bx=uP.y+0.06*uAmp*sin(ph);
 float un=vnoise(vec2(x*2.4+uSeed,1.3)+0.4*vec2(cos(ph),sin(ph)));
 // the glow gathers round its source and leaves the corners dark
 float env=exp(-pow((x-bx)/0.5,2.));
 float h=uP.x*(0.5+0.42*env)*(0.7+0.6*un);
 h+=uP.z*0.5*exp(-pow((x-bx)/0.3,2.))*(0.85+0.15*cos(ph*2.));
 float sx=bx+uQ.y+0.05*uAmp*cos(ph);
 h+=uQ.z*0.7*exp(-pow((x-sx)/0.2,2.));
 h=max(h,0.02);
 float g=0.72*exp(-y/h)+0.28*exp(-y*y/(h*h*2.4));
 // the lit line: short, brightest and thickest at its middle, gone before the corners
 float ll=exp(-pow((x-bx)/uQ.x,2.));
 float lw=0.003+0.0045*ll;
 float line=exp(-pow((y-0.03)/lw,2.))*ll*uP.w;
 float f=clamp(g*(0.22+0.78*env)*0.96+line*0.55,0.,1.);
 gHi=line*ll*0.9;
 sp=exp(-pow((x-sx)/0.19,2.))*g*1.1;
 return f;}`,
fluted: `float field(vec2 uv,float asp,float ph,out float sp){
 float N=uP.x;float sx=uv.x*N;float id=floor(sx);float s=fract(sx);
 float rnd=hashF(id*1.7+3.);
 float rx=(id+0.5+(s-0.5)*uP.y)/N;
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 vec2 q=vec2(rx,uv.y+(rnd-0.5)*0.045);
 float dd=dot(q-0.5,ld);
 float base=clamp(dd*1.05+0.42,0.,1.);base=base*base*(3.-2.*base);
 float pos=mix(-0.95,0.95,fract(uTime/uPeriod));
 float band=exp(-pow((dd-pos)/uQ.x,2.))*uAmp;
 float shade=mix(0.5,1.06,smoothstep(0.,1.,s))*(0.86+0.28*rnd);
 float f=(base*0.92+band*0.42)*shade;
 f*=0.72+0.28*smoothstep(0.,0.06,s);
 // a hairline of light on each slat's far edge, only where the slat is lit
 float px=N/uRes.x;
 gHi=exp(-pow((s-(1.-1.6*px))/(1.2*px),2.))*smoothstep(0.3,0.95,f)*(0.35+0.4*band);
 sp=band*smoothstep(0.4,1.,s);
 return clamp(f,0.,1.);}`,
dots: `float field(vec2 uv,float asp,float ph,out float sp){
 float N=uP.x;
 vec2 g=vec2(uv.x*N,uv.y*N/asp);
 float row=floor(g.y);float odd=mod(row,2.);
 g.x+=odd*0.5;
 vec2 id=floor(g);vec2 cu=fract(g)-0.5;
 vec2 c=vec2((id.x+0.5-odd*0.5)/N,(id.y+0.5)*asp/N);
 vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.55;
 vec2 pp=vec2(c.x*asp,c.y)*uP.y;
 float v=fbm(pp+co+1.3*fbm(pp*0.7-co+4.));
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 v=mix(v,dot(c-0.5,ld)+0.5,0.35);
 v=smoothstep(0.28,0.78,v);
 float jit=(hashF(id.x*13.1+id.y*7.3)-0.5)*uP.z;
 // a plane of focus crosses the screen: dots are sharp on it and soften and dim away from it and toward the corners
 vec2 e=(c-0.5)*vec2(1.,0.9);float e2=dot(e,e)*4.;
 float foc=dot(c-0.5,vec2(-ld.y,ld.x))*2.+0.25*sin(ph);
 float blur=clamp(uQ.x*(0.22*e2+0.4*foc*foc),0.,1.);
 float aa=min(1.2*N/uRes.x,0.3)+0.15*blur;
 float r=min(mix(0.1,0.47,v),0.5-0.15*blur);
 float dm=(1.-smoothstep(r-aa,r+aa,length(cu)))*(1.-0.12*blur);
 float vg=1.-0.28*smoothstep(0.5,1.7,e2);
 // each dot takes its own place on the hue drift
 gHue=(hashF(id.x*5.3+id.y*9.1+2.)-0.5)*uQ.y;
 sp=dm*step(0.93,hashF(id.x*3.7+id.y*11.9+5.))*v;
 return dm*clamp(v*0.94+0.07+jit,0.,1.)*vg;}`,
arc: `float field(vec2 uv,float asp,float ph,out float sp){
 float R=uP.x;
 float top=uP.y+0.012*uAmp*sin(ph);
 vec2 c=vec2(0.5+uQ.y,top-R);
 vec2 p=vec2((uv.x-c.x)*asp,uv.y-c.y);
 float d=length(p)-R;
 float along=atan(p.x,p.y)*R;
 float fa=uQ.x+0.22*uAmp*sin(ph);
 float da=along-fa;
 // the limb is lit where the light lands and thins to almost nothing along the sides
 float lit=exp(-pow(da/uQ.z,2.));
 float w=uP.z*(0.5+0.8*lit);
 float core=exp(-pow(d/w,2.));
 float halo=d>0.?exp(-d/(w*uP.w*(0.5+1.3*lit))):exp(d/(w*1.6));
 float air=d>0.?exp(-d/(0.045+0.1*lit))*0.2*lit:0.;
 float body=d<0.?(exp(d/0.03)*0.13+exp(d/0.28)*0.06)*lit:0.;
 float hot=exp(-pow(da/0.075,2.))*exp(-pow(d/(w*1.4),2.));
 float bloom=exp(-(da*da*0.35+d*d)/0.0045)*0.32;
 float f=(core*0.9+halo*0.4)*(0.06+0.94*lit)+air+body+bloom+hot*0.3;
 gHi=hot*0.9+core*lit*lit*0.3;
 sp=bloom*1.1+(halo*0.3+air*1.4)*(0.5+0.5*sin(along*3.+ph));
 return clamp(f,0.,1.);}`,
halo: `float field(vec2 uv,float asp,float ph,out float sp){
 vec2 p=(uv-0.5)*vec2(asp,1.);
 float m=uP.x;vec2 hs=vec2(asp*0.5-m,0.5-m);float rad=uP.y;
 float sd=sdRR(p,hs,rad);vec2 n=nRR(p,hs,rad);
 float la=uQ.x+0.3*uAmp*sin(ph);vec2 L=vec2(cos(la),sin(la));
 float face=dot(n,L);
 float soft=dot(normalize(mix(n,normalize(p/hs+1e-5),0.65)),L);
 float lit=smoothstep(-0.15,1.,soft);
 vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.4;
 float nz=fbm(p*1.4+co+3.);
 float ang=atan(p.y,p.x);
 // colour travels round the frame: fullest on the lit side, with a second quieter swell
 float t=0.46+0.42*lit*lit+0.3*(nz-0.5)+0.14*sin(ang*2.+uP.z+ph);
 float px=1.5/uRes.y;
 float outside=smoothstep(-px,px,sd);
 float band=clamp(t,0.14,1.)*(1.-0.38*smoothstep(0.,m*1.2,sd))*uP.w;
 // the panel: ground, with a little light spilling in from the lit edge
 float lin=smoothstep(-0.3,1.,dot(normalize(p/hs+1e-5),L));
 float inner=min(uCap*0.4,0.5)*exp(sd/0.06)*(0.15+0.85*lin);
 float f=mix(inner,band,outside);
 // rim: bright where the light lands, fading along the sides, a faint return on the far corner
 float rim=exp(-pow(sd/(px*1.25),2.));
 gHi=rim*((0.05+0.95*pow(max(face,0.),1.6))*uQ.y+0.2*pow(max(-face,0.),3.));
 gSh=outside*exp(-sd/0.03)*smoothstep(0.1,-0.9,soft)*0.3;
 sp=outside*smoothstep(0.5,0.9,nz)*0.65*smoothstep(0.4,-0.7,soft);
 return clamp(f,0.,1.);}`,
glass: `float bg(vec2 uv,float asp,float ph){
 vec2 p=vec2(uv.x*asp,uv.y);float s=0.;
 for(int i=0;i<3;i++){float fi=float(i);
  vec2 c=vec2((0.12+0.76*hashF(fi*3.1+1.))*asp,0.12+0.76*hashF(fi*5.7+2.));
  float r=uQ.z*(0.8+0.5*hashF(fi*9.3+3.));
  vec2 off=uAmp*0.16*vec2(cos(ph+fi*2.1)*asp,sin(ph*(fi<0.5?1.:2.)+fi*1.3));
  vec2 d=p-c-off;float d2=dot(d,d)/(r*r);
  s+=(0.6+0.4*hashF(fi*4.4+5.))*(0.75*exp(-d2)+0.25/(1.+d2*1.6));}
 vec2 ld=vec2(cos(uQ.w),sin(uQ.w));
 float base=clamp(dot(uv-0.5,ld)+0.5,0.,1.);
 return clamp(mix(1.-exp(-1.45*s),base,0.22),0.,1.);}
float field(vec2 uv,float asp,float ph,out float sp){
 vec2 p=(uv-0.5)*vec2(asp,1.);
 float m=uP.x;vec2 hs=vec2(asp*0.5-m,0.5-m);float rad=uP.y;
 float sd=sdRR(p,hs,rad);vec2 n=nRR(p,hs,rad);
 float la=uQ.x+0.25*uAmp*sin(ph);vec2 L=vec2(cos(la),sin(la));
 float face=dot(n,L);
 float px=1.5/uRes.y;
 float inside=1.-smoothstep(-px,px,sd);
 float fo=bg(uv,asp,ph);
 // through the pane: the field drawn toward the middle, bent hard at the bevel, then frosted and held back for type
 float bev=exp(sd/0.028);
 vec2 q=p*uP.z-n*bev*0.07;
 float fi=bg(q/vec2(asp,1.)+0.5,asp,ph);
 fi=mix(fi,0.4,uP.w);
 fi=min(0.04+fi*0.74+bev*0.1*max(-face,0.),uCap*0.94);
 float f=mix(fo,fi,inside);
 float rim=exp(-pow(sd/(px*1.25),2.));
 gHi=rim*((0.05+0.95*pow(max(face,0.),1.5))*uQ.y+0.18*pow(max(-face,0.),3.))+inside*bev*0.1*max(face,0.);
 // a faint sheen across the pane, strongest toward the light
 float sh=clamp(dot(p/hs,L)*0.5+0.32,0.,1.);gHi+=inside*sh*sh*mix(0.06,0.11,uInvert);
 float sd2=sdRR(p-vec2(0.014,-0.024),hs,rad);
 gSh=(1.-inside)*(1.-smoothstep(-0.02,0.07,sd2))*0.3;
 sp=(1.-0.65*inside)*smoothstep(0.45,0.9,fo)*0.6*smoothstep(0.2,0.9,vnoise(uv*1.7+vec2(uSeed,2.)+0.3*vec2(cos(ph),sin(ph))));
 return clamp(f,0.,1.);}`,
contour: `float cv(vec2 uv,float asp,vec2 co){
 vec2 p=vec2(uv.x*asp,uv.y)*uP.y;
 float v=fbm(p+co+0.6*fbm(p*0.8-co+2.));
 vec2 ld=vec2(cos(uP.w),sin(uP.w));
 v=clamp(mix(v,dot(uv-0.5,ld)+0.5,0.42),0.,1.);
 return smoothstep(0.12,0.88,v);}
float field(vec2 uv,float asp,float ph,out float sp){
 vec2 co=vec2(cos(ph),sin(ph))*uAmp*0.35;
 float v=cv(uv,asp,co);
 vec2 e1=vec2(0.004,0.);
 vec2 gr=vec2(cv(uv+e1.xy,asp,co)-v,cv(uv+e1.yx,asp,co)-v)/e1.x;
 gr.x/=asp;
 float gl=length(gr)+1e-3;vec2 n=gr/gl;
 vec2 L=normalize(vec2(-0.55,0.83));
 float B=uP.x;float x=v*B;float b=floor(x);float e=fract(x);
 float px=1.5/uRes.y;
 // cut sheets stacked toward the light: a clean edge, a lit lip where it faces the light, a soft shadow where it does not
 float du=e/(B*gl),dl=(1.-e)/(B*gl);
 float step1=smoothstep(-px,px,-dl);
 float f=(b+step1+uQ.x*(e-0.5))/(B-1.);
 float away=dot(n,L);
 gHi=exp(-pow(du/(px*1.3),2.))*pow(max(-away,0.),1.4)*(0.25+0.4*b/B)*step(0.5,b);
 gSh=exp(-dl/0.022)*max(away,0.)*0.34*(1.-step1);
 sp=step(0.78,hashF(b+2.))*0.4;
 return clamp(f,0.,1.);}`
};
// painted light: sky, water and canopy share one technique.
// flat tonal steps with definite edges, smooth gradient across the whole and inside each step; light is the subject.
const PAINT = `float poster(float x,float n,float e){x=clamp(x,0.,1.);float y=x*(n-1.);float b=floor(y);return mix((b+smoothstep(0.5-e,0.5+e,y-b))/(n-1.),x,0.22);}
vec2 wob(vec2 p,float fq,float a){return p+(vec2(vnoise(p*fq),vnoise(p*fq+vec2(5.2,1.3)))-0.5)*a;}
`;
const SKYCORE = `// a cumulus bank: round puffs on a jittered grid under a noise envelope, cut flat at the base. returns cover, light, rim
vec3 bank(vec2 p,float base,float w,float topH,float k,vec3 L,float aa){
 if(p.y<base-0.01)return vec3(0.);
 vec2 g=vec2(p.x/w,(p.y-base)/(w*0.75));vec2 gi=floor(g);
 // soft union of the puffs, so lobes merge into one lit mass instead of separate pebbles
 float ed=-9.,acc=0.,hra=0.;vec2 gr=vec2(0.);float kz=7./w;
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
  vec2 c=gi+vec2(float(i),float(j));
  if(c.y<0.)continue;
  float h1=hash1(c+vec2(k*17.,3.)),h2=hash1(c*1.7+vec2(5.,k*5.)),h3=hash1(c*2.3+vec2(k*9.,7.));
  float env=topH*smoothstep(0.22,0.8,vnoise(vec2(c.x*0.21+k*11.,k*3.)));
  float cy=(c.y+0.25+0.5*h2)*w*0.75;
  if(cy>env)continue;
  vec2 ctr=vec2((c.x+0.2+0.6*h1)*w,base+cy);
  float r=w*(0.62+0.45*h3)*(1.-0.32*cy/max(env,1e-3));
  vec2 d=p-ctr;float dl=length(d);
  ed=max(ed,r-dl);
  float z2=r*r-dl*dl;if(z2<=0.)continue;
  float z=max(sqrt(z2),r*0.12);
  float e=exp(kz*(z-cy*0.1-w));
  acc+=e;gr+=e*(-d/z);hra+=e*clamp((cy+d.y)/max(env,w),0.,1.);
 }}
 if(ed<=0.||acc<=0.)return vec3(0.);
 gr/=acc;float hr=hra/acc;
 vec3 n=normalize(vec3(-gr,1.));
 float cov=smoothstep(0.,aa,ed)*smoothstep(base-aa*0.5,base+aa*0.5,p.y);
 float lt=clamp(dot(n,L)*0.55+hr*0.5+0.1,0.,1.)*mix(0.55,1.,smoothstep(0.,w*0.9,p.y-base));
 float rim=(1.-smoothstep(aa*0.6,aa*4.,ed))*smoothstep(0.05,0.55,dot(normalize(n.xy+1e-5),L.xy));
 return vec3(cov,lt,rim);}
float specks(vec2 uv,float asp,float ph){
 if(uR.z<=0.)return 0.;
 vec2 gp=vec2(uv.x*asp,uv.y)*230.;vec2 id=floor(gp);vec2 cu=fract(gp)-0.5;
 float tr=9.;
 for(int k=0;k<2;k++){float fk=float(k);float yc=0.58+0.22*fk+0.07*sin(uv.x*asp*(2.2+fk)+hashF(fk+20.)*6.28+ph);tr=min(tr,abs(uv.y-yc));}
 float band=1.-smoothstep(0.,0.045*(0.55+0.45*sin(uv.x*asp*3.1+hashF(31.)*6.28)),tr);
 float on=step(1.-band*uR.z*10.,hash1(id+vec2(uSeed*13.,1.)));
 return on*(1.-smoothstep(0.16,0.32,length(cu)));}
float upperSky(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec3 L=normalize(vec3(cos(uP.w),sin(uP.w),0.75));
 float y0=max(yH,0.);
 float ys=clamp((uv.y-y0)/max(1.-y0,0.15),0.,1.);
 float f=mix(Hh,Z,pow(ys,0.8));
 float shF=mix(Z,Hh,0.42);
 sp=0.;
 vec2 p=vec2(uv.x*asp,uv.y);float aa=1.6/uRes.y;
 for(int k=0;k<3;k++){float fk=float(k);
  float w=uP.z*(0.022+0.022*fk);
  vec2 q=p+vec2(sin(ph)*uAmp*0.022*(fk+1.)+fk*3.7,0.);
  q=wob(q,5./w,w*0.08);
  vec3 b=bank(q,yH+0.004*(2.-fk),w,uP.y*(0.36+0.22*fk),fk+1.+uSeed*3.1,L,aa);
  float t=poster(b.y,N,0.05);
  float fade=(2.-fk)*0.2;
  float fc=mix(mix(shF,litF,t),Hh,fade);
  fc=mix(fc,min(1.,litF+0.05),b.z*0.9);
  f=mix(f,fc,b.x);
  float pool=smoothstep(0.5,0.74,vnoise(q*1.4+vec2(fk*5.,0.)+0.4*vec2(cos(ph),sin(ph))));
  sp=mix(sp,pool*smoothstep(0.55,0.9,t)*(1.-fade),b.x);
 }
 float sk=specks(uv,asp,ph);
 f=mix(f,Z*0.75,sk);
 return f;}
float seaRows(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec3 L=normalize(vec3(cos(uP.w),sin(uP.w),0.75));
 float dy=yH-uv.y;
 float shF=mix(Z,Hh,0.42);
 float f=mix(mix(Z,Hh,0.6),mix(Z,shF,0.4),smoothstep(0.,0.5,dy));
 sp=0.;
 vec2 p=vec2(uv.x*asp,uv.y);float aa=1.6/uRes.y;
 for(int r=0;r<6;r++){float fr=float(r);
  float dist=0.016*pow(1.75,fr);
  float w=uP.z*0.011*pow(1.75,fr);
  vec2 q=p+vec2(sin(ph)*uAmp*0.016*(fr+1.)+fr*2.3,0.);
  q=wob(q,5./w,w*0.08);
  vec3 b=bank(q,yH-dist-w*0.9,w,w*1.8,fr+7.+uSeed*3.1,L,aa*(1.+fr*0.25));
  float t=poster(b.y,N,0.05);
  float fade=max(0.,3.-fr)*0.16;
  float fc=mix(mix(shF,litF,t),Hh,fade);
  fc=mix(fc,min(1.,litF+0.05),b.z*0.9);
  f=mix(f,fc,b.x);
  float pool=smoothstep(0.5,0.72,vnoise(q*vec2(1.,2.6)/(0.3+fr*0.2)+vec2(fr*3.,0.)+0.4*vec2(cos(ph),sin(ph))));
  sp=mix(sp,pool*smoothstep(0.5,0.9,t)*(1.-fade),b.x);
 }
 return f;}
float water(vec2 uv,float asp,float ph,out float sp){
 float yH=uP.x,Z=uQ.x,Hh=uQ.y;
 float dy=yH-uv.y;
 float zd=0.1/(dy+0.012);
 vec2 P=vec2((uv.x-0.5)*asp*zd,zd);
 float rl=0.;
 for(int i=0;i<3;i++){float fi=float(i);
  vec2 c=vec2((hashF(fi+3.)-0.5)*1.4,0.35+hashF(fi+9.)*1.6);
  float R=fract(uTime/uPeriod+hashF(fi+5.))*0.9;
  float dd=length(P-c);float wl=0.012*zd;
  for(int j=0;j<3;j++){float rr=R-float(j)*0.09;if(rr>0.)rl+=(1.-smoothstep(0.,wl,abs(dd-rr)))*(1.-R/0.9);}
 }
 vec2 m=vec2(uv.x+rl*0.003,yH+dy*0.9);
 float spr;float fr=upperSky(m,asp,ph,spr);
 float f=mix(fr,Z,0.16+0.3*smoothstep(0.,0.5,dy));
 float st=vnoise(vec2(P.x*1.2,P.y*9.)+vec2(sin(ph)*0.3,0.));
 f=mix(f,min(1.,f+0.07),smoothstep(0.62,0.66,st)*0.55*(1.-smoothstep(0.,0.4,dy)));
 f=mix(f,min(1.,Hh+0.06),clamp(rl,0.,1.)*0.75);
 sp=spr*0.55;
 return f;}
`;
FIELDS.sky = PAINT + SKYCORE + `float field(vec2 uv,float asp,float ph,out float sp){if(uv.y>=uP.x)return upperSky(uv,asp,ph,sp);return seaRows(uv,asp,ph,sp);}`;
FIELDS.water = PAINT + SKYCORE + `float field(vec2 uv,float asp,float ph,out float sp){if(uv.y>=uP.x)return upperSky(uv,asp,ph,sp);return water(uv,asp,ph,sp);}`;
FIELDS.canopy = PAINT + `// leaf dabs on a jittered grid, kept where a mass noise is high, so they cluster into boughs
float mass(vec2 c,vec2 mo){return vnoise(c*1.5+mo)*0.6+vnoise(c*3.4+mo.yx)*0.4;}
vec3 dabs(vec2 p,float s,float k,vec2 Ld,float th,float edgeK,float asp,float aa){
 vec2 gi=floor(p/s);
 float bz=-9.,cov=0.,lt=0.5;vec2 mo=vec2(k*4.,uSeed);
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
  vec2 c=gi+vec2(float(i),float(j));
  float h1=hash1(c+vec2(k*13.1,2.)),h2=hash1(c*1.3+vec2(7.7,k*5.)),h3=hash1(c*2.1+vec2(3.3,k*9.));
  vec2 cw=(c+0.5)*s;
  float m=mass(cw,mo);
  vec2 uc=vec2(cw.x/asp,cw.y);
  float edge=max(abs(uc.x-0.5),abs(uc.y-0.5))*2.;
  float keep=m-th+(h3-0.5)*0.08-edgeK*(1.-edge*edge);
  if(keep<0.)continue;
  vec2 ctr=(c+0.15+0.7*vec2(h1,h2))*s;
  float ang=-1.25+0.8*sin(cw.x*2.7+cw.y*1.3+k)+(h3-0.5)*0.9;float ca=cos(ang),sa=sin(ang);
  vec2 d=p-ctr;vec2 q=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y);
  float a=s*(0.85+0.4*h1)*(0.75+0.45*smoothstep(0.,0.2,keep));
  float u=clamp(q.x/a,-1.,1.);float b=a*0.5*(1.-u*u);
  float e=min(a-abs(q.x),(b-abs(q.y))*0.8);
  if(e<=0.)continue;
  cov=max(cov,smoothstep(0.,aa,e));
  float z=keep+h2*0.2;
  if(z>bz){bz=z;
   float m2=mass(cw+Ld*0.08,mo);
   lt=clamp((m-m2)*6.+0.4+keep*0.8+(h1-0.5)*0.14+dot(d,Ld)/a*0.16,0.,1.);}
 }}
 return vec3(cov,lt,bz);}
float field(vec2 uv,float asp,float ph,out float sp){
 float Z=uQ.x,Hh=uQ.y,N=uQ.w,litF=uR.y;
 vec2 p=vec2(uv.x*asp,uv.y);
 vec2 Ld=vec2(cos(uP.w),sin(uP.w));
 float g=dot(p-vec2(asp*0.5,0.5),Ld);
 float f=mix(Z,Hh,smoothstep(-0.5,0.6,g));
 vec2 sd=vec2(cos(uP.x),sin(uP.x));
 float ac=dot(p-vec2(asp*uP.y,0.5),vec2(-sd.y,sd.x));
 float shaft=exp(-ac*ac/0.012)*(0.8+0.2*sin(ph))+0.55*exp(-(ac-0.17)*(ac-0.17)/0.0025)*(0.7+0.3*sin(ph+2.));
 float aa=1.5/uRes.y;
 sp=0.45*smoothstep(-0.4,0.6,g)+0.6*shaft;
 f=mix(f,Hh,shaft*0.35);
 for(int k=0;k<3;k++){float fk=float(k);
  float s=uP.z*0.026*pow(1.9,fk);
  vec2 sw=vec2(sin(ph+p.y*3.+fk),cos(ph+p.x*2.+fk))*uAmp*vec2(0.005,0.0025)*(fk+1.);
  float th=uQ.z+(k==0?-0.06:k==2?0.04:0.);
  vec3 d=dabs(p+sw,s,fk+uSeed*2.,Ld,th,k==2?0.75:0.,asp,k==2?aa*16.:aa);
  float t=poster(d.y,N,0.06);
  float lo=k==0?mix(0.4,Z,0.55):k==1?0.13:0.03;
  float hi=k==0?mix(Z,Hh,0.65):k==1?0.82:0.2;
  float fc=mix(lo,hi,t);
  if(k==1)fc=mix(fc,litF,shaft*t*0.7);
  f=mix(f,fc,d.x);
  sp*=1.-d.x*(k==0?0.45:k==1?0.8:1.);
 }
 vec2 gq=p*12.;vec2 gid=floor(gq);float gh=hash1(gid+vec2(uSeed*7.,4.));
 float gl=0.;
 if(gh<0.07){vec2 gc=gid+0.5+0.3*vec2(sin(ph+gh*90.),cos(ph+gh*70.));gl=(1.-smoothstep(0.02,0.1,length(gq-gc)))*(0.5+0.5*sin(ph*2.+gh*200.))*(0.35+shaft);}
 f=mix(f,1.,clamp(gl,0.,1.));
 return f;}`;
const MAIN = `void main(){
 vec2 uv=vUv;float asp=uRes.x/uRes.y;float ph=TAU*uTime/uPeriod;float sp=0.;
 gHi=0.;gSh=0.;gHue=0.;
 float f=field(uv,asp,ph,sp);
 float lm=labelMask(uv);
 f*=mix(1.,uCap,lm);
 vec3 lab=ramp(f);
 lab=mix(lab,uSpark,clamp(sp*uSparkAmt,0.,1.)*(1.-lm));
 // hue drift: a slow field that has nothing to do with brightness turns the colour round the wheel at the same lightness
 vec2 dd=vec2(cos(uSeed*1.9),sin(uSeed*1.9));
 float dn=vnoise(vec2(uv.x*asp,uv.y)*0.85+vec2(uSeed*0.37,4.1)+0.3*vec2(cos(ph),sin(ph)));
 float dv=clamp(0.5+0.7*(dn-0.5)+0.5*dot(uv-0.5,dd)+gHue,0.,1.);
 float da=mix(uDrift.x,uDrift.y,dv)*smoothstep(0.03,0.35,f)*(1.-0.6*lm);
 float ca=cos(da),sa=sin(da);
 lab.yz=vec2(ca*lab.y-sa*lab.z,sa*lab.y+ca*lab.z);
 lab.x*=1.-gSh*(1.-lm);
 lab=mix(lab,uHi,clamp(gHi,0.,1.)*(1.-lm));
 vec3 rgb=lab2rgb(lab);
 // grain follows the tones: least in deep shadow and in clean highlights
 vec2 fc=gl_FragCoord.xy+mod(floor(uTime*12.),61.)*vec2(17.31,29.17);
 float n=hash1(fc)+hash1(fc*1.37+11.3)-1.;
 float tone=mix(0.4,1.,smoothstep(0.08,0.42,lab.x))*(1.-0.4*smoothstep(0.82,0.98,lab.x));
 gl_FragColor=vec4(rgb+n*uGrain*tone,1.);}`;

function Renderer() {
  this.canvas=surface; this.gl=gl; this.progs={};
  if(!gl)return;
  this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  const buf=this.buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
}
Renderer.prototype.prog = function (form) {
  if (this.progs[form]) return this.progs[form];
  const gl = this.gl;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(form + ': ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, COMMON + FIELDS[form] + MAIN));
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  ['uRes', 'uTime', 'uPeriod', 'uAmp', 'uGrain', 'uCap', 'uSparkAmt', 'uSeed', 'uLabelOn', 'uLabelTop', 'uN', 'uInvert', 'uStops[0]', 'uPos[0]', 'uSpark', 'uP', 'uQ', 'uR', 'uDrift', 'uHi'].forEach(n => u[n] = gl.getUniformLocation(p, n));
  return (this.progs[form] = { p, u });
};
Renderer.prototype.ensure = function (w, h) {
  if (this.canvas.width < w || this.canvas.height < h) {
    this.canvas.width = Math.max(this.canvas.width, w); this.canvas.height = Math.max(this.canvas.height, h);
  }
};
Renderer.prototype.draw = function (rec, w, h, time, labelOn) {
  const gl = this.gl, P = this.prog(rec.form), u = P.u;
  this.ensure(w, h);gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.disable(gl.BLEND);
  gl.viewport(0, 0, w, h);
  gl.useProgram(P.p);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const st = new Float32Array(15), pos = new Float32Array(5);
  rec.stops.forEach((s, i) => { st.set(s.lab, i * 3); pos[i] = rec.pos[i]; });
  for (let i = rec.stops.length; i < 5; i++) pos[i] = 1;
  gl.uniform2f(u.uRes, w, h);
  gl.uniform1f(u.uTime, time);
  gl.uniform1f(u.uPeriod, rec.period);
  gl.uniform1f(u.uAmp, rec.amp);
  gl.uniform1f(u.uGrain, rec.grain);
  gl.uniform1f(u.uCap, rec.cap);
  gl.uniform1f(u.uSeed, rec.seed);
  gl.uniform1f(u.uLabelOn, labelOn === false || FORMS[rec.form].inset ? 0 : 1);
  gl.uniform1f(u.uLabelTop, rec.labelTop);
  gl.uniform1f(u.uN, rec.stops.length);
  gl.uniform1f(u.uInvert, rec.ground === 'light' ? 1 : 0);
  gl.uniform3fv(u['uStops[0]'], st);
  gl.uniform1fv(u['uPos[0]'], pos);
  gl.uniform3fv(u.uSpark, rec.spark ? rec.spark.lab : rec.stops[rec.stops.length - 1].lab);
  gl.uniform1f(u.uSparkAmt, rec.spark ? rec.spark.amt : 0);
  gl.uniform4fv(u.uP, rec.P);
  gl.uniform4fv(u.uQ, rec.Q);
  gl.uniform4fv(u.uR, rec.Rr || [0, 0, 0, 0]);
  gl.uniform2fv(u.uDrift, rec.drift || [0, 0]);
  gl.uniform3fv(u.uHi, rec.hi || [0.98, 0, 0]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

/* 2D canvas still, used when WebGL is missing */
function drawFallback(ctx, rec, w, h) {
  const g = t => rampHex(rec, t);
  const lin = ctx.createLinearGradient(0, h, w, 0);
  lin.addColorStop(0, g(0)); lin.addColorStop(0.55, g(0.35)); lin.addColorStop(1, g(0.6));
  ctx.fillStyle = lin; ctx.fillRect(0, 0, w, h);
  const cx = rec.labelTop ? w * 0.68 : w * 0.74, cy = rec.labelTop ? h * 0.85 : h * 0.3;
  const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
  rad.addColorStop(0, g(1)); rad.addColorStop(0.5, g(0.6) + '88'); rad.addColorStop(1, g(0.3) + '00');
  ctx.fillStyle = rad; ctx.fillRect(0, 0, w, h);
}

 let engine;surface.addEventListener('webglcontextrestored',()=>engine=null);
 return {gradient,linToLab,labToLch,lchToLab,gamutMap,labToHex,hexLin,rampLab,labelCap,
 draw(c,recipe,phase){
  const {width:w,height:h}=c,ctx=c.getContext('2d');
  if(!gl||gl.isContextLost())return drawFallback(ctx,recipe,w,h);
  engine??=new Renderer();engine.draw(recipe,w,h,recipe.offset+recipe.period*phase,false);
  ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h);
 }};
})();
// Public names are stable. The first eleven entries here use the original lab recipes.
const forms={
 fluted:['bold','w0'],dots:['exact','w1'],arc:['night','w2'],soft:['calm','w3'],
 studio:['cosy','w4'],edge:['playful','w5'],contour:['exact','w6'],
 'lab-sky':['playful','w7'],water:['calm','w8'],canopy:['cosy','w9'],halo:['calm','wa'],
 glass:['calm','g03',268],veil:['playful','g06b',318],lens:['exact','g09',212],pane:['calm','w0']
};
const kinds={sky:'Film sky',leaves:'Leaves',interior:'Interior light',soft:'Soft field',studio:'Studio backdrop',edge:'Edge glow',fluted:'Fluted glass',dots:'Dot screen',arc:'Arc',contour:'Contour bands',halo:'Halo border','lab-sky':'Painted sky',water:'Painted water',canopy:'Painted canopy',glass:'Frosted glass',veil:'Light veil',lens:'Optical lens',pane:'Glass pane'};
const presets={
 hero:{kind:'sky',palette:'afterglow',scrim:'left'},
 card:{kind:'halo',palette:'peach',intensity:.68},
 chart:{kind:'soft',palette:'jade',speed:0},
 ambient:{kind:'edge',palette:'dusk',intensity:.76},
 tv:{kind:'leaves',palette:'bay'},
 poster:{kind:'fluted',palette:'terracotta',speed:0}
};
const palettes={},native={},slug=s=>s.toLowerCase().replaceAll(' ','-');
for(const [family,list] of Object.entries(themes))list.forEach(([name,hex],i)=>{
 palettes[slug(name)]=hex.split(' ').map(x=>'#'+x);native[slug(name)]=family+i;
});
const extra={
 dusk:'251b40 493059 774565 ac6472 e48a72 f8be90 ffead0',
 peach:'713a57 a95265 d7797d ee9e8e f7c2a9 ffdcc4 fff4dd',
 coral:'4a2037 823547 b64752 e76457 fa9071 ffc59e fff4df',
 amber:'49212c 763026 ae5121 d88229 f4ad46 ffda88 fff3d2',
 terracotta:'432129 733631 a84c37 c86a46 df9264 f0bf90 ffe9cd',
 forest:'061f25 0d3834 18553e 3a7953 75a069 b6ce89 f5f5bd',
 moss:'243127 425336 687643 919950 b4bc72 dbd997 fff3ca',
 jade:'092e30 0e4943 176d5e 35a387 77c7a8 acedd2 f5ffe5',
 teal:'061f32 103c56 10627a 198998 4ab6bd 99ded3 f7ffdd',
 violet:'1a103b 311958 532686 7852ab a082cb d8b4ed ffe4ed',
 lavender:'473459 695686 8a76ad ad98d4 d1b6ee ebd5fc fff5fa',
 pink:'522043 83275c b0467a d96b9c ee9eb9 ffcfe0 fff0eb',
 storm:'182132 303a50 45546b 67788c 8c9ba8 c3ccd1 f2efe7',
 graphite:'181a1e 35383e 50545b 72767e 989da4 c8ccd2 f3f5f8',
 sepia:'28231f 463d36 65594f 918174 b7a798 ddd0bf f9efdc',
 paper:'bab2a4 cec8ba ddd7cc e9e4da f2eee6 fbf8f2 fffffe',
 night:'060918 0f1328 181e39 252d4b 364568 526689 8c99b7'
};
for(const [key,value] of Object.entries(extra))palettes[key]=value.split(' ').map(x=>'#'+x);
const {linToLab,labToLch,lchToLab,gamutMap,labToHex,hexLin,rampLab,labelCap}=classic;
const labOf=c=>linToLab(...hexLin(c)),lch=c=>labToLch(...labOf(c));
const mapped=(l,c,h)=>labToHex(lchToLab(...gamutMap(l,c,h)));
function brand(colours){
 if(!Array.isArray(colours)||colours.length<2||colours.length>4||!colours.every(c=>/^#[a-f0-9]{6}$/i.test(c)))throw TypeError('Use two to four #rrggbb colours');
 const a=colours.map(lch).sort((a,b)=>a[0]-b[0]),n=a.length-1;
 const first=Math.min(.32,a[0][0]*.78+.04),last=Math.max(.92,a[n][0]*.75+.24);
 return Array.from({length:7},(_,i)=>{
  const t=i/6,x=t*n,j=Math.min(n-1,Math.floor(x)),k=x-j;
  let [l,c,h]=a[j],[l2,c2,h2]=a[j+1];
  if(c<.012)h=h2;if(c2<.012)h2=h;
  const angle=((h2-h+540)%360)-180;
  const L=(first+(last-first)*t)*.8+(l+(l2-l)*k)*.2;
  return mapped(L,Math.min(.168,c+(c2-c)*k)*(.44+.56*sin(t*Math.PI)),h+angle*k);
 });
}
// Expose warm light independently from open air. Use the original film stocks
// at their native settings and derive five air keys for arbitrary pigments.
function lighting(ramp){
 const tones=ramp.map(lch),[low,mid,high]=[tones[0],tones[3],tones[6]];
 const warm=mid[2]<95||mid[2]>312;
 const range=high[0]-low[0],day=mid[0]>.64;
 const air=[0,1,2,3,5].flatMap((i,j)=>{
  let [l,c,h]=tones[i];
  const hex=mapped(l+range*(day?.14:.035)*(1-j/4),c*1.08,h+(warm?-22:11)*(1-j/4));
  return hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
 });
 return {air,keys:[clamp((warm?.72:.14)+mid[1]),day?.33:.16,.14+range*.07,clamp(.16-mid[1])]};
}
const variants={c:['v7','u5','u4','u1','v15','v20','v18','u3'],l:['d8','b1','b2','s2','s1','s1','b1','s3'],w:['d8','d1','d2','s1','d12','s0','s2','d7']};
function options(input={}){
 const o={kind:'sky',speed:1,intensity:1,abstraction:50,zoom:25,detail:90,soft:14,...presets[input.preset]};
 for(const [key,value] of Object.entries(input))if(value!==undefined&&key!=='__proto__')o[key]=value;
 for(const k of ['zoom','detail','soft','abstraction','presence'])if(o[k]!=null)o[k]=clamp(+o[k],0,100);
 if(o.lift&&!(o.kind==='sky'&&['cloud','mist'].includes(o.lift)||o.kind==='leaves'&&o.lift==='leaves'))
  throw RangeError('Lift a cloud or mist from sky, or a cluster from leaves');
 if(!Object.hasOwn(kinds,o.kind))throw RangeError('Unknown kind');
 if(!o.palette||o.palette==='auto')o.palette=({sky:'afterglow',leaves:'bay',interior:'sage'})[o.kind]||'auto';
 o.ramp=Array.isArray(o.palette)?brand(o.palette):Object.hasOwn(palettes,o.palette)?palettes[o.palette]:null;
 if(!o.ramp&&o.palette!=='auto')throw RangeError('Unknown palette');
 o.speed=clamp(+o.speed,0,4);o.intensity=clamp(+o.intensity);
 return o;
}
function canvas(w,h){
 const c=newCanvas();c.width=w;c.height=h;return c;
}
function labFrame(o,c,phase,tv){
 const {kind,ramp}=o,[vibe,seed,hue]=forms[kind],form=({'lab-sky':'sky',pane:'glass',veil:'caustic'})[kind]||kind;
 const engine=hue?neon:kind==='pane'?fable:o.edition==='neon'?neon:o.edition==='fable'?fable:classic;
 const r=engine.gradient(String(o.seed??seed),o.vibe||vibe,form,{hue});
 if(tv)r.grain=0;
 if(ramp){
  const light=['paper','plaster','linen','peach','lavender','willow','sage'].includes(o.palette)&&!['arc','dots','edge','lab-sky','water','canopy'].includes(kind);
  const a=ramp.map(labOf);
  r.pos=[0,.25,.5,.75,1];r.ground=light?'light':'dark';
  r.stops=(light?[6,5,4,3,1]:[0,1,3,4,6]).map(i=>({lab:a[i]}));
  r.cap=labelCap(r.stops.map(s=>s.lab),r.pos,light?'dark':'light');
  r.spark={lab:a[5],amt:.45};
  if(engine===neon){r.drift={lab:a[light?2:4]};r.rim={lab:a[6]}}
  if(engine===fable){r.hi=a[6];r.drift=[-.12,.12]}
 }
 engine.draw(c,r,phase);
}
// Segment the original paint records by their parent mass, wisp or twig.
 // Replay just that group on a clear plane. The gaps come from the brushes,
 // including the little holes between leaves. No scene or outline is pasted in.
function liftPiece(world,o,out){
 const leaves=o.lift==='leaves',stride=leaves?16:skyStride;
 world.pieces=[];world.isolated=true;
 const mesh=leaves?canopyData(world):skyData(world);
 const choices=world.pieces.filter(v=>v.kind===o.lift).sort((a,b)=>b.score-a.score);
 if(!choices.length)throw RangeError('No matching element in this scene');
 const part=choices[Math.abs(Math.trunc(o.piece||0))%choices.length];
 const data=mesh.data.subarray(part.start*stride,part.end*stride);
 world.mesh={data,ranges:[]};
 const w=out.width,h=out.height,amount=leaves?0:progress(world.abstract);
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(let i=0;i<data.length;i+=stride){
  const x=data[i]+(leaves?0:(data[i+16]-data[i])*amount);
  const y=data[i+1]+(leaves?0:(data[i+17]-data[i+1])*amount);
  const dx=data[i+2],dy=data[i+3];
  const a=leaves?Math.abs(dx)*.62+data[i+6]*.7:dx;
  const b=leaves?Math.abs(dy)*.62+data[i+6]*.7:dy+Math.abs(data[i+4])*dx;
  const u=x+(leaves?dx*.5:0),v=y+(leaves?dy*.5:0);
  x0=Math.min(x0,u-a);x1=Math.max(x1,u+a);y0=Math.min(y0,v-b);y1=Math.max(y1,v+b);
 }
 const pad=leaves?24:44,k=(leaves?1:.81)*Math.min(w/(x1-x0+pad*2),h/(y1-y0+pad*2));
 const film=canvas(w,h),brush=film.getContext('2d');
 brush.translate(w/2,h/2);brush.scale(world.mirror?-k:k,k);
 brush.translate(-(x0+x1)/2,-(y0+y1)/2);
 world.draw(brush,0);
 const g=out.getContext('2d'),unit=Math.min(w,h);
 const mist=o.lift==='mist',blur=Math.max(.38,unit*(o.soft??14)/1900);
 for(const [r,a] of [[unit*.069,.41],[blur*2.4,.44],[blur*.54,.86]]){
  g.filter='blur('+r+'px)';g.globalAlpha=a*o.intensity;g.drawImage(film,0,0);
 }
 g.filter='none';g.globalAlpha=1;
 if(mist){g.drawImage(out,0,0);g.drawImage(out,0,0)}
 // Fade the last wisps into empty space even on a very thin output.
 g.save();g.globalCompositeOperation='destination-in';
 for(const [x,y] of [[w,0],[0,h]]){
  const edge=g.createLinearGradient(0,0,x,y);
  for(const [v,a] of [[0,0],[.04,.25],[.13,1],[.87,1],[.96,.25],[1,0]])edge.addColorStop(v,'rgba(0,0,0,'+a+')');
  g.fillStyle=edge;g.fillRect(0,0,w,h)
 }
 g.restore();
}
let lastSky;
function frames(o,w,h,live,tv=false){
 const base=canvas(w,h),layers={base};
 if(forms[o.kind]){
  labFrame(o,base,.37,tv);
  // Sharp contours would double if we dissolved between two phases.
  if(live&&(tv||!['contour','canopy','lab-sky','water','veil','lens'].includes(o.kind)))
   labFrame(o,layers.fade=canvas(w,h),.78,tv);
 }else{
  const family={sky:'c',leaves:'l',interior:'w'}[o.kind],stock=native[o.palette];
  const id=stock?.[0]===family?stock[1]:family==='w'?1:family==='c'&&lch(o.ramp[3])[0]>.64?3:2;
  const seed=o.seed!=null&&new RegExp('^'+family+'[0-7]').test(String(o.seed))?String(o.seed):family+id+(o.seed??variants[family][id]);
  const custom=stock!==seed.slice(0,2);
  const skyKey=!o.lift&&family==='c'&&JSON.stringify([seed,o.ramp,o.zoom,o.detail,o.soft,o.presence,tv]);
  const world=skyKey&&lastSky?.key===skyKey?lastSky.world:make(seed,{...o,tv,presence:o.presence??94,colours:[o.palette,o.ramp.map(x=>x.slice(1)).join(' ')],...(custom&&family==='c'?lighting(o.ramp):{})});
  if(o.lift){liftPiece(world,o,base);return layers}
  if(skyKey){lastSky={key:skyKey,world};world.abstract=clamp(o.abstraction/100)}
  world.front=null;
  if(gpu===undefined){try{gpu=createRenderer()}catch(e){console.warn(e);gpu=null}}
  if(live&&gpu&&family!=='w')world.front=layers.front=canvas(w,h);
  paint(base,world);
  if(live&&!world.front)paint(layers.fade=canvas(w,h),world,.33);
  world.front=null;
 }
 if(o.intensity<1){
  for(const c of Object.values(layers)){
   const g=c.getContext('2d');g.save();g.resetTransform();
   if(c===layers.front)g.globalCompositeOperation='destination-out';
   g.globalAlpha=1-o.intensity;g.fillStyle=o.ramp?.[0]||'#191924';g.fillRect(0,0,w,h);g.restore();
  }
 }
 return layers;
}
// A cut changes coverage, never pigment. Work in local coordinates and
// apply the same alpha AFTER all the colour layers, including a scrim.
const shapes=Object.freeze({
 cloud:'Cloud bank',mist:'Mist',swash:'Brushstroke',horizon:'Horizon',
 spill:'Corner light',circle:'Circle',arc:'Arc',blob:'Pebble',ribbon:'Chart ribbon',path:'SVG path'
});
function shapeSpec(value){
 if(value==null||value===false||value==='none')return null;
 const s=typeof value==='string'?{type:value}:value;
 if(!Object.hasOwn(shapes,s.type))throw RangeError('Unknown paint shape');
 if(s.type==='path'&&(typeof s.d!=='string'||!/^\s*[mM]/.test(s.d)))throw TypeError('Set d to an SVG path starting with M');
 return s;
}
function shapeSize(w,h){
 if(![w,h].every(v=>Number.isSafeInteger(v)&&v>0))throw RangeError('Use positive whole pixels');
}
function coordinates(s){
 const box=typeof s.viewBox==='string'?s.viewBox.trim().split(/[ ,\s]+/).map(Number):s.viewBox??[0,0,100,100];
 if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0)
  throw RangeError('Use four viewBox numbers with a positive width and height');
 return box;
}
function chartBand(g,s,w,h){
 const [x,y,wide,tall]=coordinates(s);
 const points=s.points??[[4,62],[12,54],[19,55],[29,36],[37,39],[42,32],[53,48],[66,30],[72,33],[81,19],[89,23],[96,9]];
 if(!Array.isArray(points)||points.length<2||points.some((p,i)=>!Array.isArray(p)||p.length!==2||
    !p.every(Number.isFinite)||(i&&p[0]<=points[i-1][0])))throw RangeError('Use increasing x values for the ribbon');
 const line=points.map(([a,b])=>[(a-x)*w/wide,(b-y)*h/tall]);
 const depth=clamp((s.depth??36)/tall,0,2)*h;
 if(!depth)return;
 // Trace the same curve downwards. Fading vertically at each x preserves
 // the data even when two neighbouring values have very different heights.
 const area=new Path2D();
 area.moveTo(...line[0]);
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[u,v]=line[i],mid=(a+u)/2;
  if(s.smooth===false)area.lineTo(u,v);
  else area.bezierCurveTo(mid,b,mid,v,u,v);
 }
 area.lineTo(line.at(-1)[0],h+1);area.lineTo(line[0][0],h+1);area.closePath();
 g.fill(area);
 g.globalCompositeOperation='destination-out';
 // Nested silhouettes give a continuous fade under the exact same line.
 // Draw tail first so fully clear pixels meet the last translucent row.
 // Extend only the erase path past the end caps. Repeatedly painting
 // a fractional edge onto itself leaves a one-pixel seam below the data.
 const [left,top]=line[0],[right,bottom]=line.at(-1);
 area.rect(left-2,top+.5,3,h+2);area.rect(right-1,bottom+.5,3,h+2);
 const steps=Math.min(128,Math.max(2,Math.ceil(depth)));
 for(let n=steps;n>=1;n--){
  const a=1-n/steps,b=1-(n-1)/steps;
  const curve=t=>t*t*(3-2*t);
  g.setTransform(1,0,0,1,0,depth*n/steps);
  g.globalAlpha=1-curve(a)/curve(b);g.fill(area);
 }
}
// Natural silhouettes share a seed with the painting unless given their own.
function stencil(g,s,w,h,seed){
 const random=dice('cut-'+(s.seed??seed??'october'));
 const dab=(x,y,a,b,angle,opacity,hard=.2)=>{
  g.save();g.translate(x,y);g.rotate(angle);g.scale(a,b);
  const ink=g.createRadialGradient(0,0,0,0,0,1);
  ink.addColorStop(0,'black');ink.addColorStop(hard,'#000e');
  ink.addColorStop(hard+.65*(1-hard),'#0003');ink.addColorStop(1,'#0000');
  g.fillStyle=ink;g.globalAlpha=opacity;g.fillRect(-1,-1,2,2);g.restore();
 };
 const fade=(x0,y0,x1,y1,stops)=>{
  const grad=g.createLinearGradient(x0,y0,x1,y1);
  for(const [at,a] of stops)grad.addColorStop(at,'rgba(0,0,0,'+a+')');
  g.globalAlpha=1;g.globalCompositeOperation='destination-in';
  g.fillStyle=grad;g.fillRect(0,0,1000,560);
 };
 g.save();
 g.fillStyle=g.strokeStyle='#000';
 if(s.type==='path'){
  const [x,y,a,b]=coordinates(s);
  let sx=w/a,sy=h/b;
  if(s.fit!=='stretch')sx=sy=s.fit==='cover'?Math.max(sx,sy):Math.min(sx,sy);
  g.setTransform(sx,0,0,sy,(w-a*sx)/2-x*sx,(h-b*sy)/2-y*sy);
  const path=new Path2D(s.d);
  if(s.stroke>0){g.lineCap=g.lineJoin='round';g.lineWidth=s.stroke;g.stroke(path)}
  else g.fill(path,s.fillRule==='evenodd'?'evenodd':'nonzero');
 }else if(s.type==='ribbon')chartBand(g,s,w,h);
 else if(s.type==='circle'||s.type==='arc'){
  const d=Math.min(w,h),m=d*clamp((s.inset??2)/100,0,.49);
  const radius=d/2-m;
  g.beginPath();
  if(s.type==='circle'){g.arc(w/2,h/2,radius,0,TAU);g.fill()}
  else{
   const start=(s.start??127.5)*TAU/360,amount=clamp((s.sweep??285)/360,-1,1);
   g.lineWidth=clamp((s.band??14)*d/100,.01,radius);
   g.lineCap=s.cap==='butt'?'butt':'round';
   if(amount){g.arc(w/2,h/2,radius-g.lineWidth/2,start,start+amount*TAU,amount<0);g.stroke()}
  }
 }else{
  g.scale(w/1000,h/560);
  if(s.type==='spill'){
   const corner=s.corner??'ne';
   if(!['nw','ne','sw','se'].includes(corner))throw RangeError('Choose nw, ne, sw or se');
   if(corner.endsWith('e')){g.translate(1000,0);g.scale(-1,1)}
   if(corner.startsWith('s')){g.translate(0,560);g.scale(1,-1)}
   dab(10,5,930,374,.15,.87,.17);
   dab(-32,45,730,147,.52,.79,.31);
   dab(77,0,519,171,-.08,.84,.46);
   for(let i=0;i<17;i++)dab(random(100,540),random(0,185),random(150,410),random(10,97),random(.08,.52),random(.03,.19));
   fade(775,0,1000,0,[[0,1],[1,0]]);
   fade(0,390,0,560,[[0,1],[1,0]]);
  }else if(s.type==='mist'){
   for(let i=0;i<44;i++){
    const t=random(),x=135+720*t;
    const y=368-172*t+47*sin(t*TAU*1.11)+random(-69,73);
    dab(x,y,random(91,332),random(28,108),random(-.32,-.09),random(.08,.34),.03);
   }
   for(let i=0;i<54;i++){
    const x=random(105,891);
    dab(x,380-.19*x+random(-118,113),random(55,270),random(3,23),random(-.27,.02),random(.017,.16),.17);
   }
   fade(0,0,1000,0,[[0,0],[.06,.31],[.25,1],[.77,1],[.96,.18],[1,0]]);
   fade(0,0,0,560,[[0,0],[.14,1],[.81,1],[1,0]]);
  }else if(s.type==='cloud'){
   // Build the boundary out of the same family of broken, wind-swept marks.
   const banks=[[157,342,119,51],[257,314,136,91],[402,270,177,139],
     [520,188,134,116],[631,248,142,94],[727,303,138,74],[853,323,110,36],[508,356,314,72]];
   for(const [x,y,rx,ry] of banks){
    dab(x,y,rx*1.17,ry*1.19,-.12,.98,.60);
    for(let j=0;j<39;j++){
     const t=random(0,TAU),a=random(.76,1.12),l=random(.062,.28);
     const u=x+cos(t)*rx*a,v=y+sin(t)*ry*a;
     dab(u,v,rx*l*1.3,ry*l*random(.24,.79),-.2,random(.31,.96),random(.46,.72));
     if(j%3===0)dab(u+random(-18,26),v+random(-12,13),random(12,66),random(1.5,8),-.11,random(.15,.61));
    }
   }
   for(let i=0;i<32;i++)dab(random(182,820),random(378,461),random(71,248),random(2,19),-.066,random(.05,.49));
   fade(0,0,1000,0,[[0,0],[.12,1],[.88,1],[1,0]]);
   fade(0,0,0,560,[[0,0],[.105,1],[.65,1],[.91,.12],[1,0]]);
  }else if(s.type==='swash'){
   // A loaded brush turns, runs out of pigment and splits into fine bristles.
   const bend=random(92,153);
   function stroke(u,a,b,thick,opacity){
    const f=t=>[a+(b-a)*t,395-125*t-bend*sin(t*2.69)+u*(1-.46*t+.18*sin(t*5))];
    const p=f(0),q=f(.32),r=f(.67),z=f(1);
    g.lineWidth=thick;g.globalAlpha=opacity;g.beginPath();g.moveTo(...p);
    g.bezierCurveTo(q[0],q[1]-46,r[0],r[1]-35,...z);g.stroke();
   }
   g.lineCap='round';
   for(let i=0;i<115;i++){
    const u=random(-102,104);
    stroke(u,81-u*.16+random(-24,22),894+random(-56,41)-u*.22,random(8,21),random(.57,.98));
   }
   for(let i=0;i<340;i++){
    const u=random(-127,123);
    stroke(u,74-u*.22+random(-38,16),915+random(-32,47)-u*.18,random(.45,4.6),random(.16,.82));
   }
   g.globalCompositeOperation='destination-out';
   for(let i=0;i<69;i++){
    let u=random(-122,125);stroke(u,59,987,random(.4,3),random(.04,.39)*Math.max(.12,abs(u/118)));
   }
  }else if(s.type==='horizon'){
   const levels=[0,.08,.19,.27,.39,.55,.67,.76,.89,1].map((x,i)=>[x*1000,193+67*sin(5*x+.44)+random(-32,27)]);
   g.beginPath();g.moveTo(0,levels[0][1]);
   for(let i=1;i<levels.length;i++){
    const [a,b]=levels[i-1],[x,y]=levels[i];g.bezierCurveTo((a+x)/2,b,(a+x)/2,y,x,y)
   }
   g.lineTo(1000,560);g.lineTo(0,560);g.fill();
   for(let i=0;i<150;i++){
    const x=random(71,939);
    dab(x,204+67*sin(5*x/1000+.44)+random(-48,26),random(16,107),random(1,17),-.053,random(.03,.27));
   }
   fade(0,0,1000,0,[[0,0],[.07,.12],[.22,.77],[.37,1],[.69,1],[.88,.46],[.97,.04],[1,0]]);
   fade(0,0,0,560,[[0,0],[.23,.68],[.46,1],[.63,.77],[.92,.06],[1,0]]);
  }else if(s.type==='blob'){
   const p=random(0,TAU),nodes=[];
   for(let i=0;i<12;i++){
    const t=i*TAU/12,r=.86+.1*sin(t*3+p)+.04*cos(t*4-p);
    nodes.push([500+477*r*cos(t),280+267*r*sin(t)-42*cos(t)]);
   }
   const mid=(a,b)=>a.map((n,i)=>(n+b[i])/2);
   g.beginPath();g.moveTo(...mid(nodes.at(-1),nodes[0]));
   nodes.forEach((n,i)=>g.quadraticCurveTo(...n,...mid(n,nodes[(i+1)%nodes.length])));g.fill();
  }
 }
 g.restore();
}
function mask(shape,width=960,height=540,seed){
 shapeSize(width,height);
 // The alpha map is read back for export or for a stationary CSS mask.
 // Keep those repeated, subpixel brushstrokes on the same raster path.
 const s=shapeSpec(shape),result=canvas(width,height),g=result.getContext('2d',{willReadFrequently:true});
 if(!s){g.fillRect(0,0,width,height);return result}
 // Keep the picture in focus. Only diffuse the alpha, once per mask.
 // A technical stencil may request zero explicitly for subsequent compositing.
 const blur=clamp((s.feather??6)/100,0,.25)*Math.min(width,height);
 if(blur<=.1){stencil(g,s,width,height,seed);return result}
 const ink=canvas(width,height);
 stencil(ink.getContext('2d',{willReadFrequently:true}),s,width,height,seed);
 // Three scales let a little of the pigment travel much further than its core.
 // The broad layer is sampled on a smaller surface. Its size is independent
 // of the underlying painting and no filter runs as the live painting moves.
 g.save();g.globalCompositeOperation='lighter';
 for(const [scale,weight] of [[.42,.38],[1,.39],[2.24,.23]]){
  const radius=scale*blur,step=Math.max(1,Math.floor(radius/6));
  const soft=canvas(Math.ceil(width/step),Math.ceil(height/step));
  const ctx=soft.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  ctx.filter='blur('+(radius/step)+'px)';
  ctx.drawImage(ink,0,0,soft.width,soft.height);
  g.globalAlpha=weight;
  g.drawImage(soft,0,0,width,height);
 }
 g.restore();
 // Break up the half-tones with seeded, overlapping grains of three sizes.
 // There is no opaque outline. The last few pixels run out on the page,
 // except on the two edges of a corner spill that meet the viewport.
 const rand=dice('bloom-'+(s.seed??seed??'october'));
 const sheet=g.getImageData(0,0,width,height),data=sheet.data;
 const grain=canvas(width,height),gc=grain.getContext('2d',{willReadFrequently:true});
 gc.globalCompositeOperation='lighter';
 for(const [size,weight] of [[1.25,.45],[.32,.33],[.076,.22]]){
  const cell=Math.max(1,size*blur);
  const sample=canvas(Math.ceil(width/cell),Math.ceil(height/cell));
  const sc=sample.getContext('2d'),noise=sc.createImageData(sample.width,sample.height);
  for(let i=3;i<noise.data.length;i+=4)noise.data[i]=rand(0,256);
  sc.putImageData(noise,0,0);gc.globalAlpha=weight;
  gc.drawImage(sample,0,0,width,height);
 }
 const fleck=gc.getImageData(0,0,width,height).data;
 const corner=s.type==='spill'?(s.corner||'ne'):'';
 const fade=d=>{const v=Math.min(1,d/(2.15*blur));return v*v*(3-2*v)};
 const amount=clamp(s.dissolve??.65,0,1);
 const edges=Array.from({length:width},(_,x)=>fade(Math.min(corner.includes('w')?Infinity:x,corner.includes('e')?Infinity:width-x-1)));
 for(let y=0,i=3;y<height;y++){
  const row=fade(Math.min(corner.includes('n')?Infinity:y,corner.includes('s')?Infinity:height-y-1));
  for(let x=0;x<width;x++,i+=4){
   const a=data[i]/255;
   if(!a)continue;
   const flecks=fleck[i]/255-.5;
   data[i]=255*edges[x]*row*clamp(a+amount*3.3*a*(1-a)*flecks,0,1);
  }
 }
 g.putImageData(sheet,0,0);
 return result;
}
function cutCanvas(c,s,seed){
 if(s){
  const g=c.getContext('2d');g.save();g.resetTransform();g.globalCompositeOperation='destination-in';
  g.drawImage(mask(s,c.width,c.height,seed),0,0);g.restore();
 }
 return c;
}
function toBlob(input={},type='image/webp',quality=.9){
 return new Promise((resolve,reject)=>{
  if(!['image/png','image/webp'].includes(type))throw RangeError('Use image/png or image/webp for alpha');
  bake(input).toBlob(file=>{
   if(!file||file.type!==type)reject(new Error('This browser could not encode '+type));
   else resolve(file);
  },type,quality);
 });
}

function bake(input={}){
 const o=options(input),w=o.width??1920,h=o.height??1080;
 shapeSize(w,h);const s=shapeSpec(o.shape);
 const c=canvas(w,h),g=c.getContext('2d');
 // Use the same camera as a live host. The mask stays in output coordinates.
 let a=w,b=h;
 if(!o.lift&&s&&!forms[o.kind]){
  a=Math.max(w,Math.ceil(h*1.6));b=Math.round(a*.625);
  if(a>Math.max(3840,w)){a=Math.max(3840,w);b=Math.round(a*.625)}
 }
 const k=Math.max(w/a,h/b);
 g.drawImage(source(o,a,b,false).base,(w-a*k)/2,(h-b*k)/2,a*k,b*k);
 g.resetTransform();
 if(o.scrim==='left'){
  const v=g.createLinearGradient(0,0,c.width,0);v.addColorStop(.43,'#000a');v.addColorStop(.92,'transparent');g.fillStyle=v;
 }else if(o.scrim==='dark'||o.scrim==='light')g.fillStyle=o.scrim==='dark'?'#000a':'#fffc';
 else return cutCanvas(c,s,o.seed);
 if(o.lift)g.globalCompositeOperation='source-atop';
 g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over';return cutCanvas(c,s,o.seed);
}
// Share a bounded cache of source bitmaps. Live hosts own only composited copies.
const cache=new Map(),hosts=new Map(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let pixels=0;
function source(o,w,h,live=true){
 const {speed,scrim,width,height,shape,...rest}=o,key=JSON.stringify([rest,w,h,live]);
 let item=cache.get(key);
 if(item)cache.delete(key);
 else{
  item=frames(o,w,h,live);item.cost=w*h*(item.front||item.fade?2:1);pixels+=item.cost;
 }
 cache.set(key,item);
 while(pixels>12e6&&cache.size>1){
  const oldest=cache.keys().next().value;pixels-=cache.get(oldest).cost;cache.delete(oldest);
 }
 return item;
}
const visibility=new IntersectionObserver(entries=>{
 for(const e of entries)hosts.get(e.target)?.visible(e.isIntersecting);
});
const sizes=new ResizeObserver(entries=>{for(const e of entries)hosts.get(e.target)?.resize()});
const syncAll=()=>hosts.forEach(h=>h.sync());
document.addEventListener('visibilitychange',syncAll);document.addEventListener('paint-motion',syncAll);reduce.addEventListener('change',syncAll);
function mount(el,input={}){
 if(!(el instanceof Element))throw TypeError('Mount on an element with a size');
 let o=options(input),visible=true,animations=[],key='',lastW,lastH,maskKey='';
 shapeSpec(o.shape);
 hosts.get(el)?.destroy();
 const original={position:el.style.position,isolation:el.style.isolation};
 if(getComputedStyle(el).position==='static')el.style.position='relative';
 el.style.isolation='isolate';
 const root=document.createElement('div');
 root.setAttribute('aria-hidden','true');
 root.style.cssText='position:absolute;inset:0;overflow:hidden;z-index:-1;pointer-events:none;border-radius:inherit';
 el.prepend(root);
 function sync(){
  for(const a of animations){
   if(!o.speed||!visible||document.hidden||reduce.matches||el.closest('[data-motion="still"]'))a.pause();
   else{a.updatePlaybackRate(o.speed);if(a.playState!=='running')a.play()}
  }
 }
 function add(node,frames,seconds,easing='ease-in-out',direction='alternate'){
  animations.push(node.animate(frames,{duration:seconds*1000,iterations:Infinity,easing,direction}));
 }
 function resize(){
  if(!visible)return;
  const rect=root.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const dpr=Math.min(devicePixelRatio,2,1920/rect.width,1920/rect.height);
  let w=Math.ceil(rect.width*dpr/4)*4,h=Math.ceil(rect.height*dpr/4)*4;
  // The alpha belongs on the stationary frame. Never move the boundary or
  // clip the host's children, and never regenerate a mask on animation ticks.
  const s=shapeSpec(o.shape),nextMask=s?JSON.stringify([s,o.seed,w,h]):'';
  if(nextMask!==maskKey){
   if(s){
    const image=mask(s,w,h,o.seed);
    root.style.maskImage='url("'+image.toDataURL('image/png')+'")';
    root.style.maskSize='100% 100%';root.style.maskRepeat='no-repeat';
   }else root.style.maskImage='none';
   maskKey=nextMask;
  }
  const painted=!o.lift&&!forms[o.kind];
  if(painted){w=Math.min(1920,Math.max(w,Math.ceil(h*1.6)));h=Math.round(w*.625)}
  if(lastW===w&&lastH===h&&key)return;
  const l=source(o,w,h);lastW=w;lastH=h;key='ready';
  animations.forEach(a=>a.cancel());animations=[];root.replaceChildren();
  function place(source){
   const c=canvas(w,h);c.getContext('2d').drawImage(source,0,0);
   c.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block';
   root.append(c);return c;
  }
  const base=place(l.base);
  if(l.fade)add(place(l.fade),[{opacity:0},{opacity:1}],16);
  if(!l.front&&!l.fade){
   base.style.inset='-2%';base.style.width='104%';base.style.height='104%';
   add(base,[{transform:'translate3d(-1.45%,.65%,0)'},{transform:'translate3d(1.45%,-.65%,0)'}],18);
  }
  if(l.front){
   const near=place(l.front);
   // Overscan once. Only translation changes at frame time.
   near.style.inset='-2%';near.style.width='104%';near.style.height='104%';
   near.style.willChange='transform';
   add(near,[{transform:'translate3d(-1.5%,.4%,0)'},{transform:'translate3d(1.5%,-.4%,0)'}],o.kind==='sky'?15:9);
   const light=document.createElement('div');
   light.style.cssText='position:absolute;left:-55%;width:55%;top:19%;height:48%;will-change:transform;background:radial-gradient(ellipse closest-side,'+o.ramp[5]+Math.round(o.intensity*26).toString(16).padStart(2,'0')+',transparent)';
   root.append(light);add(light,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(282%,0,0)'}],82,'linear','normal');
  }
  if(!o.lift&&o.scrim&&o.scrim!=='none'){
   const shade=document.createElement('div');
   shade.style.cssText='position:absolute;inset:0;background:'+({left:'linear-gradient(90deg,#000a 0%,#000a 43%,transparent 92%)',light:'#fffc',dark:'#000a'}[o.scrim]);
   root.append(shade);
  }
  sync();
 }
 const handle={
  resize,sync,visible(v){visible=v;if(v)resize();sync()},
  set(change){
   const next={...input,...change},valid=options(next);
   shapeSpec(valid.shape);
   const prior=o;o=valid;input=next;
   const update=Object.keys(change).some(k=>k!=='speed'&&k!=='shape'&&prior[k]!==o[k]);
   if(update)key='';
   if(update||Object.hasOwn(change,'shape'))resize();
   sync();
   return handle;
  },
  destroy(){animations.forEach(a=>a.cancel());visibility.unobserve(el);sizes.unobserve(el);hosts.delete(el);root.remove();Object.assign(el.style,original)}
 };
 hosts.set(el,handle);visibility.observe(el);sizes.observe(el);resize();
 return handle;
}
window.Paint={kinds,palettes,presets,shapes,mount,bake,mask,toBlob,brand};

})();
