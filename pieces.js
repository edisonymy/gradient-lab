/* pieces.js
   Colour with a shape of its own and nothing behind it.

     <canvas data-piece="ring"></canvas>      or flower, ribbon, leaves, cloud, sky

   CSS gives it a size and a place. The rest it reads from the page: the colours (from --accent, or
   your own three set on it in --piece-1 to 3, deepest first), a light or a dark ground, and any
   words lying over it, which it makes room for. Text flows round it when it floats. With
   aria-valuenow it grows with the value, and with aria-busy it moves faster.

     data-seed="7"             another one of the same kind
     data-steps="11011"        a petal or a leaf for each step: a petal opens when its step is done, a leaf grows
     data-thin                 a ring, flower, ribbon or leaves you can see through
     data-picture="sky.webp"   a sky painted from your own picture

   Pieces.stir(canvas) is a breath of wind, and Pieces.picture(canvas) is that piece as a picture. */
window.Pieces=(()=>{
  const here=document.currentScript?.src||location.href,calm=matchMedia('(prefers-reduced-motion:reduce)'),sheet=document.createElement('canvas'),gl=sheet.getContext('webgl2',{antialias:false})

  /* Shared by every piece. s is a place on the screen, in halves of the short side. */
  const head=`#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform float S,Z,T,A,D,M,E[32];uniform vec3 C[3],F;uniform vec4 W[6];
const float PI=3.14159265;
#define RATIO (R.x/R.y)
#define K vec2(max(RATIO,1.),max(1./RATIO,1.))
const uvec3 H=uvec3(1597334673U,3812015801U,2798796415U);
vec3 hash(vec3 p){uvec3 q=uvec3(ivec3(p))*H;return vec3((q.x^q.y^q.z)*H)*(2./4294967295.)-1.;}
float rnd(float n){return hash(vec3(n,S,3.)).x*.5+.5;}
/* all eight corners at once, which starts four times as fast */
float noise(vec3 x){vec3 i=floor(x),w=x-i,u=w*w*w*(w*(w*6.-15.)+10.);uvec3 a=uvec3(ivec3(i))*H,b=a+H;
 uvec4 xy=uvec4(a.x^a.y,b.x^a.y,a.x^b.y,b.x^b.y),p=xy^a.z,q=xy^b.z;vec4 dx=vec4(w.x,w.x-1.,w.x,w.x-1.),dy=vec4(w.y,w.y,w.y-1.,w.y-1.);const float k=2./4294967295.;
 vec4 m=mix((vec4(p*H.x)*dx+vec4(p*H.y)*dy+vec4(p*H.z)*w.z)*k-dx-dy-w.z,(vec4(q*H.x)*dx+vec4(q*H.y)*dy+vec4(q*H.z)*(w.z-1.))*k-dx-dy-w.z+1.,u.z);
 vec2 n=mix(m.xy,m.zw,u.y);return mix(n.x,n.y,u.x);}
vec3 light(vec3 c){float l=c.x+.3963377774*c.y+.2158037573*c.z,m=c.x-.1055613458*c.y-.0638541728*c.z,s=c.x-.0894841775*c.y-1.291485548*c.z;l*=l*l;m*=m*m;s*=s*s;
 return max(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s),0.);}
vec3 screen(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
/* light on its way across, as when a cloud leaves the sun */
float pass(vec2 s){return sin(s.x*1.5-s.y*1.1-T*.8+Z);}
/* one light for the whole piece, so it has a bright side and a side in the shade */
float sun(vec2 s){float a=1.9+.9*sin(T*.21+Z);return dot(s/K,vec2(cos(a),sin(a)));}
float hairs(vec2 s){return noise(vec3(s*vec2(3.,17.)+Z,T*.08))+.5*noise(vec3(s*vec2(8.,46.)+Z,T*.1));}
/* on the way from one colour to another it goes round by hue, and never through grey. Two that are far apart meet in a bright pink, as a sunset does. White only thins it out */
vec3 blend(vec3 a,vec3 b,float t){float h=atan(a.z,a.y),d=atan(b.z,b.y)-h,e=d-2.*PI*floor(d/2./PI+.5);float p=length(a.yz),q=length(b.yz),far;e=abs(e)>2.2?d:e;h+=t*e;far=min(abs(e),2.2)*t*(1.-t);
 return mix(mix(a,b,t),vec3(mix(a.x,b.x,t)+.09*far,(mix(p,q,t)+.025*far)*vec2(cos(h),sin(h))),smoothstep(.04,.075,min(p,q)));}
vec3 ramp(float t){t=clamp(t,0.,1.)*2.;vec3 c=t<1.?blend(C[0],C[1],t):blend(C[1],C[2],t-1.);c.yz*=1.2;return light(c);}
/* seven close colours, from the shade to the light, laid side by side as a painter does: softly in the shade, and crisply where the light catches. On a light page the shade is thin, and lets some of the page through */
vec3 airy(vec3 c){return vec3(c.x+max(.68-c.x,0.)*.5*(1.-D),c.yz);}
vec3 tone(float n){return n<3.?blend(C[0],C[1],n/3.):n<5.?blend(C[1],C[2],(n-3.)/2.):n<6.?C[2]:vec3(clamp(C[2].x+.07,.86,.94),C[2].yz*.7);}
vec3 paint(float v,float crisp){float q=clamp(v,0.,1.)*6.,n=min(floor(q),5.),w=mix(.5,crisp,smoothstep(.45,.95,v));return screen(light(airy(mix(tone(n),tone(n+1.),smoothstep(.5-w,.5+w,q-n)))));}
/* a finger moves it aside, and it goes out in vapour around words */
vec2 push(vec2 s){vec2 d=s-F.xy;return s+d*exp(-dot(d,d)*5.)*F.z;}
float room(vec2 s,float reach){float r=1.;for(int i=0;i<6;i++){vec2 d=abs(s-W[i].xy)-W[i].zw;r*=smoothstep(-.02,reach,length(max(d,0.))+min(max(d.x,d.y),0.));}return r;}
/* whatever moves it, it bends before it reaches the edge of its canvas */
vec2 inside(vec2 s){vec2 a=abs(s)/K,b=max(a-.84,0.);return sign(s)*K*(min(a,.84)+.15*(1.-exp(-b/.15)));}
`
  const steps=`float line(float d){return smoothstep(-.5,.5,d/max(fwidth(d),1e-4));}
uniform float turn;
float stroked(vec2 s,float a,float dry){return a*1.35-.17-(s.x/K.x*.5+.5)+.14*dry;}
float stroke(vec2 s,float a,float dry){return smoothstep(-.02,.1,stroked(s,a,dry));}
/* what a soft edge goes out in. Each layer is turned, or a grid would show */
float vapour(vec2 s){float p=0.,a=.27;mat2 turned=mat2(.8,.6,-.6,.8);s*=2.1;for(int i=0;i<5;i++){s=turned*s;p+=a*noise(vec3(s,Z+float(i)*3.+T*(.04+.02*float(i))));s*=2.1;a*=.52;}return p;}
`
  const all=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0,1);}`

  /* A shape is a sheet in space: P says where each bit of it is, and look gives its colour from
     deep to light, how thick it is, and which way the brush goes. It comes in two finishes. Thin
     material holds back more light the more of it you look through. Paint is solid and lit. */
  const shape=(P,look,place='p.xy',come='1.')=>{
    const form=head+`
