/* Only loaded inside the Pigmo app (added by app/scripts/build-www.mjs, never on the website).
   Opens palettes handed over by the home-screen widget: pigmo://palette/RRGGBB-RRGGBB-... */
(function(){
var C=window.Capacitor;
if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
document.documentElement.classList.add('native-app');

function open(url){
  var m=/^pigmo:\/\/palette\/([0-9a-f]{6}(?:-[0-9a-f]{6})*)/i.exec(url||'');
  if(!m)return;
  var hash='#'+m[1].toUpperCase();
  if(/(^|\/)(index\.html)?$/.test(location.pathname)){if(location.hash!==hash)location.hash=hash}
  else location.href='index.html'+hash;
}
var App=C.Plugins&&C.Plugins.App;
if(!App)return;
App.addListener('appUrlOpen',function(e){open(e.url)});
App.getLaunchUrl().then(function(r){if(r&&r.url)open(r.url)}).catch(function(){});
})();
