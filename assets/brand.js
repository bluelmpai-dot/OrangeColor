/* Brand colors: edit the working palette directly. Type or paste hex codes, pick with the
   system color picker, add or remove colors. Matches below re-render as you edit.
   Uses SW.getColors / SW.editColors / SW.recordHistory / SW.onColors from index.html. */
(function(){
'use strict';
var MAX_COLORS=8,MIN_COLORS=1;
var HEX_FULL=/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;
var HEX_ANY=/#?\b([0-9a-f]{6}|[0-9a-f]{3})\b/gi;
var row=document.getElementById('brandRow');if(!row)return;
var I=SW.I,colors=SW.getColors(),picking=false;

function valid(v){return HEX_FULL.test(v.trim())}
function norm(v){return SW.normHex(v.trim())}
/* pull every hex code out of pasted text such as "#E8553E, 1d1d3b; #fff" */
function parseCodes(text){
  var out=[],m;HEX_ANY.lastIndex=0;
  while((m=HEX_ANY.exec(text))&&out.length<MAX_COLORS){var h=SW.normHex(m[1]);if(out.indexOf(h)<0)out.push(h)}
  return out;
}
function set(next,record){SW.editColors(next,record)}
function replaceAt(i,c,record){var next=colors.slice();next[i]=c;set(next,record)}

function chip(c,i){
  var d=document.createElement('div');d.className='bc';
  var sw=document.createElement('label');sw.className='bc-sw';sw.style.background=c;sw.title='Pick a color';
  var pick=document.createElement('input');pick.type='color';pick.value=c.toLowerCase();pick.setAttribute('aria-label','Pick color '+(i+1));
  /* one undo step per picker session, not one per drag frame */
  pick.addEventListener('input',function(){if(!picking){SW.recordHistory();picking=true}replaceAt(i,pick.value.toUpperCase(),false)});
  pick.addEventListener('change',function(){picking=false});
  sw.appendChild(pick);
  var hex=document.createElement('input');hex.className='bc-hex';hex.value=c.slice(1);hex.maxLength=7;hex.spellcheck=false;hex.autocomplete='off';
  hex.setAttribute('aria-label','Color '+(i+1)+' hex code');
  hex.addEventListener('input',function(){
    var ok=valid(hex.value);hex.classList.toggle('bad',!ok&&hex.value.length>=3);
    if(ok&&norm(hex.value)!==colors[i]){if(!hex._rec){SW.recordHistory();hex._rec=true}replaceAt(i,norm(hex.value),false)}
  });
  hex.addEventListener('blur',function(){hex._rec=false;hex.classList.remove('bad');hex.value=colors[i].slice(1)});
  hex.addEventListener('keydown',function(e){if(e.key==='Enter')hex.blur()});
  hex.addEventListener('paste',function(e){
    var codes=parseCodes((e.clipboardData||window.clipboardData).getData('text'));
    if(codes.length>1){e.preventDefault();set(codes,true);SW.toast('Added '+codes.length+' colors')}
  });
  var rm=document.createElement('button');rm.type='button';rm.className='ic bc-x';rm.innerHTML=I.close;
  rm.setAttribute('aria-label','Remove color '+(i+1));rm.title='Remove';rm.disabled=colors.length<=MIN_COLORS;
  rm.onclick=function(){set(colors.filter(function(_,j){return j!==i}),true)};
  d.append(sw,hex,rm);
  return d;
}
function addButton(){
  var b=document.createElement('button');b.type='button';b.className='bc-add';b.innerHTML=I.plus||'+';
  b.setAttribute('aria-label','Add a color');b.title='Add a color';
  b.disabled=colors.length>=MAX_COLORS;
  b.onclick=function(){
    var base=SW.toHsl(colors[colors.length-1]);
    var c=SW.mk(base[0]+40,Math.max(base[1],45),Math.min(Math.max(base[2],35),70));
    set(colors.concat([c]),true);
    var inputs=row.querySelectorAll('.bc-hex');if(inputs.length)inputs[inputs.length-1].focus();
  };
  return b;
}
/* keep the field being typed in: update chips in place when the count is unchanged */
function paint(next){
  colors=next;
  var chips=row.querySelectorAll('.bc');
  if(chips.length===colors.length){
    colors.forEach(function(c,i){
      var d=chips[i];d.querySelector('.bc-sw').style.background=c;
      var pick=d.querySelector('input[type=color]');if(document.activeElement!==pick)pick.value=c.toLowerCase();
      var hex=d.querySelector('.bc-hex');if(document.activeElement!==hex)hex.value=c.slice(1);
      d.querySelector('.bc-x').disabled=colors.length<=MIN_COLORS;
    });
    return;
  }
  row.textContent='';
  colors.forEach(function(c,i){row.appendChild(chip(c,i))});
  row.appendChild(addButton());
}

var paste=document.getElementById('brandPaste');
function applyPaste(){
  var codes=parseCodes(paste.value);
  if(!codes.length){SW.toast('No color codes found. Try #E8553E, #1D1D3B');return}
  set(codes,true);paste.value='';SW.toast('Using your '+codes.length+(codes.length===1?' color':' colors'));
}
document.getElementById('brandApply').onclick=applyPaste;
paste.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();applyPaste()}});
document.getElementById('brandSave').onclick=function(){SW.saveBrand()};
document.getElementById('brandView').onclick=function(){SW.openView({n:'Your brand colors',t:['brand'],c:colors.slice()},null,0)};

SW.onColors=paint;
paint(colors);
})();