out vec3 n;out vec2 w,s;flat out float k;uniform ivec2 N;
${P}
void main(){
  w=vec2(gl_VertexID%(N.x+1),gl_VertexID/(N.x+1))/vec2(N);k=float(gl_InstanceID);
  const float e=.004;vec3 p=P(w.x,w.y,k);n=cross(P(w.x+e,w.y,k)-p,P(w.x,w.y+e,k)-p);
  s=inside(push(${place}));gl_Position=vec4(s/K,-p.z*.3,1);
}`,from=head+steps+`
in vec3 n;in vec2 w,s;flat in float k;out vec4 O;uniform sampler2D X;uniform vec4 Q;
vec2 look(vec2 w,vec3 m,float k,out vec3 g){${look}}
float come(float k){return ${come};}
`
    return {thin:[form,from+`void main(){
  vec3 g,m=normalize(n);vec2 l=look(w,m,k,g);vec3 c=ramp(l.x+.17*pass(s));float d=l.y*mix(1.75,1.4,D)*mix(.2,1.,smoothstep(0.,.6,room(s,.42)))/max(abs(m.z),.09);
  O=vec4(D>.5?c*d:-log(max(c,.012))*d,d);
}`],paint:[form,from+`void main(){
  vec3 g,m=normalize(n);vec2 l=look(w,m,k,g);m*=m.z<0.?-1.:1.;
  float dry=noise(g)+.35*noise(g*vec3(2.1,2.1,2.7)+7.),lit=dot(m,vec3(-.42,.72,.55));
  O=vec4(.56+.42*sun(s)+.26*(l.x-.5)+.12*(lit-.5)+.17*dry,come(k),gl_FragCoord.z,1);
}`]}
  }

  const kinds={
    flower:{grid:[48,24],many:27,...shape(`
vec3 P(float u,float v,float i){
  float petals=M>0.?M:5.+floor(rnd(1.)*3.99),l=floor(i/petals),whorls=M>0.?2.:2.+floor(rnd(2.)*2.99),far=M>0.?l<1.?E[int(i)]:.35*A:A;
  if(l>=whorls)return vec3(0);
  float f=(mod(i,petals)+.5*mod(l,2.)+.4*(rnd(i+20.)-.5))*2.*PI/petals+Z+T*.05*(1.-.3*l);v=v*2.-1.;
  float L=(1.12-.2*l)*(.88+.24*rnd(i+50.))*(M>0.?l<1.?mix(.78,1.,far):.5:1.),x=1.-(1.-u)*abs(1.-u);
  float w=L*mix(.36,.54,rnd(4.))*sqrt(6./petals)*pow(x+.002,mix(.75,1.15,rnd(3.)))*pow(max(1.-pow(x,mix(3.2,5.5,rnd(7.))),0.),.6)*(1.+.13*noise(vec3(x*4.5,i*3.+sign(v)*1.3,Z)));
  float open=mix(M>0.&&l<1.?.7:.06,mix(.95,1.3,rnd(5.)),far)*(1.-.2*l)*(1.+.06*sin(T*.9+l))+.05*sin(T*.8+i*2.4),al=open*(.3+.95*x-.28*x*x*x)+.14*(rnd(i+80.)-.5);
  float r=L*x*sin(al)+.003,z=L*x*cos(al)*.85+v*v*w*.36*(1.-.5*x)+.035*x*x*sin(v*5.+i*2.+T*.7);
  vec2 d=vec2(cos(f),sin(f));vec3 p=vec3(d*r+vec2(-d.y,d.x)*w*v,z-.25);
  float t=mix(.6,1.1,rnd(6.)),c=sin(t),sn=cos(t);p=vec3(p.x,p.y*c+p.z*sn,p.z*c-p.y*sn);
  return p*.9*mix(.8,1.,A)+vec3(0,-.2*sn,l*.35+mod(i,petals)*.06);
}`,`w.x*=2.-w.x;float v=abs(w.y*2.-1.),vein=.5+.5*cos(w.y*44.+noise(vec3(w*vec2(3.,12.),k))*5.),rim=smoothstep(.06,0.,min(1.-v,(1.-w.x)*1.6));
 g=vec3(w.x*2.2,w.y*9.,k*3.);return vec2(w.x*1.04-.012*k+.34*(mod(k,2.)-.5),.125*(.72+.38*vein*vein*vein)*(.35+.65*smoothstep(0.,.4,w.x))*(1.-.35*w.x)*(1.+.8*rim));`,'p.xy','M>0.&&k<M?E[int(k)]:1.')},

    ring:{grid:[300,24],many:6,...shape(`
