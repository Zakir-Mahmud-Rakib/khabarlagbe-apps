import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { api } from './api';

// Google Maps in a WebView (key from the server, Leaflet/OSM fallback if Google is unavailable).
const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body,#m{height:100%;margin:0;background:#eef1e8}.leaflet-control-attribution{font-size:9px}
.pin{width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)}
.lbl{margin-top:2px;background:#fff;padding:1px 6px;border-radius:8px;font:700 11px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.3);white-space:nowrap}</style></head>
<body><div id="m"></div>
<script>
var API='https://api.khabarlagbe.com/api',DEF=[23.7461,90.3742];
var B=null,S=null,moveOn=false,fellBack=false;
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o));}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function pinHtml(m){return '<div style="display:flex;flex-direction:column;align-items:center"><div class="pin" style="background:'+esc(m.color)+'"></div>'+(m.label?'<div class="lbl">'+esc(m.label)+'</div>':'')+'</div>';}
function loadJs(src,ok,bad){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;document.head.appendChild(s);}
function mkLeaflet(cfg){
  var map=L.map('m',{zoomControl:false,attributionControl:true}).setView(DEF,15);
  L.tileLayer(cfg.tileUrl||'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:cfg.attribution||'&copy; OpenStreetMap'}).addTo(map);
  var layer=L.layerGroup().addTo(map);
  map.on('moveend',function(){var c=map.getCenter();onMove(c.lat,c.lng);});
  return {
    setView:function(a,b,z){map.setView([a,b],z);},
    clear:function(){layer.clearLayers();},
    marker:function(m){var ic=L.divIcon({className:'',html:pinHtml(m),iconSize:[70,36],iconAnchor:[35,9]});L.marker([m.lat,m.lng],{icon:ic}).addTo(layer);},
    line:function(p,dashed){L.polyline(p,dashed?{color:'#BF5600',weight:3,dashArray:'6 8'}:{color:'#BF5600',weight:5,opacity:.9}).addTo(layer);},
    fit:function(p,mz){map.fitBounds(p,{padding:[50,50],maxZoom:mz});}
  };
}
function mkGoogle(){
  var G=google.maps;
  var map=new G.Map(document.getElementById('m'),{center:{lat:DEF[0],lng:DEF[1]},zoom:15,disableDefaultUI:true,gestureHandling:'greedy',clickableIcons:false,keyboardShortcuts:false});
  var items=[];
  function HM(m){this.m=m;this.div=null;}
  HM.prototype=new G.OverlayView();
  HM.prototype.onAdd=function(){var d=document.createElement('div');d.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-9px)';d.innerHTML=pinHtml(this.m);this.div=d;this.getPanes().overlayMouseTarget.appendChild(d);};
  HM.prototype.draw=function(){var p=this.getProjection();if(!p||!this.div)return;var x=p.fromLatLngToDivPixel(new G.LatLng(this.m.lat,this.m.lng));this.div.style.left=x.x+'px';this.div.style.top=x.y+'px';};
  HM.prototype.onRemove=function(){if(this.div&&this.div.parentNode)this.div.parentNode.removeChild(this.div);this.div=null;};
  map.addListener('idle',function(){var c=map.getCenter();onMove(c.lat(),c.lng());});
  return {
    setView:function(a,b,z){map.setCenter({lat:a,lng:b});map.setZoom(z);},
    clear:function(){items.forEach(function(i){i.setMap(null);});items=[];},
    marker:function(m){var o=new HM(m);o.setMap(map);items.push(o);},
    line:function(p,dashed){var path=p.map(function(q){return {lat:q[0],lng:q[1]};});
      var o=dashed?new G.Polyline({path:path,map:map,strokeOpacity:0,icons:[{icon:{path:'M 0,-1 0,1',strokeOpacity:1,strokeColor:'#BF5600',strokeWeight:3,scale:2},offset:'0',repeat:'14px'}]}):new G.Polyline({path:path,map:map,strokeColor:'#BF5600',strokeOpacity:.9,strokeWeight:5});
      items.push(o);},
    fit:function(p,mz){var b=new G.LatLngBounds();p.forEach(function(q){b.extend({lat:q[0],lng:q[1]});});map.fitBounds(b,50);G.event.addListenerOnce(map,'idle',function(){if(map.getZoom()>mz)map.setZoom(mz);});}
  };
}
function onMove(a,b){if(moveOn)post({t:'move',lat:a,lng:b});}
function apply(s){
  moveOn=!!s.pick;
  if(s.center&&!window.__init){B.setView(s.center.lat,s.center.lng,s.zoom||16);window.__init=1;}
  B.clear();
  var pts=[];
  (s.markers||[]).forEach(function(m){B.marker(m);pts.push([m.lat,m.lng]);});
  var hasRoute=s.route&&s.route.length>1;
  if(hasRoute)B.line(s.route,false);
  else{var ln=(s.markers||[]).filter(function(m){return m.line;}).map(function(m){return [m.lat,m.lng];});if(ln.length>1)B.line(ln,true);}
  if(s.fit&&pts.length>1)B.fit(hasRoute?pts.concat(s.route):pts,17);
  else if(s.fit&&pts.length===1&&!window.__fit1){B.setView(pts[0][0],pts[0][1],16);window.__fit1=1;}
}
window.setState=function(s){S=s;if(B)apply(s);};
function start(b){B=b;if(S)apply(S);}
function toLeaflet(cfg){
  if(fellBack)return;fellBack=true;
  document.getElementById('m').innerHTML='';window.__init=0;window.__fit1=0;
  var css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
  loadJs('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',function(){start(mkLeaflet(cfg||{}));},function(){});
}
window.gm_authFailure=function(){toLeaflet(window.__cfg);};
function boot(){
  var done=0,cfg={};
  var t=setTimeout(function(){if(!done){done=1;toLeaflet(cfg);}},3000);
  fetch(API+'/config/map').then(function(r){return r.json();}).then(function(c){
    if(done)return;done=1;clearTimeout(t);cfg=c||{};window.__cfg=cfg;
    if(cfg.provider==='google'&&cfg.googleKey){
      window.__gmReady=function(){try{start(mkGoogle());}catch(e){toLeaflet(cfg);}};
      loadJs('https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(cfg.googleKey)+'&language=en&region=BD&callback=__gmReady',function(){},function(){toLeaflet(cfg);});
      setTimeout(function(){if(!B)toLeaflet(cfg);},9000);
    }else toLeaflet(cfg);
  }).catch(function(){if(done)return;done=1;clearTimeout(t);toLeaflet(cfg);});
}
boot();
post({t:'ready'});

</script></body></html>`;

const dist = (a, b) => 6371 * 2 * Math.asin(Math.sqrt(Math.sin(((b.lat - a.lat) * Math.PI) / 360) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(((b.lng - a.lng) * Math.PI) / 360) ** 2));

export default function JobMap({ rc, cc, pickup, shopWord = 'shop' }) {
  const [me, setMe] = useState(null);
  const [route, setRoute] = useState(null); // {points, km, minutes, road} for the current leg
  const ref = useRef(null);
  const ready = useRef(false);
  const lastAsk = useRef(null); // {from, to} of the last road-route request
  useEffect(() => { let sub = null; let dead = false; (async () => { try { let p = await Location.getForegroundPermissionsAsync(); if (p.status !== 'granted') p = await Location.requestForegroundPermissionsAsync(); if (p.status !== 'granted' || dead) return; sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 }, (l) => setMe({ lat: l.coords.latitude, lng: l.coords.longitude })); } catch {} })(); return () => { dead = true; if (sub) sub.remove(); }; }, []);
  const c = pickup ? rc : cc;
  const target = c ? { lat: c[1], lng: c[0], color: pickup ? '#F0801A' : '#C93A3F', label: pickup ? 'Pickup' : 'Customer' } : null;
  const markers = [...(me ? [{ ...me, color: '#2563EB', label: 'You' }] : []), ...(target ? [target] : [])];

  // Road route: asked once per leg, and again only after the rider has moved about 150 m (the server also caches it).
  const tKey = target ? `${target.lat},${target.lng}` : '';
  useEffect(() => {
    if (!me || !target) { setRoute(null); lastAsk.current = null; return; }
    const la = lastAsk.current;
    if (la && la.to === tKey && dist(la.from, me) < 0.15) return;
    lastAsk.current = { from: me, to: tKey };
    api.get(`/geo/route?fromLat=${me.lat}&fromLng=${me.lng}&toLat=${target.lat}&toLng=${target.lng}`).then((r) => setRoute(r)).catch(() => {});
  }, [me && me.lat, me && me.lng, tKey]);

  const km = me && target ? (route ? route.km : dist(me, target)).toFixed(1) : null;
  const mins = route && route.road ? route.minutes : null;
  const line = route && route.road ? route.points : null;
  const key = JSON.stringify([markers, line && line.length]);
  const push = () => { if (ready.current) ref.current?.injectJavaScript(`window.setState(${JSON.stringify({ markers: markers.map((m) => ({ ...m, line: true })), route: line, fit: true })});true;`); };
  useEffect(push, [key]);
  return (<View style={{ height: 260, borderRadius: 18, overflow: 'hidden', marginTop: 14, backgroundColor: '#eef1e8' }}><WebView ref={ref} originWhitelist={['*']} source={{ html: HTML, baseUrl: 'https://khabarlagbe.com' }} javaScriptEnabled domStorageEnabled scrollEnabled={false} nestedScrollEnabled onMessage={(e) => { try { const m = JSON.parse(e.nativeEvent.data); if (m.t === 'ready') { ready.current = true; push(); } } catch {} }} /><View style={{ position: 'absolute', left: 10, bottom: 10, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}><Text style={{ fontWeight: '800' }}>{me ? (km ? `${km} km${mins ? ` · ${mins} min` : ''} to ${pickup ? shopWord : 'customer'}` : 'Live location on') : 'Finding your location...'}</Text></View></View>);
}
