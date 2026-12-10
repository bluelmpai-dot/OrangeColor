/* Accounts: sign in by email link (Supabase) so saved palettes follow you to every device.
   Signed out, nothing changes: palettes stay in this browser only.
   The Supabase library (~220 KB) loads only when it is needed: the account panel is opened,
   a session already exists, or the page is the landing spot of a sign-in link. */
(function(){
'use strict';
var SB_URL='https://kiggvtbfirjbwjfbjqpe.supabase.co';
/* publishable key: designed to ship in browser code; row-level security limits each person to their own row */
var SB_KEY='sb_publishable_5BvrTEROedwhWtdBw03XMg_MKYVOvW5';
var LIB='assets/vendor/supabase-2.120.0.js';
var SESSION_KEY='sb-kiggvtbfirjbwjfbjqpe-auth-token';
var TABLE='saved_palettes';
var PUSH_DELAY_MS=800;
var RESEND_WAIT_S=60;
var MAX_EMAIL=254,MAX_NAME=80,MAX_PALETTES=500;
var HEX=/^#[0-9a-f]{6}$/i,EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

var client=null,loading=null,user=null,applying=false,pushTimer=0;
var view={state:'out',email:'',error:'',sync:'idle',wait:0};

function $(id){return document.getElementById(id)}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}

/* ---------- library + session ---------- */
function loadClient(){
  if(loading)return loading;
  loading=new Promise(function(resolve,reject){
    var s=document.createElement('script');s.src=LIB;s.async=true;
    s.onload=resolve;s.onerror=function(){reject(new Error('Sign-in could not load. Check your connection and try again.'))};
    document.head.appendChild(s);
  }).then(function(){
    client=window.supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
    /* don't call Supabase inside this callback (it can deadlock the auth lock); defer instead */
    client.auth.onAuthStateChange(function(_ev,session){setTimeout(function(){onSession(session)},0)});
    return client.auth.getSession();
  }).then(function(r){
    cleanAuthParams();
    if(r.error)showError(r.error);
    return client;
  }).catch(function(err){loading=null;throw err});
  return loading;
}
function cleanAuthParams(){
  var u=new URL(location.href),had=false;
  ['code','error','error_code','error_description'].forEach(function(k){if(u.searchParams.has(k)){had=true;u.searchParams.delete(k)}});
  if(had)try{history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}
}
function onSession(session){
  var next=session&&session.user?session.user:null;
  if((next&&next.id)===(user&&user.id))return;
  user=next;
  view.state=user?'in':'out';view.error='';
  paint();
  if(user)pullAndMerge();
}

/* ---------- sync ---------- */
function clean(items){
  if(!Array.isArray(items))return [];
  return items.filter(function(p){
    return p&&typeof p.n==='string'&&Array.isArray(p.c)&&p.c.length>=2&&p.c.length<=10&&p.c.every(function(c){return typeof c==='string'&&HEX.test(c)});
  }).slice(0,MAX_PALETTES).map(function(p){
    var tags=Array.isArray(p.t)?p.t.filter(function(t){return typeof t==='string'}).slice(0,5):['saved'];
    return {n:p.n.slice(0,MAX_NAME)||'Untitled',t:tags,c:p.c.slice()};
  });
}
function keyOf(p){return p.c.join().toLowerCase()}
function merge(remote,local){
  var seen={};remote.forEach(function(p){seen[keyOf(p)]=true});
  return remote.concat(local.filter(function(p){return !seen[keyOf(p)]}));
}
function push(list){
  return client.from(TABLE).upsert({user_id:user.id,items:clean(list),updated_at:new Date().toISOString()})
    .then(function(r){if(r.error)throw r.error});
}
function pullAndMerge(){
  setSync('saving');
  client.from(TABLE).select('items').eq('user_id',user.id).maybeSingle().then(function(r){
    if(r.error)throw r.error;
    var remote=clean(r.data&&r.data.items),merged=merge(remote,clean(SW.getSaved()));
    applying=true;try{SW.replaceSaved(merged)}finally{applying=false}
    if(!r.data||merged.length!==remote.length)return push(merged);
  }).then(function(){setSync('synced')},syncFailed);
}
function syncFailed(err){
  setSync('error');
  if(window.console)console.error('[account] sync failed:',err&&err.message?err.message:err);
}
function setSync(s){view.sync=s;if(view.state==='in')paint()}
/* index.html calls this after every change to the saved list */
SW.onSavedChange=function(list){
  if(!user||applying)return;
  clearTimeout(pushTimer);setSync('saving');
  pushTimer=setTimeout(function(){push(list).then(function(){setSync('synced')},syncFailed)},PUSH_DELAY_MS);
};

/* ---------- actions ---------- */
function sendLink(email){
  email=email.trim();
  if(!email||email.length>MAX_EMAIL||!EMAIL.test(email)){view.email=email;view.error='Enter a valid email address.';paint();return}
  view.state='sending';view.error='';view.email=email;paint();
  loadClient().then(function(c){
    return c.auth.signInWithOtp({email:email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
  }).then(function(r){
    if(r.error)throw r.error;
    view.state='sent';startWait();paint();
  }).catch(function(err){view.state='out';showError(err)});
}
function startWait(){
  view.wait=RESEND_WAIT_S;
  var t=setInterval(function(){view.wait--;if(view.wait<=0)clearInterval(t);if(view.state==='sent')paint()},1000);
}
function signOut(){
  clearTimeout(pushTimer);
  client.auth.signOut({scope:'local'}).then(function(r){if(r.error)throw r.error}).catch(showError)
    .then(function(){onSession(null);toast('Signed out. Your palettes stay on this device.')});
}
function showError(err){
  var m=err&&err.message?err.message:String(err||'');
  if(/rate limit|security purposes|too many/i.test(m))m='Too many sign-in emails. Wait a minute and try again.';
  else if(/fetch|network|load/i.test(m))m='Can\'t reach the sign-in service. Check your connection and try again.';
  else if(!m)m='Something went wrong. Try again.';
  view.error=m;paint();
}
function toast(m){if(SW.toast)SW.toast(m)}

/* ---------- UI ---------- */
function paint(){
  var btn=$('accountBtn');
  if(btn){btn.classList.toggle('on',!!user);btn.setAttribute('aria-label',user?'Account: signed in':'Account: sign in');btn.title=user?'Account':'Sign in'}
  var body=$('acBody');if(!body)return;
  body.textContent='';
  if(view.state==='in')paintIn(body);
  else if(view.state==='sent')paintSent(body);
  else paintOut(body);
}
function errorLine(){var e=el('p','ac-err',view.error);e.setAttribute('role','alert');e.hidden=!view.error;return e}
function paintOut(body){
  body.append(el('p','ac-lede','Sign in to keep your saved palettes on every device. We\'ll email you a link, no password needed.'));
  var f=el('form','ac-form');f.noValidate=true;
  var inp=el('input','ac-input');inp.type='email';inp.id='acEmail';inp.name='email';inp.autocomplete='email';inp.required=true;inp.maxLength=MAX_EMAIL;
  inp.placeholder='you@example.com';inp.value=view.email;inp.setAttribute('aria-label','Email address');
  var go=el('button','btn primary ac-go',view.state==='sending'?'Sending…':'Email me a link');go.type='submit';go.disabled=view.state==='sending';
  f.append(inp,go);
  f.onsubmit=function(e){e.preventDefault();sendLink(inp.value)};
  body.append(f,errorLine());
}
function paintSent(body){
  body.append(el('p','ac-big','Check your email'));
  var p=el('p','ac-lede','We sent a sign-in link to ');p.append(el('strong',null,view.email),document.createTextNode('. Open it in this browser to finish.'));
  var row=el('div','ac-row');
  var again=el('button','btn',view.wait>0?'Resend in '+view.wait+'s':'Resend link');again.type='button';again.disabled=view.wait>0;
  again.onclick=function(){sendLink(view.email)};
  var other=el('button','btn ghost','Use a different email');other.type='button';
  other.onclick=function(){view.state='out';view.error='';paint()};
  row.append(again,other);
  body.append(p,row,errorLine());
}
function paintIn(body){
  var who=el('p','ac-lede','Signed in as ');who.append(el('strong',null,user.email||'your account'));
  var n=SW.getSaved().length;
  var msg={saving:'Syncing…',error:'Couldn\'t sync just now. Your next change will try again.',synced:n?(n===1?'Your 1 saved palette is synced.':'Your '+n+' saved palettes are synced.'):'Saved palettes will sync to this account.',idle:''}[view.sync];
  var st=el('p','ac-sync ac-'+view.sync,msg);st.setAttribute('aria-live','polite');
  var row=el('div','ac-row');
  var out=el('button','btn','Sign out');out.type='button';out.onclick=signOut;
  row.append(out);
  body.append(who,st,row,errorLine());
}
function openPanel(trigger){
  var d=$('accountDlg');
  paint();SW.openDialog(d,trigger);
  /* wait for the slide to finish before focusing or loading the library, so neither stutters the motion */
  var settle=d._anim&&d._anim.finished?d._anim.finished:Promise.resolve();
  settle.catch(function(){}).then(function(){
    if(!d.open)return;
    if(view.state==='out'){var i=$('acEmail');if(i)i.focus({preventScroll:true})}
    if(!client)loadClient().catch(showError);
  });
}
function mountButton(){
  var theme=$('theme');if(!theme||$('accountBtn'))return;
  var b=el('button','theme account-btn');b.id='accountBtn';b.type='button';
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span class="dot" aria-hidden="true"></span>';
  b.onclick=function(){openPanel(b)};
  theme.parentNode.insertBefore(b,theme.nextSibling);
  paint();
}

mountButton();
var params=new URLSearchParams(location.search);
var hasSession=false;try{hasSession=!!localStorage.getItem(SESSION_KEY)}catch(e){}
if(params.has('code')||params.has('error_description')){
  loadClient().then(function(){if(user)toast('Signed in. Your saved palettes now sync.');else if(view.error)openPanel()}).catch(function(err){showError(err);openPanel()});
}else if(hasSession){
  loadClient().catch(showError);
}
if(SW.go==='account')openPanel();
})();