vec3 P(float u,float v,float i){
  float n=4.+floor(rnd(1.)*2.99);if(i>=n)return vec3(0);
  /* one stroke of the brush. When it closes, its start slips back under its end */
  float lap=.14*smoothstep(.94,1.,A),x=u*(A+lap),f=PI*.5-(x-lap)*2.*PI,t=T*.16,turns=1.+floor(rnd(2.)*1.99);v=v*2.-1.;vec2 d=vec2(cos(f),sin(f));
  float th=f*turns+i*PI/n+1.1*noise(vec3(d*.7+Z,t))+t*2.6,r=.7+.02*noise(vec3(d*.8+Z,t+5.)),a=min(x/.09,1.),z=min((A+lap-x)/.14,1.);
  float b=mix(.1,.16,rnd(3.))*(1.+.35*noise(vec3(d*.8+Z,t+8.)))*sqrt(a*(2.-a))*pow(max(z*(2.-z),0.),.7);
  return vec3(d*(r+v*b*cos(th)),v*b*sin(th)+i*.03+x*.4);
}`,`float lap=.14*smoothstep(.94,1.,A),f=(w.x*(A+lap)-lap)*2.*PI;g=vec3(cos(f+T*.1)*2.2,sin(f+T*.1)*2.2,w.y*3.6+k*9.);return vec2(.5+.5*sin(f+k*1.2+Z),.11*(1.-.7*w.y));`)},

    ribbon:{grid:[260,80],many:3,...shape(`
vec3 P(float u,float v,float i){
  float n=1.+floor(rnd(1.)*2.99);if(i>=n)return vec3(0);
  float g=max(RATIO,1./RATIO),s=u*A*max(g,2.4)*1.15,t=T*.2,z=Z+i*7.,far=(i-.5*(n-1.));v=v*2.-1.;
  float y=1.25*noise(vec3(s*.85-t*.7,Z,t*.4))+far*(.2+.5*noise(vec3(s*.9-t*.8,z+4.,t*.5)));
  float th=rnd(i+3.)*3.+s*mix(1.7,2.6,rnd(5.))+2.2*noise(vec3(s*.6-t*.5,z+9.,t*.5))-t*.8;
  float b=mix(.2,.36,rnd(4.))*smoothstep(0.,.3,A)*(1.+.7*noise(vec3(s*.8-t*.5,z+20.,t*.6)))*smoothstep(0.,.3,u)*smoothstep(1.,.7,u);
  float r=v*b,q=v*mix(1.5,3.6,rnd(2.))+s*1.7+4.*noise(vec3(s*.7-t*.7,v*.5,z+t*.6)),f=b*(.12+.22*noise(vec3(s*.9-t*.6,z+30.,t)))*sin(q);
  return vec3((u*A*2.-1.)*g*.97+.1*r*sin(th),.98*tanh((y+r*cos(th)+f)*1.05),r*sin(th)+b*.32*cos(q)+far);
}`,`float h=smoothstep(.02,0.,min(w.y,1.-w.y));g=vec3(w.x*A*max(RATIO,1./RATIO)*2.2-T*.16,w.y*9.,k*5.+T*.05);return vec2(w.y*.65+.35*w.x+.14*m.y-.2*k*(w.x-.3),.115*(1.+1.2*h)*smoothstep(0.,.06,w.x)*smoothstep(1.,.94,w.x));`,'(RATIO<1.?vec2(-p.y,p.x):p.xy)')},

    leaves:{soft:.09,grid:[24,12],many:32,...shape(`
float far(){return max(RATIO,1./RATIO);}
vec2 stem(float t){float q=rnd(1.)*6.28;
 return vec2(mix(.1-far(),far()-.5,t),(M>0.?.2:1.)*(mix(-.3,.3,t)*(rnd(2.)<.5?-1.:1.)+.4*(sin(t*2.4+q)-sin(1.2+q)))+.03*t*sin(T*.55+t*2.));}
