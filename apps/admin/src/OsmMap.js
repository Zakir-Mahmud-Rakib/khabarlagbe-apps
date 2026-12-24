import { useEffect, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';

// OpenStreetMap + Leaflet inside a WebView: same map the website uses, no Google key needed.
// props: center {lat,lng}, zoom, markers [{id,lat,lng,color}], fit (fit all markers), onMoveEnd({lat,lng}), style
const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>html,body,#m{height:100%;margin:0;background:#eef1e8}.leaflet-control-attribution{font-size:9px}
.pin{width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)}</style></head>
<body><div id="m"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var map=L.map('m',{zoomControl:false,attributionControl:true}).setView([23.7461,90.3742],16);
(function(){var d=0,O='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';function add(u,a){if(d)return;d=1;L.tileLayer(u,{maxZoom:19,attribution:a}).addTo(map);}var t=setTimeout(function(){add(O,'&copy; OpenStreetMap');},2500);fetch('https://api.khabarlagbe.com/api/config/map').then(function(r){return r.json();}).then(function(c){clearTimeout(t);add(c.tileUrl||O,c.attribution||'&copy; OpenStreetMap');}).catch(function(){clearTimeout(t);add(O,'&copy; OpenStreetMap');});})();
var layer=L.layerGroup().addTo(map);var moveOn=false;
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o));}
map.on('moveend',function(){if(moveOn){var c=map.getCenter();post({t:'move',lat:c.lat,lng:c.lng});}});
window.setState=function(s){
  moveOn=!!s.pick;
  if(s.center&&!window.__init){map.setView([s.center.lat,s.center.lng],s.zoom||16);window.__init=1;}
  layer.clearLayers();
  var pts=[];
  (s.markers||[]).forEach(function(m){
    var ic=L.divIcon({className:'',html:'<div style="display:flex;flex-direction:column;align-items:center"><div class="pin" style="background:'+m.color+'"></div>'+(m.label?'<div style="margin-top:2px;background:#fff;padding:1px 6px;border-radius:8px;font:700 11px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.3);white-space:nowrap">'+m.label+'</div>':'')+'</div>',iconSize:[70,36],iconAnchor:[35,9]});
    L.marker([m.lat,m.lng],{icon:ic}).addTo(layer);pts.push([m.lat,m.lng]);
  });
  var ln=(s.markers||[]).filter(function(m){return m.line;}).map(function(m){return [m.lat,m.lng];});if(ln.length>1)L.polyline(ln,{color:'#BF5600',weight:3,dashArray:'6 8'}).addTo(layer);
  if(s.fit&&pts.length>1)map.fitBounds(pts,{padding:[50,50],maxZoom:17});
  else if(s.fit&&pts.length===1&&!window.__fit1){map.setView(pts[0],16);window.__fit1=1;}
};
post({t:'ready'});
</script></body></html>`;

export default function OsmMap({ center, zoom = 16, markers = [], fit = false, pick = false, onMoveEnd, style }) {
  const ref = useRef(null);
  const ready = useRef(false);
  const first = useRef(center);
  const state = useMemo(() => ({ center: first.current, zoom, markers, fit, pick }), [zoom, JSON.stringify(markers), fit, pick]);

  const push = () => {
    if (ready.current) ref.current?.injectJavaScript(`window.setState(${JSON.stringify(state)});true;`);
  };
  useEffect(push, [state]);

  return (
    <WebView
      ref={ref}
      style={[{ flex: 1, backgroundColor: '#eef1e8' }, style]}
      originWhitelist={['*']}
      source={{ html: HTML, baseUrl: 'https://khabarlagbe.com' }}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      nestedScrollEnabled
      onMessage={(e) => {
        try {
          const m = JSON.parse(e.nativeEvent.data);
          if (m.t === 'ready') {
            ready.current = true;
            push();
          } else if (m.t === 'move') onMoveEnd?.({ lat: m.lat, lng: m.lng });
        } catch {}
      }}
    />
  );
}
