# Scroll-light engine and star river (reference code from the design boards)

Source of truth for the build. Taken from the approved Home board (round 5). The Platform board uses the same engine with its own stops.

## How it works
- One sticky layer `.atmo` (position:sticky; top:0; height:100vh; margin-bottom:-100vh) is the first child of the page wrapper. The wrapper uses overflow:clip, never overflow:hidden (hidden breaks sticky).
- Sections have no background. Each section declares a sky (three colours: top, middle, bottom) and two lights (colour, alpha, x%, y%, width%, height%).
- On scroll, the engine finds the two sections around the viewport centre, blends between them with smootherstep, in OKLab colour space, and glides toward the target (exponential smoothing, tau 260 ms). The last section is reached when the page bottom is reached.
- Lights never go fully dark between sections (lift 0.82 to 1).
- Glows use a long eased falloff (9 stops) so there is no visible edge.
- A `.breath` child adds a very slow composited drift (18 s), disabled for reduced motion.
- rAF runs only while values are moving.

## Stops used
Home: hero (sky blue, dusk light, gold rising at bottom .16), manifesto (gold horizon .19 at bottom), question (soft gold centre, faint violet), doors (amber left under Studios, dusk right under Platform; hover a door boosts its light), footer (gold).
Platform: hero (sky blue), Lantern room (orange #E8964F glow around the screen), Vision Map (blue-violet #9296DA with low gold rising), close (gold-orange #E4A248, warmest point).
Studios: same engine; stops to be set in the build (warm amber from the video, then library, ISRAEL, close in gold).

## Engine (JavaScript)
```js
(function(){
  var atmo=document.querySelector('.atmo');if(!atmo)return;
  var breath=atmo.querySelector('.breath');
  // Each section declares its sky and two lights. Colours are blended in OKLab so orange to violet never passes through grey.
  var S=[
    {el:'.h-hero', sky:['#14203F','#0A1122','#07090F'], g1:['#9FB3C8',.08,50,70,60,40], g2:['#D4AF37',.16,50,100,62,45]},
    {el:'.h-man',  sky:['#07080F','#08080F','#0B0A0B'], g1:['#D4AF37',.19,50,94,66,42], g2:['#E0B85C',.05,50,60,50,40]},
    {el:'.h-q',    sky:['#0B0A10','#0C0A10','#0B0A0E'], g1:['#D4AF37',.11,50,50,52,52], g2:['#9296DA',.07,18,85,45,40]},
    {el:'.h-doors',sky:['#0A0B13','#090B13','#080A10'], g1:['#E0B85C',.20,24,72,50,75], g2:['#9FB3C8',.19,76,72,50,75]},
    {el:'.h-foot', sky:['#0A090E','#0C0A09','#0E0A06'], g1:['#D4AF37',.18,50,100,70,70], g2:['#E4A248',.06,50,60,60,40]}
  ];
  function hex(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
  function lin(c){c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)}
  function gam(c){c=c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055;return Math.max(0,Math.min(255,Math.round(c*255)))}
  function toLab(h){var c=hex(h),r=lin(c[0]),g=lin(c[1]),b=lin(c[2]);
    var l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
    return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
  function toRgb(L){var l=Math.pow(L[0]+.3963377774*L[1]+.2158037573*L[2],3),m=Math.pow(L[0]-.1055613458*L[1]-.0638541728*L[2],3),s=Math.pow(L[0]-.0894841775*L[1]-1.291485548*L[2],3);
    return gam(4.0767416621*l-3.3077115913*m+.2309699292*s)+','+gam(-1.2684380046*l+2.6097574011*m-.3413193965*s)+','+gam(-.0041960863*l-.7034186147*m+1.707614701*s)}
  // flatten every stop to one numeric vector: 3 sky colours (9) + two lights (2 x 8)
  function vec(s){var v=[];s.sky.forEach(function(h){v.push.apply(v,toLab(h))});[s.g1,s.g2].forEach(function(g){v.push.apply(v,toLab(g[0]));v.push(g[1],g[2],g[3],g[4],g[5])});return v}
  S.forEach(function(s){s.node=document.querySelector(s.el);s.v=vec(s)});
  var N=S[0].v.length,cur=S[0].v.slice(),tgt=S[0].v.slice(),lift=1,liftT=1;
  // eased falloff: many stops along a smooth curve, so the glow has no visible edge or banding
  var FALL=[[0,1],[12,.86],[24,.66],[36,.46],[48,.29],[60,.15],[72,.06],[84,.015],[100,0]];
  function glow(o,a){var c=toRgb([cur[o],cur[o+1],cur[o+2]]),al=cur[o+3]*a;
    return 'radial-gradient('+cur[o+6].toFixed(1)+'% '+cur[o+7].toFixed(1)+'% at '+cur[o+4].toFixed(1)+'% '+cur[o+5].toFixed(1)+'%,'+
      FALL.map(function(f){return 'rgba('+c+','+(al*f[1]).toFixed(4)+') '+f[0]+'%'}).join(',')+')'}
  function paint(){
    var sky='linear-gradient(180deg,rgb('+toRgb(cur.slice(0,3))+') 0%,rgb('+toRgb(cur.slice(3,6))+') 55%,rgb('+toRgb(cur.slice(6,9))+') 100%)';
    atmo.style.backgroundImage=glow(9,lift)+','+glow(17,1)+','+sky;
    if(breath)breath.style.setProperty('--bc',toRgb(cur.slice(9,12)));
  }
  function target(){
    var vh=innerHeight,mid=vh/2,n=S.length;
    var cs=S.map(function(s,k){var r=s.node.getBoundingClientRect(),c=r.top+r.height/2;if(k===n-1)c=Math.min(c,r.bottom-vh/2);return c});
    var i=0,t=0;
    if(mid<=cs[0]){i=0;t=0}else if(mid>=cs[n-1]){i=n-2;t=1}
    else{for(var k=0;k<n-1;k++){if(mid>=cs[k]&&mid<=cs[k+1]){i=k;t=(mid-cs[k])/(cs[k+1]-cs[k]);break}}}
    t=t*t*t*(t*(t*6-15)+10); // smootherstep: each light holds on its own section and hands over gently
    var a=S[i].v,b=S[i+1].v;for(var j=0;j<N;j++)tgt[j]=a[j]+(b[j]-a[j])*t;
    liftT=.82+.18*Math.abs(1-2*t);
  }
  // the sky does not jump to the scroll position, it glides toward it, so fast scrolls and jumps still feel like light moving
  var raf=0,last=0,TAU=260;
  function frame(now){
    var dt=last?Math.min(64,now-last):16;last=now;
    var k=1-Math.exp(-dt/TAU),moving=false;
    for(var j=0;j<N;j++){var d=tgt[j]-cur[j];if(Math.abs(d)>1e-4){cur[j]+=d*k;moving=true}else cur[j]=tgt[j]}
    var dl=liftT-lift;if(Math.abs(dl)>1e-4){lift+=dl*k;moving=true}
    paint();
    if(moving)raf=requestAnimationFrame(frame);else{raf=0;last=0}
  }
  function kick(){target();if(!raf)raf=requestAnimationFrame(frame)}
  addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);
  if('ResizeObserver' in window){var ro=new ResizeObserver(kick);S.forEach(function(s){ro.observe(s.node)})}
  var lean={st:0,pl:0};
  document.querySelectorAll('.door').forEach(function(d){var k=d.classList.contains('d-st')?'st':'pl';
    d.addEventListener('mouseenter',function(){lean[k]=1;kick()});d.addEventListener('mouseleave',function(){lean[k]=0;kick()});
    d.addEventListener('focus',function(){lean[k]=1;kick()});d.addEventListener('blur',function(){lean[k]=0;kick()})});
  var _t=target;target=function(){_t();var r=document.querySelector('.h-doors').getBoundingClientRect(),on=r.top<innerHeight*.6&&r.bottom>innerHeight*.4;
    if(on){tgt[12]*=1+.8*lean.st-.3*lean.pl;tgt[20]*=1+.8*lean.pl-.3*lean.st}};
  target();for(var j=0;j<N;j++)cur[j]=tgt[j];lift=liftT;paint();
})();
```

## Home hero: river of stars (JavaScript)
```js
(function(){
  var c=document.getElementById('cosmos');if(!c||!c.getContext)return;
  var x=c.getContext('2d'),reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,d=Math.min(window.devicePixelRatio||1,2);
  var w,h,glow,river=[],dust=[],visible=true,raf=0,last=0,T=0,ax,ay,dx,dy,nx,ny;
  function rnd(s){return function(){s=(s*16807)%2147483647;return(s-1)/2147483646}}
  function gauss(r){return(r()+r()+r()+r()-2)/2}
  var CORE=.56;
  function setup(){
    w=c.clientWidth;h=c.clientHeight;if(!w||!h)return;
    c.width=Math.round(w*d);c.height=Math.round(h*d);x.setTransform(d,0,0,d,0,0);
    ax=-.12*w;ay=.88*h;dx=1.24*w;dy=-.84*h;var L=Math.hypot(dx,dy);nx=-dy/L;ny=dx/L;
    // static light of the river: cool haze along its length, a gold core where it crosses the middle
    glow=document.createElement('canvas');glow.width=c.width;glow.height=c.height;var g=glow.getContext('2d');g.setTransform(d,0,0,d,0,0);
    var r=rnd(23);
    for(var k=0;k<6;k++){var u=.08+k*.17+r()*.05,px=ax+dx*u,py=ay+dy*u,gr=g.createRadialGradient(px,py,0,px,py,h*.42);var col=k%2?'146,150,218':'159,179,200';gr.addColorStop(0,'rgba('+col+',.06)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h)}
    var cx=ax+dx*CORE,cy=ay+dy*CORE,gc=g.createRadialGradient(cx,cy,0,cx,cy,h*.5);gc.addColorStop(0,'rgba(212,175,55,.15)');gc.addColorStop(.4,'rgba(212,175,55,.05)');gc.addColorStop(1,'rgba(212,175,55,0)');g.fillStyle=gc;g.fillRect(0,0,w,h);
    // the river: thousands of pinpoints that flow slowly along it
    river=[];var n=Math.round(w*5);
    for(var i=0;i<n;i++){var t=r(),core=Math.exp(-Math.pow((t-CORE)/.2,2)),off=gauss(r)*h*(.05+.03*core);
      var gold=r()<.06+.32*core;river.push({t:t,o:off,s:.25+Math.pow(r(),2.2)*.8,a:(.09+r()*.3)*(1+.7*core),v:.0016+r()*.0016,c:gold?'226,190,110':'239,235,226'})}
    // a sparse field of fine dust, barely moving
    dust=[];var m=Math.round(w*h/5500);
    for(var j=0;j<m;j++)dust.push({x:r()*w,y:r()*h,s:.25+r()*.45,a:.2+r()*.4,v:.6+r()*1.4,p:r()*6.28,tw:r()<.05,c:r()<.12?'226,190,110':'239,235,226'});
  }
  function frame(now){
    var dt=last?Math.min(50,now-last)/1000:.016;last=now;if(!reduce)T+=dt;
    x.clearRect(0,0,w,h);x.drawImage(glow,0,0,w,h);
    for(var i=0;i<river.length;i++){var p=river[i];if(!reduce){p.t+=p.v*dt;if(p.t>1)p.t-=1}
      var px=ax+dx*p.t+nx*p.o,py=ay+dy*p.t+ny*p.o,edge=Math.min(1,p.t*8,(1-p.t)*8);
      x.fillStyle='rgba('+p.c+','+(p.a*edge).toFixed(3)+')';x.beginPath();x.arc(px,py,p.s,0,6.283);x.fill()}
    for(var j=0;j<dust.length;j++){var s=dust[j];if(!reduce){s.x-=s.v*dt;if(s.x<-2)s.x+=w+4}
      var a=s.a;if(s.tw)a*=.6+.4*Math.sin(T*.8+s.p);
      x.fillStyle='rgba('+s.c+','+a.toFixed(3)+')';x.beginPath();x.arc(s.x,s.y,s.s,0,6.283);x.fill()}
    if(!reduce&&visible)raf=requestAnimationFrame(frame);else{raf=0;last=0}
  }
  function start(){if(!raf)raf=requestAnimationFrame(frame)}
  setup();start();
  addEventListener('resize',function(){setup();start()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)start()}).observe(c);
})();
```