/* as many leaves as there are steps to count, and each one opens as the stem gets to it */
vec3 P(float u,float v,float i){
  float n=M>0.?M:floor(mix(11.,29.,rnd(3.))),tip=.97*A;if(i>n)return vec3(0);v=v*2.-1.;
  if(i<.5){float x=u*tip;vec2 c=stem(x),d=normalize(stem(x+.01)-c);return vec3(c+vec2(-d.y,d.x)*v*mix(.014,.004,u),sqrt(max(0.,1.-v*v))*.012);}
  float grown=M>0.?clamp((A-i/n)*n+1.,0.,1.)*E[int(i)-1]:clamp((A-i/n+.03)/.17,0.,1.),t=min(.97*i/n,tip),side=(mod(i,2.)*2.-1.)*smoothstep(0.,.05,tip-t+.02);grown*=2.-grown;
  vec2 c=stem(t),d=normalize(stem(t+.01)-c),mid=c+.3*side*vec2(-d.y,d.x)+.2*d;grown*=smoothstep(.1,.75,room(RATIO<1.?vec2(-mid.y,mid.x):mid,.42));
  float L=(M>0.?.42+.05*rnd(i+20.):(.3+.16*sin(PI*min(t*1.05,1.)))*(.78+.5*rnd(i+20.)))*mix(1.35,.95,smoothstep(8.,30.,n))*(1.+.5*smoothstep(.15,.4,(2.*far()-.6)/n))*grown;
  float an=side*(M>0.?1.2:.95-.35*t+.4*(rnd(i+50.)-.5))*mix(.4,1.,grown)+.09*sin(T*1.1+t*4.+i*.4)+.05*sin(T*1.9+i*1.7);
  vec2 f=mat2(cos(an),sin(an),-sin(an),cos(an))*d,g=vec2(-f.y,f.x);
  float w=L*mix(.17,.33,rnd(4.))*pow(sin(PI*pow(clamp(u,0.,1.),mix(.62,.95,rnd(5.)))*.99),.9),tw=(rnd(i+80.)-.5)*1.9+.25*sin(T*.9+i),b=.3*(rnd(i+110.)-.5);
  return vec3(c+f*L*u+g*(w*v*cos(tw)+b*u*u*L*2.),w*v*sin(tw)+abs(v)*w*.5);
}`,`g=vec3(w.x*2.,w.y*5.,k*3.);if(k<.5)return vec2(.05,.5);float v=w.y*2.-1.,x=abs(v),vein=pow(.5+.5*cos((w.x*9.-x*2.6)*2.*PI),10.);
 return vec2(.12+(M>0.?.18:.36*rnd(k+140.))+.34*mod(k,2.)+.2*w.x,.22*(1.+.35*vein+1.2*smoothstep(.07,0.,x))*(v>0.?1.:.72));`,'(RATIO<1.?vec2(-p.y,p.x):p.xy)')}
  }

  kinds.cloud={mode:1};kinds.sky={mode:2}

  /* Cel: the painting's light, carried by the wind and then cut into flat colours. */
  const cel=[all,head+steps+`
uniform sampler2D X;uniform vec4 Q;uniform vec2 span;uniform float mode;out vec4 O;
vec2 at(vec2 s){vec2 k=s/K;float q=Q.x/Q.y;
 if(mode>.5){k*=q>RATIO?vec2(1.,q/RATIO):vec2(RATIO/q,1.);k/=mode>1.5?1.2:.96;return k*.5+vec2(.5,mode>1.5?.64:.5);}
 float zoom=mix(.62,1.,rnd(1.));return .5+(vec2(rnd(2.),rnd(3.))-.5)*(1.-zoom)+k*.5*zoom*(q>RATIO?vec2(RATIO/q,1.):vec2(1.,q/RATIO));}
vec4 see(vec2 u){float k=max(log2(Q.y/R.y),0.);if(mode<.5)return textureLod(X,u,k);if(any(greaterThan(abs(u-.5),vec2(.499))))return vec4(0);
 vec2 m=2./Q.xy;return textureLod(X,(clamp(u,m,1.-m)+Q.zw)/vec2(2,3),k)*smoothstep(.5,.4,abs(u.x-.5));}
/* how deep inside the cloud this is: its outline seen from far off */
float deep(vec2 u){vec2 m=6./Q.xy;float a=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.)*.13,t=float(i)*2.4;vec2 q=u+r*vec2(cos(t),sin(t)*RATIO);if(all(lessThan(abs(q-.5),vec2(.499))))a+=textureLod(X,(clamp(q,m,1.-m)+Q.zw)/vec2(2,3),4.).a;}return a/12.;}
void main(){
  vec2 s=(gl_FragCoord.xy/R*2.-1.)*K,to=s-F.xy,b=K;s-=to*.45*exp(-dot(to,to)*4.)*F.z;
  /* two copies of the picture, each carried a little way by the wind, one taking over from the other */
  vec2 f=vec2(.55,.0)+1.5*vec2(noise(vec3(s*1.1+Z,T*.03)),noise(vec3(s*1.1+Z+9.,T*.03)))+.7*vec2(noise(vec3(s*3.+Z,T*.05)),noise(vec3(s*3.+Z+9.,T*.05)));
  float t=T*.11+.25*noise(vec3(s*.8,Z)),p0=fract(t),p1=fract(t+.5),k=smoothstep(.12,.88,abs(2.*p0-1.));
  vec2 u=at(s-f*.3*(p0-.5)),u2=at(s-f*.3*(p1-.5));vec4 x=mix(see(u),see(u2),k);float low=at(s).y;
  float dry=hairs(s),sun=.16*pass(s)+.22*F.z*exp(-dot(to,to)*5.),v=x.r/max(x.a,.02);
  /* a crisp top, and a foot that goes out in vapour */
  float puff=vapour(s+.12*f),foot=mode>.5?smoothstep(.68,.42,low+.2*puff):0.;float cloud=smoothstep(.12,.4,x.a-.05*dry),al=1.;
  if(foot>0.)cloud=mix(cloud,smoothstep(.2,1.,mix(deep(u+.06*puff),deep(u2+.06*puff),k)+puff),foot);
  if(mode!=1.){
    float mid=.3*noise(vec3(s.x*.55,Z,T*.03)),tall=mix(.6,.85,rnd(4.))*(1.+.4*noise(vec3(s.x*.8,Z+5.,T*.03)));
    vec2 rim=smoothstep(.62,1.,abs(s/b));
    al=smoothstep(.02,.62,1.-length(vec2(s.x/b.x-.1*noise(vec3(s.y*1.7,Z+3.,T*.03)),(s.y/b.y-mid)/tall)*vec2(1.2,1.))-max(rim.x,rim.y)+.3*noise(vec3(s*vec2(1.1,1.7),Z+T*.02))+puff);
  }
  if(mode<.5)v=(dot(x.rgb,vec3(.3,.59,.11))-span.x)/(span.y-span.x)+.5*sun+.03*dry;
  else{
    float sky=mix(.95,.14,smoothstep(-.4,.75,s.y/b.y+.16*noise(vec3(s*vec2(.8,2.6),Z))))+sun*.5;
    v=mix(mode>1.5?sky:0.,.04+.96*pow(clamp(v,0.,1.),mix(.72,.85,D))+sun,mode>1.5?cloud:1.)+.02*dry;
    al*=mode>1.5?max(cloud,smoothstep(.22,.5,low+.3*puff)):cloud;
  }
  /* where it thins out it takes after the page */
  vec3 c=paint(v+(1.-al)*mix(.12,-v,D),.18);
  al*=smoothstep(-.02,.16,stroked(s,min(A,turn),.6*dry))*(W[0].z>0.?smoothstep(.1,.7,room(s,.55)+puff):1.);
  O=vec4(c,1)*al;
}`]

  /* Paint keeps its edge where the light catches it, and loses it in the shade, inside and out. */
  const melt=[all,head+steps+`uniform sampler2D X;uniform vec2 part;uniform float r;out vec4 O;
