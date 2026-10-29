/* Palette of the day: one palette per calendar date, the same on every device.
   This is the reference version. The iOS widget (PigmoWidget/DailyPalette.swift) and the
   Android widget (DailyPalette.java) port it line for line, and scripts/daily-palette.test.mjs
   pins the output so the three stay in step. Keep any change mirrored in all three. */
(function(root){
function mulberry32(a){
  return function(){
    a=(a+0x6D2B79F5)|0;
    var t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function hex(r,g,b){return '#'+[r,g,b].map(function(v){return clamp(Math.round(v),0,255).toString(16).padStart(2,'0')}).join('').toUpperCase()}
function hsl(h,s,l){s/=100;l/=100;var a=s*Math.min(l,1-l);var f=function(n){var k=(n+h/30)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};return hex(f(0),f(8),f(4))}
function mk(h,s,l){return hsl(((h%360)+360)%360,clamp(s,0,100),clamp(l,4,96))}
var SCHEMES=['Analogous','Monochrome','Complementary','Triadic','Split','Tetradic'];

/* year, month (1-12), day of the local date */
function daily(y,m,d){
  var rnd=mulberry32(y*10000+m*100+d),r=function(a,b){return a+rnd()*(b-a)};
  var h=rnd()*360,s=r(55,85),scheme=Math.floor(rnd()*6),n=5;
  var top=r(86,95),bot=r(16,30),out=[];
  for(var i=0;i<n;i++){
    var t=i/(n-1),off;
    if(scheme===0)off=(t-.5)*70;
    else if(scheme===1)off=0;
    else if(scheme===2)off=i%2?180:0;
    else if(scheme===3)off=[0,120,240][i%3];
    else if(scheme===4)off=[0,150,210][i%3];
    else off=[0,90,180,270][i%4];
    out.push(mk(h+off+r(-6,6),s+r(-10,10),top+(bot-top)*t+r(-3,3)));
  }
  return {colors:out,scheme:SCHEMES[scheme]};
}
function today(date){date=date||new Date();return daily(date.getFullYear(),date.getMonth()+1,date.getDate())}

var api={daily:daily,today:today};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PigmoDaily=api;
})(this);
