/* Full-screen palette view: click any palette to see its colors fill the screen.
   Click a color to copy it; ←/→ step through the palettes in the same list; Esc closes.
   Depends on SW helpers from tinto.js and SW.pal hooks (save/use) set by index.html. */
(function(){
'use strict';
var COPIED_MS=1100,STAGGER_MS=35,OPEN_MS=520,CLOSE_MS=200;
var EASE='cubic-bezier(.32,.72,0,1)';
var I=SW.I,dlg,cols,title,tags,saveBtn,prevBtn,nextBtn,current=null,origin=null;
/* the view takes a history entry so the browser/phone back gesture closes it instead of leaving the page */
var pushed=false,afterClose=null;
var BACK_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)');

function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function iconBtn(icon,label,fn,cls){var b=el('button','ic'+(cls?' '+cls:''));b.type='button';b.innerHTML=icon;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b}

function build(){
  dlg=el('dialog','full');dlg.id='viewDlg';dlg.setAttribute('aria-labelledby','vwTitle');
  var bar=el('div','vw-bar');
  var back=el('button','btn vw-back');back.type='button';back.innerHTML=BACK_ICON;back.append(el('span','vw-long','Back'));back.setAttribute('aria-label','Back');back.title='Back (Esc)';back.onclick=function(){close()};
  var head=el('div','vw-title');title=el('strong');title.id='vwTitle';tags=el('small');head.append(title,tags);
  var act=el('div','vw-act');
  prevBtn=iconBtn(I.left,'Previous palette (←)',function(){step(-1)});
  nextBtn=iconBtn(I.right,'Next palette (→)',function(){step(1)});
  saveBtn=iconBtn(I.heart,'Save palette (S)',toggleSave,'save');
  var copyAll=el('button','btn vw-copy','Copy all');copyAll.type='button';copyAll.onclick=function(){SW.copy(current.c.join(', '),'Copied '+current.c.length+' colors')};
  var use=el('button','btn primary','Use');use.append(el('span','vw-long',' palette'));use.type='button';use.setAttribute('aria-label','Use palette');use.onclick=function(){var p=current;close(function(){SW.pal.use(p)})};
  act.append(prevBtn,nextBtn,saveBtn,copyAll,use);
  var left=el('div','vw-left');left.append(back,head);
  bar.append(left,act);
  cols=el('div','vw-cols');
  dlg.append(bar,cols);
  dlg.addEventListener('cancel',function(e){e.preventDefault();close()});
  dlg.addEventListener('keydown',onKey);
  document.body.appendChild(dlg);
  window.addEventListener('popstate',function(){if(pushed){pushed=false;finishClose()}});
}

function column(c,i){
  var r=SW.rgb(c),hexText=c.toUpperCase(),name=SW.colorName(c);
  var b=el('button','vw-col');b.type='button';
  b.style.background=c;b.style.color=SW.onColor(c);
  b.setAttribute('aria-label','Copy '+hexText+', '+name);
  var hex=el('span','vw-hex',hexText),meta=el('span','vw-meta');
  meta.append(el('span',null,name),el('span',null,'RGB '+r[0]+' '+r[1]+' '+r[2]));
  b.append(el('span','vw-num',String(i+1)),hex,meta);
  b.onclick=function(){
    SW.copy(c,'Copied '+hexText);
    hex.textContent='Copied ✓';b.classList.add('copied');
    clearTimeout(b._t);b._t=setTimeout(function(){hex.textContent=hexText;b.classList.remove('copied')},COPIED_MS);
  };
  return b;
}
function fill(p){
  current=p;
  title.textContent=p.n;
  tags.textContent=(p.t&&p.t.length?p.t.map(function(t){return t[0].toUpperCase()+t.slice(1)}).join(' · ')+' · ':'')+p.c.length+' colors';
  cols.textContent='';
  p.c.forEach(function(c,i){cols.appendChild(column(c,i))});
  syncSave();syncNav();
}
function syncSave(){var on=SW.pal.isSaved(current);saveBtn.setAttribute('aria-pressed',on);saveBtn.title=on?'Saved. Click to remove (S)':'Save palette (S)'}
function neighbor(d){
  var n=origin;
  do{n=n&&(d<0?n.previousElementSibling:n.nextElementSibling)}while(n&&!n._p);
  return n;
}
function syncNav(){var has=!!origin;prevBtn.hidden=nextBtn.hidden=!has;if(has){prevBtn.disabled=!neighbor(-1);nextBtn.disabled=!neighbor(1)}}
function step(d){
  var n=neighbor(d);if(!n)return;
  origin=n;fill(n._p);
  if(!reduce.matches)[].forEach.call(cols.children,function(b){b.animate([{opacity:.4,transform:'translateX('+(d*24)+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:EASE})});
}
function toggleSave(){var on=SW.pal.toggleSave(current);syncSave();SW.toast(on?'Saved':'Removed from saved')}

function onKey(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  var m=/^Digit([1-9])$/.exec(e.code);
  if(m&&cols.children[m[1]-1]){cols.children[m[1]-1].click();e.preventDefault();return}
  if(e.key==='ArrowLeft'){step(-1);e.preventDefault()}
  else if(e.key==='ArrowRight'){step(1);e.preventDefault()}
  else if(e.key.toLowerCase()==='s'){toggleSave();e.preventDefault()}
}

/* p: palette {n,t,c}; fromCard: the card element it came from (enables ←/→), or null */
function open(p,fromCard,focusIndex){
  if(!dlg)build();
  origin=fromCard||null;
  fill(p);
  dlg.showModal();
  document.documentElement.classList.add('viewing');
  if(!pushed){try{history.pushState({orangeView:true},'',location.href);pushed=true}catch(e){}}
  var target=cols.children[focusIndex]||cols.children[0];
  if(target)target.focus({preventScroll:true});
  if(reduce.matches){dlg.animate([{opacity:0},{opacity:1}],{duration:160,easing:'ease-out'});return}
  dlg.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});
  [].forEach.call(cols.children,function(b,i){
    b.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:OPEN_MS,delay:i*STAGGER_MS,easing:EASE,fill:'backwards'});
  });
}
/* close via Back/Esc: pop our history entry first; popstate then runs the animation */
function close(then){
  if(!dlg||!dlg.open||dlg._closing)return;
  afterClose=typeof then==='function'?then:null;
  if(pushed){history.back();return}
  finishClose();
}
function finishClose(){
  if(!dlg||!dlg.open||dlg._closing)return;
  dlg._closing=true;
  var a=dlg.animate([{opacity:1},{opacity:0}],{duration:reduce.matches?120:CLOSE_MS,easing:'ease-in',fill:'forwards'});
  a.onfinish=function(){
    dlg._closing=false;dlg.close();a.cancel();
    document.documentElement.classList.remove('viewing');
    if(origin&&origin.isConnected){var s=origin.querySelector('.strip button');if(s)s.focus({preventScroll:true})}
    var then=afterClose;afterClose=null;if(then)then();
  };
}

SW.openView=open;
})();