void main(){vec2 u=gl_FragCoord.xy/R,s=(u*2.-1.)*K;vec4 x=texture(X,u*part),far=vec4(0);
 float lod=log2(max(.16*r*min(R.x,R.y),1.));
 for(int i=0;i<20;i++){float a=float(i)*2.4;far+=textureLod(X,clamp(u+r*sqrt((float(i)+.5)/20.)*vec2(cos(a),sin(a))/K*.5,0.,1.)*part,lod);}far/=20.;
 float puff=vapour(s),body=far.r/max(far.a,.02),shade=smoothstep(.72,.3,body+.35*puff)*smoothstep(.05,.22,far.a);
 float al=mix(x.a,smoothstep(.12,.72,far.a+.9*puff)*smoothstep(.06,.3,far.a),shade),v=mix(body,x.r/max(x.a,.01),x.a*(.85-.5*shade))+.25*puff-1.6*x.a*max(x.b/max(x.a,.01)-far.b/max(far.a,.02),0.);
 al*=mix(mix(.3,.42,D),1.,mix(far.g/max(far.a,.02),x.g/max(x.a,.01),x.a));
 if(W[0].z>0.)al*=smoothstep(.1,.7,room(s,.36)+puff);
 float new=turn>=1.?1.:stroke(s,turn,hairs(s));O=vec4(paint(v+(1.-al)*mix(.12,-v,D),.34),1)*al*new;}`]

  /* On a light page it is ink, and white goes clear. On a dark one it is light, and black goes clear. */
  const settle=[all,head+steps+`uniform sampler2D X;uniform vec2 part;out vec4 O;
