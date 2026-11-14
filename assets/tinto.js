/* Shared OrangeColor code: color math, names, viewing conditions, palette state, header and menu */
(function(){
var SW=window.SW={};
var root=document.documentElement;
/* the app used to be called Pigmo: carry saved palettes, theme and last palette over to the new keys once */
try{['saved','theme','last'].forEach(function(k){var v=localStorage.getItem('pigmo-'+k);if(v!==null){if(localStorage.getItem('tinto-'+k)===null)localStorage.setItem('tinto-'+k,v);localStorage.removeItem('pigmo-'+k)}})}catch(e){}
try{var th=localStorage.getItem('tinto-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}

/* ---------- motion: Apple-style springs ----------
   Springs are described the way Apple does: damping ratio (1 = no overshoot, <1 = bounce)
   and response (seconds to reach the target). curve() samples a spring into a CSS linear()
   easing so plain CSS transitions move like springs; animate() runs a live, interruptible
   spring for gestures that need to carry velocity. */
var reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function stepResponse(z,w,t){
  if(z<1){var wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))}
  return 1-Math.exp(-w*t)*(1+w*t);
}
function curve(damping,response){
  var w=2*Math.PI/response,T=0.1;
  for(var t=0;t<4;t+=1/120)if(Math.abs(1-stepResponse(damping,w,t))>0.002)T=t;
  T+=1/60;
  var n=Math.min(64,Math.max(16,Math.round(T*60))),pts=[];
  for(var i=0;i<=n;i++)pts.push(i===n?1:Math.round(stepResponse(damping,w,T*i/n)*10000)/10000);
  return {easing:'linear('+pts.join(',')+')',ms:Math.round(T*1000)};
}
var hasLinear=window.CSS&&CSS.supports&&CSS.supports('transition-timing-function','linear(0, 1)');
var SPRINGS={smooth:[1,.4],snappy:[1,.3],bouncy:[.8,.35]};
SW.springs={};
Object.keys(SPRINGS).forEach(function(k){
  var c=curve(SPRINGS[k][0],SPRINGS[k][1]);
  if(!hasLinear)c.easing='cubic-bezier(.22,1,.36,1)';
  SW.springs[k]=c;
  root.style.setProperty('--spring-'+k,c.easing);root.style.setProperty('--spring-'+k+'-dur',c.ms+'ms');
});
SW.reduceMotion=function(){return reduceMotion.matches};

/* Live spring for gestures: starts from the current value and velocity, so it can be grabbed mid-flight */
SW.animate=function(from,to,velocity,opt,onFrame,onDone){
  var w=2*Math.PI/(opt.response||.35),k=w*w,c=2*(opt.damping==null?1:opt.damping)*w,x=from,v=velocity||0,last=performance.now(),id,alive=true;
  function frame(now){
    if(!alive)return;
    var dt=Math.min(.064,(now-last)/1000);last=now;
    for(var s=0;s<4;s++){var a=-k*(x-to)-c*v;v+=a*dt/4;x+=v*dt/4}
    if(Math.abs(x-to)<.5&&Math.abs(v)<10){onFrame(to);alive=false;if(onDone)onDone();return}
    onFrame(x);id=requestAnimationFrame(frame);
  }
  id=requestAnimationFrame(frame);
  return {stop:function(){alive=false;cancelAnimationFrame(id);return x},value:function(){return x}};
};
/* Apple's momentum projection: where a flick would come to rest */
SW.project=function(v,rate){rate=rate||.998;return (v/1000)*rate/(1-rate)};
/* Progressive resistance past an edge instead of a hard stop */
SW.rubberband=function(over,dim,c){c=c||.55;return (over*dim*c)/(dim+c*Math.abs(over))};

function ico(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
var I={
  moon:ico('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  sun:ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  heart:ico('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  apply:ico('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  copy:ico('<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  lock:ico('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  unlock:ico('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.6-1.8"/>'),
  info:ico('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  shuffle:ico('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
  undo:ico('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  link:ico('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  download:ico('<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>'),
  eye:ico('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  keys:ico('<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
  pipette:ico('<path d="m2 22 1-1h3l9-9M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4z"/>'),
  close:ico('<path d="M18 6 6 18M6 6l12 12"/>'),
  trash:ico('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
  left:ico('<path d="M15 18l-6-6 6-6"/>'),
  right:ico('<path d="m9 18 6-6-6-6"/>'),
  menu:ico('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  home:ico('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
  monitor:ico('<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/>'),
  gradient:ico('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 15 15 3M9 21 21 9"/>'),
  contrast:ico('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
  swap:ico('<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
  check:ico('<path d="m5 12 5 5 9-10"/>'),
  x:ico('<path d="M18 6 6 18M6 6l12 12"/>'),
  edit:ico('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  sparkle:ico('<path d="M12 3c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7z"/>'),
  arrow:ico('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  shield:ico('<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="m9 12 2 2 4-4"/>'),
  sound:ico('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  mute:ico('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>'),
  photo:ico('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>')
};
SW.ico=ico;SW.I=I;

/* ---------- color math ---------- */
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function hex(r,g,b){return '#'+[r,g,b].map(function(v){return clamp(Math.round(v),0,255).toString(16).padStart(2,'0')}).join('').toUpperCase()}
function rgb(h){return [1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function hsl(h,s,l){s/=100;l/=100;var a=s*Math.min(l,1-l);var f=function(n){var k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};return hex(f(0),f(8),f(4))}
function toHsl(x){
  var c=rgb(x),r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,h=0,s=0;
  if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}
  return [h,s*100,l*100];
}
function mk(h,s,l){return hsl(((h%360)+360)%360,clamp(s,0,100),clamp(l,4,96))}
function lum(h){var c=rgb(h);return 0.299*c[0]+0.587*c[1]+0.114*c[2]}
function chroma(c){c=rgb(c);return Math.max.apply(0,c)-Math.min.apply(0,c)}
function lin(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}
function unlin(v){v=clamp(v,0,1);return 255*(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)}
function relLum(h){var c=rgb(h).map(lin);return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function ratio(a,b){var x=relLum(a),y=relLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function onColor(c){return ratio(c,'#FFFFFF')>=ratio(c,'#1E1D2B')?'#FFFFFF':'#1E1D2B'}
function rnd(a,b){return a+Math.random()*(b-a)}
function normHex(x){x=x.replace('#','');if(x.length===3)x=x.replace(/./g,'$&$&');return '#'+x.toUpperCase()}
function dist(a,b){a=rgb(a);b=rgb(b);var rm=(a[0]+b[0])/2,dr=a[0]-b[0],dg=a[1]-b[1],db=a[2]-b[2];return Math.sqrt((2+rm/256)*dr*dr+4*dg*dg+(2+(255-rm)/256)*db*db)}
function toOklab(h){
  var c=rgb(h).map(lin),r=c[0],g=c[1],b=c[2];
  var l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
function fromOklab(L,a,b){
  var l=Math.pow(L+.3963377774*a+.2158037573*b,3),m=Math.pow(L-.1055613458*a-.0638541728*b,3),s=Math.pow(L-.0894841775*a-1.291485548*b,3);
  return hex(unlin(4.0767416621*l-3.3077115913*m+.2309699292*s),unlin(-1.2684380046*l+2.6097574011*m-.3413193965*s),unlin(-.0041960863*l-.7034186147*m+1.707614701*s));
}
function mix(a,b,t,space){
  if(space==='oklab'||space==='oklch'){
    var x=toOklab(a),y=toOklab(b);
    if(space==='oklab')return fromOklab(x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t,x[2]+(y[2]-x[2])*t);
    var c1=Math.hypot(x[1],x[2]),c2=Math.hypot(y[1],y[2]),h1=Math.atan2(x[2],x[1]),h2=Math.atan2(y[2],y[1]);
    if(c1<.02)h1=h2;if(c2<.02)h2=h1;
    var dh=h2-h1;if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;
    var C=c1+(c2-c1)*t,H=h1+dh*t;
    return fromOklab(x[0]+(y[0]-x[0])*t,C*Math.cos(H),C*Math.sin(H));
  }
  var p=rgb(a),q=rgb(b);return hex(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t);
}
function apca(txt,bg){
  var Y=function(h){var c=rgb(h).map(function(v){return Math.pow(v/255,2.4)}),y=.2126729*c[0]+.7151522*c[1]+.072175*c[2];return y<.022?y+Math.pow(.022-y,1.414):y};
  var t=Y(txt),b=Y(bg),s;
  if(Math.abs(b-t)<.0005)return 0;
  if(b>t){s=(Math.pow(b,.56)-Math.pow(t,.57))*1.14;s=s<.1?0:s-.027}
  else{s=(Math.pow(b,.65)-Math.pow(t,.62))*1.14;s=s>-.1?0:s+.027}
  return s*100;
}
SW.hex=hex;SW.rgb=rgb;SW.hsl=hsl;SW.toHsl=toHsl;SW.mk=mk;SW.lum=lum;SW.chroma=chroma;SW.lin=lin;SW.unlin=unlin;SW.relLum=relLum;
SW.ratio=ratio;SW.onColor=onColor;SW.rnd=rnd;SW.normHex=normHex;SW.dist=dist;SW.mix=mix;SW.apca=apca;SW.clamp=clamp;

var NAMES=('Alice Blue F0F8FF|Antique White FAEBD7|Aqua 00FFFF|Aquamarine 7FFFD4|Azure F0FFFF|Beige F5F5DC|Bisque FFE4C4|Black 000000|Blanched Almond FFEBCD|Blue 0000FF|Blue Violet 8A2BE2|Brown A52A2A|Burlywood DEB887|Cadet Blue 5F9EA0|Chartreuse 7FFF00|Chocolate D2691E|Coral FF7F50|Cornflower Blue 6495ED|Cornsilk FFF8DC|Crimson DC143C|Dark Blue 00008B|Dark Cyan 008B8B|Dark Goldenrod B8860B|Dark Gray A9A9A9|Dark Green 006400|Dark Khaki BDB76B|Dark Magenta 8B008B|Dark Olive 556B2F|Dark Orange FF8C00|Dark Orchid 9932CC|Dark Red 8B0000|Dark Salmon E9967A|Dark Sea Green 8FBC8F|Dark Slate Blue 483D8B|Dark Slate 2F4F4F|Dark Turquoise 00CED1|Dark Violet 9400D3|Deep Pink FF1493|Deep Sky Blue 00BFFF|Dim Gray 696969|Dodger Blue 1E90FF|Firebrick B22222|Floral White FFFAF0|Forest Green 228B22|Gainsboro DCDCDC|Ghost White F8F8FF|Gold FFD700|Goldenrod DAA520|Gray 808080|Green 008000|Green Yellow ADFF2F|Honeydew F0FFF0|Hot Pink FF69B4|Indian Red CD5C5C|Indigo 4B0082|Ivory FFFFF0|Khaki F0E68C|Lavender E6E6FA|Lavender Blush FFF0F5|Lawn Green 7CFC00|Lemon Chiffon FFFACD|Light Blue ADD8E6|Light Coral F08080|Light Cyan E0FFFF|Light Gray D3D3D3|Light Green 90EE90|Light Pink FFB6C1|Light Salmon FFA07A|Light Sea Green 20B2AA|Light Sky Blue 87CEFA|Light Slate 778899|Light Steel Blue B0C4DE|Light Yellow FFFFE0|Lime 00FF00|Lime Green 32CD32|Linen FAF0E6|Magenta FF00FF|Maroon 800000|Medium Aquamarine 66CDAA|Medium Blue 0000CD|Medium Orchid BA55D3|Medium Purple 9370DB|Medium Sea Green 3CB371|Medium Slate Blue 7B68EE|Spring Green 00FA9A|Medium Turquoise 48D1CC|Medium Violet Red C71585|Midnight Blue 191970|Mint Cream F5FFFA|Misty Rose FFE4E1|Moccasin FFE4B5|Navajo White FFDEAD|Navy 000080|Old Lace FDF5E6|Olive 808000|Olive Drab 6B8E23|Orange FFA500|Orange Red FF4500|Orchid DA70D6|Pale Goldenrod EEE8AA|Pale Green 98FB98|Pale Turquoise AFEEEE|Pale Violet Red DB7093|Papaya Whip FFEFD5|Peach Puff FFDAB9|Peru CD853F|Pink FFC0CB|Plum DDA0DD|Powder Blue B0E0E6|Purple 800080|Rebecca Purple 663399|Red FF0000|Rosy Brown BC8F8F|Royal Blue 4169E1|Saddle Brown 8B4513|Salmon FA8072|Sandy Brown F4A460|Sea Green 2E8B57|Seashell FFF5EE|Sienna A0522D|Silver C0C0C0|Sky Blue 87CEEB|Slate Blue 6A5ACD|Slate Gray 708090|Snow FFFAFA|Steel Blue 4682B4|Tan D2B48C|Teal 008080|Thistle D8BFD8|Tomato FF6347|Turquoise 40E0D0|Violet EE82EE|Wheat F5DEB3|White FFFFFF|White Smoke F5F5F5|Yellow FFFF00|Yellow Green 9ACD32|'+
  'Dusty Rose C9A0A0|Sage 9CAF88|Terracotta E2725B|Mustard E1AD01|Blush F4C2C2|Mauve E0B0FF|Peach FFCBA4|Mint 98FF98|Cream FFFDD0|Charcoal 36454F|Rust B7410E|Denim 1560BD|Burgundy 800020|Ochre CC7722|Lilac C8A2C8|Seafoam 9FE2BF|Sand C2B280|Taupe 483C32|Cobalt 0047AB|Emerald 50C878|Periwinkle CCCCFF|Apricot FBCEB1|Butter FFF1A8|Ink 1E1D2B|Espresso 3C2A21|Moss 8A9A5B|Clay B66A50|Sky 8CC7FF|Fog DDE3EA|Plum Wine 5E2750|Lagoon 2EC4B6|Marigold F6A93B|Pine 2F5D50|Brick 9C3A2A|Oat EDE3D2|Petal F7C6D9|Storm 4A5A6A|Honey F2B33D|Jade 3C9D7A|Berry 8E3B6B').split('|').map(function(s){var i=s.lastIndexOf(' ');return {n:s.slice(0,i),c:'#'+s.slice(i+1)}});
var nameCache={};
SW.colorName=function(h){
  if(nameCache[h])return nameCache[h];
  var best='',bd=1e9;NAMES.forEach(function(x){var d=dist(h,x.c);if(d<bd){bd=d;best=x.n}});
  return nameCache[h]=best;
};
/* the reverse: a color name like "terracotta" or "steel blue" to its hex, or null */
SW.findColor=function(word){
  var k=String(word).toLowerCase().replace(/[^a-z]/g,'');if(!k)return null;
  for(var i=0;i<NAMES.length;i++)if(NAMES[i].n.toLowerCase().replace(/[^a-z]/g,'')===k)return NAMES[i].c;
  return null;
};

/* a harmonious palette of n colors, light to dark. scheme 0-5: analogous, mono, complementary, triadic, split, tetradic */
SW.palette=function(h,s,n,scheme){
  var top=rnd(86,95),bot=rnd(16,30),out=[];
  for(var i=0;i<n;i++){
    var t=n>1?i/(n-1):0,off;
    if(scheme===0)off=(t-.5)*70;
    else if(scheme===1)off=0;
    else if(scheme===2)off=i%2?180:0;
    else if(scheme===3)off=[0,120,240][i%3];
    else if(scheme===4)off=[0,150,210][i%3];
    else off=[0,90,180,270][i%4];
    out.push(mk(h+off+rnd(-6,6),s+rnd(-10,10),top+(bot-top)*t+rnd(-3,3)));
  }
  return out;
};

/* ---------- real-world viewing conditions ----------
   Each maps a color to how it roughly reaches the eye. Light-based ones work in linear light,
   so contrast ratios computed on the results reflect glare and dimming. */
function mapLin(f){return function(h){var o=f(rgb(h).map(lin));return hex(unlin(o[0]),unlin(o[1]),unlin(o[2]))}}
function desat(c,k){var g=.299*c[0]+.587*c[1]+.114*c[2];return c.map(function(v){return v+(g-v)*k})}
function matrix(m){return function(h){var c=rgb(h);return hex(m[0]*c[0]+m[1]*c[1]+m[2]*c[2],m[3]*c[0]+m[4]*c[1]+m[5]*c[2],m[6]*c[0]+m[7]*c[1]+m[8]*c[2])}}
SW.CONDITIONS=[
  {id:'normal',name:'Normal screen',short:'Normal',desc:'Indoors at normal brightness. This is how the colors were designed to look.',f:function(h){return h}},
  {id:'sun',name:'Bright sunlight',short:'Sunlight',fx:'glare',desc:'Sunlight bounces off the screen and lifts every dark color toward white, so contrast drops sharply. Pale grays and pastels can vanish.',
    f:mapLin(function(c){return c.map(function(v){return (v+.3)/1.3})})},
  {id:'office',name:'Bright office',short:'Office',desc:'Overhead lights add a little glare on glossy screens. Expect a mild loss of contrast.',
    f:mapLin(function(c){return c.map(function(v){return (v+.06)/1.06})})},
  {id:'dim',name:'Night, low brightness',short:'Dim screen',desc:'Screen turned down in a dark room. Dark shades blur together and thin text gets harder to read.',
    f:mapLin(function(c){return c.map(function(v){return v*.3+.004})})},
  {id:'warm',name:'Night Shift',short:'Night Shift',desc:'Phones and laptops warm the screen at night to cut blue light. Blues and purples turn muddy and can blend together.',
    f:mapLin(function(c){return [c[0],c[1]*.82,c[2]*.5]})},
  {id:'print',name:'Printed on paper',short:'Print',fx:'paper',desc:'Paper reflects light instead of glowing. Bright colors print duller, black becomes dark gray and white is the paper color.',
    f:function(h){var c=desat(rgb(h),.18).map(lin),p=[.96,.93,.86];return hex(unlin(.03+c[0]*.86*p[0]),unlin(.03+c[1]*.86*p[1]),unlin(.03+c[2]*.86*p[2]))}},
  {id:'projector',name:'Projector',short:'Projector',desc:'Projectors in a lit room wash out dark colors and flatten saturation. Subtle differences disappear.',
    f:function(h){var c=desat(rgb(h),.25).map(lin);return hex(unlin((c[0]*.8+.12)/.92),unlin((c[1]*.8+.12)/.92),unlin((c[2]*.8+.12)/.92))}},
  {id:'gray',name:'E-ink and grayscale',short:'Grayscale',desc:'E-readers and grayscale mode keep only lightness. Two colors with the same lightness become the same gray.',
    f:function(h){var v=Math.round(unlin(relLum(h))/17)*17;return hex(v,v,v)}},
  {id:'protan',name:'Protanopia',short:'No red',desc:'Red-blind vision, around 1 in 100 men. Reds look dark and brownish, and red and green are easy to confuse.',
    f:matrix([.567,.433,0,.558,.442,0,0,.242,.758])},
  {id:'deutan',name:'Deuteranopia',short:'No green',desc:'Green-blind vision, part of the most common kind of color blindness. Reds, greens and browns look alike.',
    f:matrix([.625,.375,0,.7,.3,0,0,.3,.7])},
  {id:'tritan',name:'Tritanopia',short:'No blue',desc:'Blue-blind vision, which is rare. Blues look greenish and yellows turn pink or light gray.',
    f:matrix([.95,.05,0,0,.433,.567,0,.475,.525])}
];
SW.cond=function(id){return SW.CONDITIONS.filter(function(c){return c.id===id})[0]};
SW.readability=function(r){return r>=7?{t:'Very easy to read',c:'v-good'}:r>=4.5?{t:'Easy to read',c:'v-good'}:r>=3?{t:'OK for large text only',c:'v-ok'}:{t:'Hard to read',c:'v-bad'}};

/* ---------- palette shared between pages ---------- */
var DEFAULT=['#FF8A7A','#FFC27A','#8FE3C0','#8CC7FF','#B9A4FF'];
function valid(a){return Array.isArray(a)&&[3,5,8].indexOf(a.length)>-1&&a.every(function(x){return /^#[0-9A-F]{6}$/.test(x)})}
SW.readHash=function(){var m=location.hash.slice(1).split('-').map(function(x){return '#'+x.toUpperCase()});return valid(m)?m:null};
SW.getPalette=function(){
  var h=SW.readHash();if(h)return h;
  try{var s=JSON.parse(localStorage.getItem('tinto-last'));if(valid(s))return s}catch(e){}
  return DEFAULT.slice();
};
SW.setPalette=function(c){
  try{history.replaceState(null,'','#'+c.map(function(x){return x.slice(1)}).join('-'))}catch(e){}
  try{localStorage.setItem('tinto-last',JSON.stringify(c))}catch(e){}
  for(var k=0;k<5;k++)root.style.setProperty('--a'+k,c[k%c.length]);
  SW.syncLinks();
  if(SW.ready)SW.waveMark();
};
/* the logo: the block hops and its window cycles through the new palette when it changes */
function marks(){return document.querySelectorAll('.logo')}
function wave(m){m.classList.remove('wave');void m.offsetWidth;m.classList.add('wave')}
function initMark(){
  try{if(!sessionStorage.getItem('tinto-waved')){sessionStorage.setItem('tinto-waved','1');[].forEach.call(marks(),wave)}}catch(e){}
}
SW.waveMark=function(){[].forEach.call(marks(),wave)};
SW.syncLinks=function(){
  var hsh=SW.readHash()?location.hash:'';
  [].forEach.call(document.querySelectorAll('a[data-page]'),function(a){a.setAttribute('href',a.getAttribute('data-page')+hsh)});
};

/* ---------- small utilities ---------- */
SW.toast=function(t){
  var el=document.getElementById('toast');
  if(!el){el=document.createElement('div');el.id='toast';el.className='toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el)}
  el.textContent=t;el.classList.add('on');clearTimeout(SW.toast.t);SW.toast.t=setTimeout(function(){el.classList.remove('on')},1600);
};
SW.copy=function(text,msg){
  function fallback(){var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove()}
  try{navigator.clipboard.writeText(text).catch(fallback)}catch(e){fallback()}
  SW.toast(msg);
};
SW.download=function(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)};

/* ---------- header: theme toggle and page menu ---------- */
var PAGES=[
  {href:'index.html',k:'index',i:'home',t:'Palettes'},
  {href:'gradient.html',k:'gradient',i:'gradient',t:'Gradient'}
];
/* pages are numbered 01, 02, … in the nav, like an index */
function num(i){return ('0'+(i+1)).slice(-2)}
function isDark(){var t=root.getAttribute('data-theme');return t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches}
SW.initChrome=function(){
  [].forEach.call(document.querySelectorAll('[data-ico]'),function(el){el.outerHTML=I[el.getAttribute('data-ico')]});
  var theme=document.getElementById('theme');
  function label(){var d=isDark();theme.innerHTML=d?I.sun:I.moon;theme.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode')}
  SW._themeLabel=function(){
    if(theme)label();
    var mode=root.getAttribute('data-theme')||'auto';
    [].forEach.call(document.querySelectorAll('#footTheme button'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-v')===mode)});
  };
  if(theme){label();theme.onclick=function(){SW.setTheme(isDark()?'light':'dark',theme)}}
  if(theme)mountHeaderTools(theme);
  var top=document.querySelector('.top');
  if(top){
    var cur=location.pathname.split('/').pop()||'index.html';
    var wrap=document.createElement('div');wrap.className='menu-wrap';
    wrap.innerHTML='<button class="theme" id="menuBtn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="menu">'+I.menu+'</button>'+
      '<nav class="menu" id="menu" aria-label="Pages">'+PAGES.map(function(p,i){
        return '<a data-page="'+p.href+'" href="'+p.href+'" style="--i:'+i+'"'+(p.href===cur?' aria-current="page"':'')+'><span class="mi">'+num(i)+'</span><strong>'+p.t+'</strong></a>';
      }).join('')+'</nav>';
    top.appendChild(wrap);
    /* pages marked data-nav="full" show the pages as links in the bar; the menu button returns only on narrow screens */
    if(document.body.getAttribute('data-nav')==='full'){
      top.classList.add('has-topnav');
      var nav=document.createElement('nav');nav.className='topnav';nav.setAttribute('aria-label','Main');
      nav.innerHTML='<span class="nav-pill" aria-hidden="true"></span>'+PAGES.map(function(p,i){return '<a data-page="'+p.href+'" href="'+p.href+'"'+(p.href===cur?' aria-current="page"':'')+' aria-label="'+p.t+'"><span class="n">'+num(i)+'</span><span class="t">'+p.t+'</span></a>'}).join('');
      /* when no tab is current, every tab spells out its name */
      if(!nav.querySelector('[aria-current]'))nav.classList.add('all');
      top.insertBefore(nav,top.querySelector('.logo').nextSibling);
      /* a soft pill slides to whichever link is under the pointer; transitions retarget, so it follows smoothly */
      var pill=nav.querySelector('.nav-pill');
      [].forEach.call(nav.querySelectorAll('a'),function(a){
        a.addEventListener('pointerenter',function(){
          if(!nav.classList.contains('pill-on')){pill.style.transition='none';pill.style.setProperty('--x',a.offsetLeft+'px');pill.style.setProperty('--w',a.offsetWidth+'px');void pill.offsetWidth;pill.style.transition=''}
          nav.classList.add('pill-on');pill.style.setProperty('--x',a.offsetLeft+'px');pill.style.setProperty('--w',a.offsetWidth+'px');
        });
      });
      nav.addEventListener('pointerleave',function(){nav.classList.remove('pill-on')});
    }
    var btn=wrap.querySelector('#menuBtn'),menu=wrap.querySelector('#menu');
    menu.inert=true;
    /* class-driven transitions retarget from the current value, so opening and closing can be interrupted */
    function set(open){menu.classList.toggle('open',open);menu.inert=!open;root.classList.toggle('menu-open',open);btn.innerHTML=open?I.close:I.menu;btn.setAttribute('aria-expanded',open);btn.setAttribute('aria-label',open?'Close menu':'Open menu')}
    btn.onclick=function(e){e.stopPropagation();set(!menu.classList.contains('open'))};
    document.addEventListener('click',function(e){if(menu.classList.contains('open')&&!wrap.contains(e.target))set(false)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&menu.classList.contains('open')){set(false);btn.focus()}});
    /* the header only turns into glass once content scrolls underneath it */
    var onScroll=function(){top.classList.toggle('scrolled',window.scrollY>6)};
    window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  }
  mountFooter();
  initMark();
  setTimeout(function(){SW.ready=true},0);
  initReveal();
  initDialogs();
  SW.syncLinks();
  SW._themeLabel();
  /* links like page.html?go=section land on that section */
  if(SW.go){var target=document.getElementById(SW.go);if(target){var jump=function(){setTimeout(function(){target.scrollIntoView({block:'start'})},60)};if(document.readyState==='complete')jump();else window.addEventListener('load',jump)}}
};
SW.go=new URLSearchParams(location.search).get('go');

/* ---------- header tools: saved palettes and sound ---------- */
function savedCount(){try{var v=JSON.parse(localStorage.getItem('tinto-saved'));return Array.isArray(v)?v.length:0}catch(e){return 0}}
function mountHeaderTools(theme){
  var sv=document.createElement('button');sv.className='theme saved-btn';sv.id='savedBtn';sv.type='button';sv.innerHTML=I.heart+'<span class="badge" aria-hidden="true"></span>';
  /* the palettes page opens its saved panel in place; other pages go there */
  sv.onclick=function(){if(SW.openSaved)SW.openSaved(sv);else location.href='index.html?go=saved'};
  var snd=document.createElement('button');snd.className='theme';snd.id='soundBtn';snd.type='button';
  snd.onclick=function(){SW.sound.set(!SW.sound.on());if(SW.sound.on())SW.sound.click()};
  theme.parentNode.insertBefore(sv,theme);theme.parentNode.insertBefore(snd,theme);
  SW.updateSaved();SW.sound.sync();
}
SW.updateSaved=function(){
  var b=document.getElementById('savedBtn');if(!b)return;
  var n=savedCount(),badge=b.querySelector('.badge');
  badge.textContent=n>99?'99+':n;badge.hidden=!n;
  b.setAttribute('aria-label',n?'Saved palettes ('+n+')':'Saved palettes');b.title='Saved palettes';
};

/* ---------- sound: a soft mechanical key, synthesized so there is nothing to download ----------
   A press is a short filtered click plus a low "thock"; hover is a much quieter tick.
   Browsers only allow audio after the first click or key press, so hover stays silent until then. */
SW.sound=(function(){
  var KEY='tinto-sound',ctx=null,noise=null,out=null,lastHover=0;
  var HOVER_GAP_MS=45,VOLUME=0.5;
  var on=true;try{on=localStorage.getItem(KEY)!=='off'}catch(e){}
  function audio(){
    if(ctx)return ctx;
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    ctx=new AC();out=ctx.createGain();out.gain.value=VOLUME;out.connect(ctx.destination);
    var len=Math.floor(ctx.sampleRate*0.05);noise=ctx.createBuffer(1,len,ctx.sampleRate);
    var d=noise.getChannelData(0);for(var i=0;i<len;i++)d[i]=Math.random()*2-1;
    return ctx;
  }
  function ready(){return on&&ctx&&ctx.state==='running'}
  function burst(t,freq,q,gain,decay){
    var src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();
    src.buffer=noise;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q;
    g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(0.0001,t+decay);
    src.connect(bp);bp.connect(g);g.connect(out);src.start(t);src.stop(t+decay+0.01);
  }
  function thock(t,freq,gain,decay){
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*0.55,t+decay);
    g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(0.0001,t+decay);
    o.connect(g);g.connect(out);o.start(t);o.stop(t+decay+0.01);
  }
  function vary(v){return v*(0.92+Math.random()*0.16)}
  function click(){
    if(!ready())return;var t=ctx.currentTime;
    burst(t,vary(2600),1.2,0.22,0.03);
    thock(t,vary(170),0.28,0.07);
    burst(t+0.045,vary(3400),1.6,0.05,0.018);
  }
  function hover(){
    if(!ready())return;var now=performance.now();if(now-lastHover<HOVER_GAP_MS)return;lastHover=now;
    burst(ctx.currentTime,vary(4200),2,0.045,0.014);
  }
  function unlock(){var c=audio();if(c&&c.state==='suspended')c.resume()}
  function sync(){
    var b=document.getElementById('soundBtn');if(!b)return;
    b.innerHTML=on?I.sound:I.mute;b.setAttribute('aria-pressed',on);
    b.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');b.title=on?'Sound on':'Sound off';
  }
  function set(v){on=!!v;try{localStorage.setItem(KEY,on?'on':'off')}catch(e){}if(on)unlock();sync()}
  var TARGET='a[href],button:not(:disabled),select,summary,[role="button"]';
  var hovered=null;
  document.addEventListener('pointerdown',function(e){unlock();if(e.button===0&&e.target.closest&&e.target.closest(TARGET))click()},true);
  document.addEventListener('keydown',function(e){unlock();if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest(TARGET))click()},true);
  document.addEventListener('pointerover',function(e){
    if(e.pointerType!=='mouse')return;
    var el=e.target.closest&&e.target.closest(TARGET);
    if(el&&el!==hovered)hover();
    hovered=el;
  },true);
  return {click:click,hover:hover,set:set,sync:sync,on:function(){return on}};
})();

/* theme: light, dark or auto (follow the system). The change spreads out from whatever triggered it */
SW.setTheme=function(mode,fromEl){
  function apply(){
    if(mode==='auto'){root.removeAttribute('data-theme');try{localStorage.removeItem('tinto-theme')}catch(e){}}
    else{root.setAttribute('data-theme',mode);try{localStorage.setItem('tinto-theme',mode)}catch(e){}}
    SW._themeLabel();
  }
  if(!document.startViewTransition||reduceMotion.matches||!fromEl){apply();return}
  var r=fromEl.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  root.classList.add('vt-theme');
  var t=document.startViewTransition(apply);
  t.ready.then(function(){root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+R+'px at '+x+'px '+y+'px)']},{duration:SW.springs.smooth.ms+150,easing:SW.springs.smooth.easing,pseudoElement:'::view-transition-new(root)'})},function(){});
  t.finished.then(function(){root.classList.remove('vt-theme')},function(){root.classList.remove('vt-theme')});
};

/* back to the top with a critically damped spring. Runs on its own clock, so content loading
   mid-way cannot cut it short; any wheel, touch or key from the person stops it where it is. */
SW.scrollingTop=false;
SW.scrollToTop=function(target){
  target=Math.max(0,target||0);
  if(reduceMotion.matches||Math.abs(window.scrollY-target)<2){window.scrollTo(0,target);return}
  if(SW._topSpring)SW._topSpring.stop();
  SW.scrollingTop=true;
  function stop(){if(SW._topSpring)SW._topSpring.stop();done()}
  function done(){SW.scrollingTop=false;SW._topSpring=null;['wheel','touchstart','keydown','pointerdown'].forEach(function(t){window.removeEventListener(t,stop,true)})}
  ['wheel','touchstart','keydown','pointerdown'].forEach(function(t){window.addEventListener(t,stop,{capture:true,passive:true})});
  SW._topSpring=SW.animate(window.scrollY,target,0,{damping:1,response:.55},function(y){window.scrollTo(0,Math.max(0,y))},done);
};

/* ---------- footer, shared by every page ---------- */
var FOOT=[
  ['Palettes',[['Palette maker','index.html'],['Matches for your palette','index.html?go=matchTitle'],['Palette ideas','index.html?go=ideaTitle'],['Saved palettes','index.html?go=saved'],['Export your palette','index.html?go=export'],['Keyboard shortcuts','index.html?go=keys']]],
  ['Gradient',[['Gradient maker','gradient.html'],['Blending compared','gradient.html?go=cmpTitle'],['Download a wallpaper','gradient.html?go=dlBtn']]]
];
function mountFooter(){
  var main=document.querySelector('main');if(!main||document.querySelector('.foot'))return;
  var f=document.createElement('footer');f.className='foot';f.setAttribute('data-reveal','');
  var logo=document.querySelector('.top .logo');
  f.innerHTML='<div class="foot-grid"><div class="foot-brand"><a class="logo" data-page="index.html" href="index.html" aria-label="OrangeColor home">'+(logo?logo.innerHTML:'OrangeColor')+'</a>'+
    '<p>Color palettes and gradients, made simple.</p></div>'+
    FOOT.map(function(col){return '<nav aria-label="'+col[0]+'"><h4>'+col[0]+'</h4><ul>'+col[1].map(function(l){return '<li><a data-page="'+l[1]+'" href="'+l[1]+'">'+l[0]+'</a></li>'}).join('')+'</ul></nav>'}).join('')+'</div>'+
    '<div class="foot-bottom"><p>© '+new Date().getFullYear()+' OrangeColor. Make something colorful.<span class="credit">Designed &amp; developed by <strong>Lwin Min Paing</strong></span></p>'+
    '<div class="foot-tools"><div class="seg" id="footTheme" role="group" aria-label="Appearance"><button type="button" data-v="auto">Auto</button><button type="button" data-v="light">Light</button><button type="button" data-v="dark">Dark</button></div>'+
    '<button class="btn" type="button" id="toTop">'+I.apply+'Back to top</button></div></div>';
  main.appendChild(f);
  [].forEach.call(f.querySelectorAll('#footTheme button'),function(b){b.onclick=function(){SW.setTheme(b.getAttribute('data-v'),b)}});
  f.querySelector('#toTop').onclick=function(){SW.scrollToTop()};
}

/* sections ease up into place the first time they scroll into view */
function initReveal(){
  if(!('IntersectionObserver' in window))return;
  var els=document.querySelectorAll('main > .sec, main > .page-hero, main > .palbar, main > #palbar, main > .studio, main > .insp, main > .out, [data-reveal]');
  var io=new IntersectionObserver(function(list){
    list.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}});
  },{rootMargin:'0px 0px -8% 0px'});
  [].forEach.call(els,function(el){el.classList.add('reveal');io.observe(el)});
}

/* ---------- dialogs: anchored to their trigger, sheets with drag-to-dismiss on phones ---------- */
var lastTrigger=null;
document.addEventListener('pointerdown',function(e){var b=e.target.closest&&e.target.closest('button,a');if(b)lastTrigger=b},true);
document.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' ')lastTrigger=document.activeElement},true);
function isSheet(){return window.matchMedia('(max-width: 640px)').matches}
function pushBack(on){
  var m=document.querySelector('main');if(!m)return;
  if(on)m.style.transformOrigin='50% '+(window.scrollY+innerHeight/2)+'px';
  document.body.classList.toggle('dimmed',on);
}
SW.openDialog=function(d,trigger){
  trigger=trigger||lastTrigger;
  if(d._anim)d._anim.cancel();
  if(!d.open)d.showModal();
  d.style.transform='';
  pushBack(true);
  if(reduceMotion.matches){d._anim=d.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'});return}
  var sp=SW.springs.smooth,frames;
  if(isSheet())frames=[{transform:'translateY(100%)'},{transform:'translateY(0)'}];
  else{
    var r=d.getBoundingClientRect(),o='50% 50%';
    if(trigger&&trigger.getBoundingClientRect){var t=trigger.getBoundingClientRect();o=(t.left+t.width/2-r.left)+'px '+(t.top+t.height/2-r.top)+'px'}
    d.style.transformOrigin=o;
    frames=[{opacity:0,transform:'scale(.6)',filter:'blur(12px)'},{opacity:1,transform:'scale(1)',filter:'blur(0)'}];
  }
  d._anim=d.animate(frames,{duration:sp.ms,easing:sp.easing});
  try{d.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out',pseudoElement:'::backdrop'})}catch(e){}
};
SW.closeDialog=function(d,fromY,velocity){
  if(!d.open||d._closing)return;
  d._closing=true;pushBack(false);
  function done(){d._closing=false;d.close();d.style.transform=''}
  if(d._anim)d._anim.cancel();
  try{d.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-in',pseudoElement:'::backdrop',fill:'forwards'})}catch(e){}
  if(reduceMotion.matches){d._anim=d.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});d._anim.onfinish=done;return}
  if(isSheet()){
    /* continue at the finger's speed so there is no seam between the drag and the animation */
    var h=d.getBoundingClientRect().height;
    SW.animate(fromY||0,h+20,velocity||0,{damping:1,response:.3},function(y){d.style.transform='translateY('+y+'px)'},done);
    return;
  }
  /* leave the way it came: shrink back into the button that opened it */
  var sp=SW.springs.snappy;
  d._anim=d.animate([{opacity:1,transform:'scale(1)',filter:'blur(0)'},{opacity:0,transform:'scale(.6)',filter:'blur(12px)'}],{duration:sp.ms*.8,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  d._anim.onfinish=done;
};
function initDialogs(){
  [].forEach.call(document.querySelectorAll('dialog'),function(d){
    d.classList.add('sheet');
    var box=d.firstElementChild;if(!box)return;
    var grab=document.createElement('div');grab.className='grabber';grab.setAttribute('aria-hidden','true');box.insertBefore(grab,box.firstChild);
    d.addEventListener('cancel',function(e){e.preventDefault();SW.closeDialog(d)});
    d.addEventListener('click',function(e){if(e.target===d)SW.closeDialog(d)});
    [].forEach.call(d.querySelectorAll('[data-close]'),function(b){b.onclick=function(){SW.closeDialog(d)}});
    /* drag the sheet down: tracks 1:1, resists upward, and uses flick velocity to decide */
    var startY=0,base=0,y=0,hist=[],dragging=false,armed=false,spring=null;
    function onDown(e){
      if(!isSheet()||!e.target.closest('.grabber,.dlg-head')||e.target.closest('button,input,select,a'))return;
      if(spring){base=spring.stop();spring=null}else base=0;
      armed=true;dragging=false;startY=e.clientY;hist=[{y:e.clientY,t:e.timeStamp}];
      try{e.currentTarget.setPointerCapture(e.pointerId)}catch(err){}
    }
    function onMove(e){
      if(!armed)return;
      var dy=e.clientY-startY+base;
      if(!dragging&&Math.abs(e.clientY-startY)<8)return;
      dragging=true;
      hist.push({y:e.clientY,t:e.timeStamp});if(hist.length>6)hist.shift();
      y=dy>=0?dy:SW.rubberband(dy,d.getBoundingClientRect().height);
      d.style.transform='translateY('+y+'px)';
    }
    function onUp(){
      if(!armed)return;armed=false;
      if(!dragging){if(base)spring=SW.animate(base,0,0,{damping:.8,response:.3},function(v){d.style.transform='translateY('+v+'px)'},function(){spring=null});return}
      var a=hist[0],b=hist[hist.length-1],v=b.t>a.t?(b.y-a.y)/(b.t-a.t)*1000:0,h=d.getBoundingClientRect().height;
      if(y+SW.project(v)>h*.45)SW.closeDialog(d,y,v);
      else spring=SW.animate(y,0,v,{damping:.8,response:.3},function(v2){d.style.transform='translateY('+v2+'px)'},function(){spring=null});
    }
    box.addEventListener('pointerdown',onDown);box.addEventListener('pointermove',onMove);
    box.addEventListener('pointerup',onUp);box.addEventListener('pointercancel',onUp);
  });
}

/* palette bar used on the sub-pages: shows the palette, shuffles it, links back to edit */
SW.mountPalBar=function(el,get,set){
  el.classList.add('tile','palbar');
  el.innerHTML='<span class="pb-l">Your palette</span><div class="pb-colors"></div><div class="pb-actions"><button class="btn" type="button">'+I.shuffle+'Shuffle</button><a class="btn primary" data-page="index.html" href="index.html">'+I.edit+'Edit palette</a></div>';
  el.querySelector('button').onclick=function(){var c=get();set(SW.palette(rnd(0,360),rnd(45,80),c.length,Math.floor(rnd(0,6))))};
  function draw(){
    var box=el.querySelector('.pb-colors'),c=get();
    if(box.children.length!==c.length){
      box.textContent='';
      c.forEach(function(_,i){var b=document.createElement('button');b.type='button';b.innerHTML='<span></span>';b.onclick=function(){var v=get()[i];SW.copy(v,'Copied '+v)};box.appendChild(b)});
    }
    /* existing chips blend into their new colors */
    c.forEach(function(v,i){var b=box.children[i];b.style.backgroundColor=v;b.style.color=onColor(v);b.style.transitionDelay='0s,'+i*40+'ms,'+i*40+'ms,0s';b.title=v;b.setAttribute('aria-label','Copy '+v);b.firstChild.textContent=v.slice(1)});
    SW.syncLinks();
  }
  return draw;
};
})();