void main(){vec2 s=(gl_FragCoord.xy/R*2.-1.)*K;float new=stroke(s,turn,hairs(s));vec4 x=texture(X,gl_FragCoord.xy/R*part);if(turn>=1.)new=1.;
 /* deep, but never so deep that it loses its colour, and faint light turns warmer or cooler before it goes */
 float most=max(x.r,max(x.g,x.b));vec3 v=x.rgb*2.3*(1.-exp(-most/2.3))/max(most,1e-3);vec3 q=x.rgb/max(most,1e-3);
 float faint=D*exp(-most*1.6);v*=pow(max(q,.001),vec3(.7*faint));v.g*=1.-.5*faint*clamp(min(q.r,q.g)-q.b,0.,1.);
 vec3 c=screen(D>.5?1.-exp(-v*mix(vec3(dot(v,vec3(.33)))/max(v,.05),vec3(1),.86)*1.9):exp(-v))+hash(vec3(gl_FragCoord.xy,1.)).x*.0018;
 float al=clamp(D>.5?max(c.r,max(c.g,c.b)):1.-min(c.r,min(c.g,c.b)),0.,1.);O=vec4(D>.5?c:max(c-1.+al,0.),al)*new;}`]
  let progs=new Map,pics=new Map,grids=new Map,film
  /* Made in the background where the browser can, so the page never waits for one. */
  const prog=p=>{
    if(progs.has(p))return progs.get(p)
    const o=gl.createProgram(),made=p.map((src,i)=>{const s=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(o,s);return s})
    gl.linkProgram(o);o.wrong=()=>gl.getProgramParameter(o,gl.LINK_STATUS)?0:made.map(s=>gl.getShaderInfoLog(s)).join('');progs.set(p,o);return o
  }
  const made=p=>{
    const later=gl.getExtension('KHR_parallel_shader_compile'),k=kinds[p.kind],all=(k.mode?[cel]:p.thin?[k.thin,settle]:[k.paint,melt]).map(prog)
    if(later&&!all.every(o=>gl.getProgramParameter(o,later.COMPLETION_STATUS_KHR)))return false
    for(const o of all)if(o.wrong){const w=o.wrong();if(w)console.error(w);o.wrong=null}
    return true
  }
  const texture=(min,wrap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [['MIN_FILTER',min],['MAG_FILTER',gl.LINEAR],['WRAP_S',wrap],['WRAP_T',wrap]])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v);return t}
  function setup(){
    gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')
    gl.bindVertexArray(gl.createVertexArray());film={t:texture(gl.LINEAR,gl.CLAMP_TO_EDGE),f:gl.createFramebuffer(),soft:gl.createFramebuffer(),b:gl.createRenderbuffer(),z:gl.createRenderbuffer(),n:Math.min(4,...gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).slice(0,1))}
  }
  const use=(p,o,w,h)=>{
    const g=prog(p),u=n=>gl.getUniformLocation(g,n);gl.useProgram(g);gl.viewport(0,0,w,h)
    gl.uniform2f(u('R'),w,h);for(const [k,v] of Object.entries({M:o.each?.length||0,S:o.seed,Z:o.seed*.61803%1*40,T:o.time,A:o.amount,D:+o.dark,turn:o.turn??1}))gl.uniform1f(u(k),v)
    gl.uniform1fv(u('E'),(o.each||[]).concat(Array(32).fill(0)).slice(0,32))
    gl.uniform3fv(u('C'),o.colors.flat());gl.uniform3fv(u('F'),o.finger||[9,9,0]);gl.uniform4fv(u('W'),(o.words||[]).concat(Array(6).fill([99,99,0,0])).slice(0,6).flat());return u
  }
  function mesh([x,y]){
    const k=x+'.'+y;if(!grids.has(k)){const d=[],q=x+1;for(let j=0;j<y;j++)for(let i=0;i<x;i++){const n=j*q+i;d.push(n,n+1,n+q,n+q,n+1,n+q+1)}const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(d),gl.STATIC_DRAW);grids.set(k,b)}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,grids.get(k))
  }
  function source(img,own){
    if(!pics.has(img)){
      const t=texture(gl.LINEAR_MIPMAP_LINEAR,own?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D)
      /* from the deepest shade in it to the brightest light */
      let span=[0,1];if(own){const c=Object.assign(document.createElement('canvas'),{width:32,height:32}).getContext('2d');c.drawImage(img,0,0,32,32);const d=c.getImageData(0,0,32,32).data,l=[...Array(1024)].map((_,i)=>(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255).sort((a,b)=>a-b);span=[l[30],Math.max(l[1000],l[30]+.1)]}
      pics.set(img,{t,span,w:img.naturalWidth||img.width,h:img.naturalHeight||img.height})
    }
    return pics.get(img)
  }
  /* Draws one in the corner of the shared sheet, for w by h pixels but finer, and says how big it came out.
     The sheet and the film behind it only ever grow, so nothing is built again from one frame to the next. */
  function draw(kind,o,w,h,fine){
    const k=kinds[kind],W=Math.round(w*fine),H=Math.round(h*fine);if(!film)setup()
    if(k.mode){w=W;h=H}
    if(sheet.width<w)sheet.width=w;if(sheet.height<h)sheet.height=h
    const clean=(w,h)=>{gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.SCISSOR_TEST)}
    gl.disable(gl.BLEND)
    if(k.mode){
      const p=source(o.img||clouds(),o.img),cell=Math.floor((o.seed*.7548776662%1)*6)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);clean(w,h)
      const u=use(cel,o,w,h);gl.bindTexture(gl.TEXTURE_2D,p.t)
      gl.uniform4f(u('Q'),...(o.img?[p.w,p.h,0,0]:[p.w/2,p.h/3,cell%2,cell>>1]));gl.uniform1f(u('mode'),o.img?0:k.mode);gl.uniform2f(u('span'),...p.span);gl.drawArrays(gl.TRIANGLES,0,3)
    }else{
      gl.bindTexture(gl.TEXTURE_2D,film.t);gl.bindFramebuffer(gl.FRAMEBUFFER,film.f)
      if(!(film.w>=W&&film.h>=H)){
        const w=film.w=Math.max(W,film.w||0),h=film.h=Math.max(H,film.h||0)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,film.t,0)
        gl.bindFramebuffer(gl.FRAMEBUFFER,film.soft);gl.bindRenderbuffer(gl.RENDERBUFFER,film.b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,film.n,gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,film.b)
        gl.bindRenderbuffer(gl.RENDERBUFFER,film.z);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,film.n,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,film.z)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,film.soft);clean(film.w,film.h)
      const u=use(o.thin?k.thin:k.paint,o,W,H),how=o.thin?gl.BLEND:gl.DEPTH_TEST;gl.uniform2i(u('N'),...k.grid);mesh(k.grid);gl.bindTexture(gl.TEXTURE_2D,null)
      gl.enable(how);gl.blendFunc(gl.ONE,gl.ONE);gl.drawElementsInstanced(gl.TRIANGLES,k.grid[0]*k.grid[1]*6,gl.UNSIGNED_SHORT,0,k.many);gl.disable(how)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,film.soft);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,film.f);gl.blitFramebuffer(0,0,film.w,film.h,0,0,film.w,film.h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);clean(w,h);const v=use(o.thin?settle:melt,o,w,h);gl.uniform2f(v('part'),W/film.w,H/film.h);gl.uniform1f(v('r'),(k.soft||.2)*(o.each?.5:1));gl.bindTexture(gl.TEXTURE_2D,film.t)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.thin?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);if(!o.thin)gl.generateMipmap(gl.TEXTURE_2D);gl.drawArrays(gl.TRIANGLES,0,3)
    }
    return [w,h]
  }
  const copy=(g,[w,h],over)=>{g.globalCompositeOperation=over?'source-over':'copy';g.imageSmoothingQuality='high';g.drawImage(sheet,0,sheet.height-h,w,h,0,0,g.canvas.width,g.canvas.height)}
  function render(kind,o,w,h,fine=2){const c=document.createElement('canvas');c.width=w;c.height=h;copy(c.getContext('2d'),draw(kind,o,w,h,fine));return c}
  const oklab=([r,g,b])=>{[r,g,b]=[r,g,b].map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
  const dot=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const rgb=css=>{dot.clearRect(0,0,1,1);dot.fillStyle=css;dot.fillRect(0,0,1,1);return [...dot.getImageData(0,0,1,1).data]}

  /* ---- the page it is on ---- */
  const style=document.createElement('style'),warm='(mod(230 - h,360) - 135)',tone=(l,c,h)=>`oklch(from var(--accent,#5f7fd4) ${l} min(${c},c*1.3) calc(h + ${h}))`
  style.textContent=[1,2,3].map(i=>`@property --piece-${i}{syntax:"<color>";inherits:true;initial-value:#8080d0}`).join('')+
    `:where([data-piece]){display:block;width:100%;aspect-ratio:3/2;--piece-1:${tone('.49','.11','clamp(-30,mod(455 - h,360) - 180,30)')};--piece-2:${tone('.67','.118',`clamp(-18,${warm}*.25,44)`)};--piece-3:${tone('.87','.088',`clamp(-60,${warm}*.62,115)`)}}`
  document.head.prepend(style)

  const live=new Map,pictures=new Map;let at=scrollY,turning=0,asked
  const load=src=>{let i=pictures.get(src);if(!i){i=new Image;i.crossOrigin='anonymous';i.src=src;pictures.set(src,i);i.decode().then(()=>{i.here=1;wake()},()=>{i.wrong=1;wake()})}return i}
  /* the clouds are a file of their own, fetched the first time one is needed */
  const clouds=()=>{
    if(window.PiecesClouds)return load(window.PiecesClouds)
    if(!asked){asked=document.createElement('script');asked.src=new URL('clouds.js',here);asked.onload=wake;document.head.append(asked)}
  }
  function look(p){
    const el=p.el,css=getComputedStyle(el),was=p.is
    p.kind=kinds[el.dataset.piece]?el.dataset.piece:'ring';p.seed=+(el.dataset.seed||1);p.thin='thin' in el.dataset;p.is=[p.kind,p.seed,p.thin]+''
    if(was&&was!==p.is)p.amount=p.speed=p.born=0
    let e=el,c;do{e=e.parentElement;c=e&&rgb(getComputedStyle(e).backgroundColor)}while(e&&c[3]<128);p.dark=c?oklab(c)[0]<.6:css.colorScheme==='dark'
    const v=el.getAttribute('aria-valuenow'),lo=+(el.getAttribute('aria-valuemin')||0),hi=+(el.getAttribute('aria-valuemax')||100);p.goal=v==null?1:Math.min(1,Math.max(0,(v-lo)/(hi-lo)));p.busy=el.ariaBusy==='true'
    p.steps=el.dataset.steps?.slice(0,31);if(p.steps==null)p.each=null;else if(p.each?.length!==p.steps.length)p.each=[...p.steps].map(Number)
    if(v==null&&!el.hasAttribute('aria-label'))el.setAttribute('aria-hidden','true')
    /* other colours or another picture are painted over the last ones, one coat at a time. A small change is only followed */
    const goals=[1,2,3].map(i=>oklab(rgb(css.getPropertyValue('--piece-'+i)))),src=el.dataset.picture,own=src&&load(src),img=!own||own.wrong?null:own.here?own:p.img
    const jump=p.goals&&(img!==p.img||goals.some((c,i)=>Math.hypot(...c.map((v,j)=>v-p.goals[i][j]))>.12))
    if(!jump||!p.old){
      if(jump&&p.born>.3){p.old={colors:p.colors,img:p.img};p.turn=0}
      if(jump||!p.goals)p.colors=goals.map(c=>[...c])
      p.goals=goals;p.img=img
    }
    p.wait=!!kinds[p.kind].mode&&!p.img&&(own&&!own.wrong||!clouds()?.here)
    p.float=css.float!=='none';p.over=/absolute|fixed/.test(css.position)||/grid/.test(getComputedStyle(el.parentElement).display);if(p.over)p.at=0;p.stale=false
  }
  /* words lying over it, as boxes in its own measure. A ring has room for them already */
  function words(p,box){
    p.words=[];if(!p.over||p.kind==='ring')return
    const r=document.createRange(),k=Math.min(box.width,box.height)/2,x0=box.left+box.width/2,y0=box.top+box.height/2
    for(const n of p.el.parentElement.querySelectorAll('*')){
      if(p.words.length>5)break
      if(n===p.el||![...n.childNodes].some(t=>t.nodeType===3&&t.data.trim())&&!/^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(n.tagName))continue
      r.selectNodeContents(n);const b=/^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(n.tagName)?n.getBoundingClientRect():r.getBoundingClientRect()
      if(b.width&&b.right>box.left&&b.left<box.right&&b.bottom>box.top&&b.top<box.bottom)p.words.push([((b.left+b.right)/2-x0)/k,-((b.top+b.bottom)/2-y0)/k,b.width/2/k,b.height/2/k])
    }
  }
  let budget=3.6e6
  function show(p){
    const box=p.el.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),W=p.el.clientWidth,H=p.el.clientHeight;if(!W||!H||gl.isContextLost())return
    const k=Math.min(d,Math.sqrt(budget/1.6/(W*H))),w=Math.round(W*k),h=Math.round(H*k),c=p.el
    if(p.at!==W+' '+H){p.at=W+' '+H;p.shaped=0;words(p,box)}
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    const g=p.g??=c.getContext('2d'),fine=Math.min(2,Math.max(1,Math.sqrt(budget/(w*h)))),put=(o,over)=>copy(g,draw(p.kind,o,w,h,fine),over);g.globalAlpha=Math.min(1,p.born*1.4)
    if(p.old){put({...p,...p.old,turn:1});put({...p,turn:p.turn*(2-p.turn)},1)}else put({...p,turn:1})
    if(p.float&&!p.shaped&&p.amount>p.goal-.01){p.shaped=1;const m=document.createElement('canvas');m.width=W;m.height=H;m.getContext('2d').drawImage(c,0,0,W,H);c.style.shapeOutside=`url(${m.toDataURL()})`;c.style.shapeImageThreshold=.2}
  }
  /* everything eases: nothing here jumps, not even a change of colour */
  function step(p,dt){
    const e=r=>1-Math.exp(-dt*r),still=calm.matches
    p.speed+=(11*(p.goal-p.amount)-6.6*p.speed)*dt;p.amount=Math.min(1,Math.max(0,p.amount+p.speed*dt));if(Math.abs(p.goal-p.amount)<.004&&Math.abs(p.speed)<.02){p.amount=p.goal;p.speed=0}p.born=Math.min(1,p.born+dt*1.1)
    p.colors.forEach((c,i)=>c.forEach((v,j)=>c[j]+=(p.goals[i][j]-v)*e(5)))
    p.blow*=Math.exp(-dt*1.7);p.haste+=((p.busy?2.4:0)-p.haste)*e(3);p.time+=dt*(1+p.blow+p.haste+Math.abs(p.speed)*1.5)
    if(p.old&&(p.turn+=dt*.8)>=1){p.old=null;p.stale=true}
    p.each?.forEach((v,i)=>p.each[i]+=(p.steps[i]-v)*e(4.5))
    const f=p.finger,t=p.touch;f[2]+=((t?1:0)-f[2])*e(t?7:2.5);if(t){f[0]+=(t[0]-f[0])*e(9);f[1]+=(t[1]-f[1])*e(9)}
    if(still){p.amount=p.goal;p.speed=0;p.born=1;p.colors=p.goals.map(c=>[...c]);p.time=6;p.old=null;f[2]=0;if(p.each)p.each=[...p.steps].map(Number)}
  }
  let on=0,last=0,took=16,settled=0
  function frame(now){
    let more=false
    const seen=[...live.values()].filter(p=>p.seen),dt=last?Math.min((now-last)/1000,.05):.016
    if(last&&now>last&&now>settled){took+=(Math.min(now-last,100)-took)*.05;if(took>26&&budget>5e5){budget*=.7;took=16}}
    last=now;for(const p of seen){p.stale||=now<turning;if(p.stale)look(p);const able=made(p);if(p.wait)continue;if(able){step(p,dt);show(p)}else{more=true;settled=now+2500}}
    if(seen.length&&(more||!calm.matches))requestAnimationFrame(frame);else on=last=0
  }
  const gust=(p,n)=>p.blow=Math.min(6,p.blow+n)
  const wake=()=>{for(const p of live.values())p.stale=true;if(!on){on=1;requestAnimationFrame(frame)}}
  const sight=new IntersectionObserver(l=>{for(const e of l){const p=live.get(e.target);if(p)p.seen=e.isIntersecting}wake()},{rootMargin:'80px'})
  const size=new ResizeObserver(wake)
  function find(){
    for(const el of document.querySelectorAll('canvas[data-piece]'))if(!live.has(el)){live.set(el,{el,amount:0,speed:0,born:0,blow:0,haste:0,time:Math.random()*40,finger:[0,0,0],words:[],stale:true});sight.observe(el);size.observe(el)}
    for(const el of live.keys())if(!el.isConnected){live.delete(el);sight.unobserve(el);size.unobserve(el)}
    wake()
  }
  if(gl){
    sheet.addEventListener('webglcontextlost',e=>e.preventDefault());sheet.addEventListener('webglcontextrestored',()=>{progs=new Map;pics=new Map;grids=new Map;film=null;wake()})
    const point=e=>{for(const p of live.values())if(p.seen){const b=p.el.getBoundingClientRect(),k=Math.min(b.width,b.height)/2,x=(e.clientX-b.left-b.width/2)/k,y=-(e.clientY-b.top-b.height/2)/k,inside=Math.abs(x)<b.width/2/k+.2&&Math.abs(y)<b.height/2/k+.2
      if(inside&&!p.touch&&p.finger[2]<.05){p.finger[0]=x;p.finger[1]=y}p.touch=inside?[x,y]:null}}
    const away=()=>{for(const p of live.values())p.touch=null}
    addEventListener('pointermove',point,{passive:true});addEventListener('pointerdown',e=>{point(e);for(const p of live.values())if(p.touch)gust(p,2.5)},{passive:true})
    addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')away()});addEventListener('pointercancel',away);document.documentElement.addEventListener('pointerleave',away)
    addEventListener('scroll',()=>{for(const p of live.values())gust(p,Math.abs(scrollY-at)*.012);at=scrollY},{passive:true})
    new MutationObserver(l=>{l.some(m=>m.type==='childList')?find():wake()}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','data-theme','data-palette','data-piece','data-seed','data-thin','data-steps','data-picture','aria-valuenow','aria-valuemax','aria-busy']})
    /* colours that are on their way somewhere */
    addEventListener('transitionrun',e=>{if(/^--|^background/.test(e.propertyName)){turning=performance.now()+1200;wake()}})
    matchMedia('(prefers-color-scheme:dark)').addEventListener('change',wake);calm.addEventListener('change',wake)
    document.readyState==='loading'?addEventListener('DOMContentLoaded',find):find();document.fonts.ready.then(wake)
  }
  /* The one on the page as a picture of any size, on clear ground. */
  function picture(el,w=1600,h=Math.round(w*el.clientHeight/el.clientWidth)){
    const p=live.get(el);return render(p.kind,{...p,turn:1,words:[],finger:null},w,h,Math.max(1,Math.min(2,Math.sqrt(9e6/(w*h)))))
  }
  return {kinds:Object.keys(kinds),picture,stir:(el,n=1.5)=>live.has(el)&&gust(live.get(el),n),render,oklab,get ready(){return new Promise(r=>{const f=()=>clouds()?.here?r():setTimeout(f,50);f()})}}
})()
