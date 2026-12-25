import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';

const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#m{height:100%;margin:0}.pin{width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)}</style></head><body><div id="m"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>var map=L.map('m',{zoomControl:false}).setView([23.7461,90.3742],15);(function(){var d=0,O='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';function add(u,a){if(d)return;d=1;L.tileLayer(u,{maxZoom:19,attribution:a}).addTo(map);}var t=setTimeout(function(){add(O,'&copy; OpenStreetMap');},2500);fetch('https://api.khabarlagbe.com/api/config/map').then(function(r){return r.json();}).then(function(c){clearTimeout(t);add(c.tileUrl||O,c.attribution||'&copy; OpenStreetMap');}).catch(function(){clearTimeout(t);add(O,'&copy; OpenStreetMap');});})();var layer=L.layerGroup().addTo(map);window.setState=function(s){layer.clearLayers();var pts=[];(s.markers||[]).forEach(function(m){var ic=L.divIcon({className:'',html:'<div style="display:flex;flex-direction:column;align-items:center"><div class="pin" style="background:'+m.color+'"></div><div style="margin-top:2px;background:#fff;padding:1px 6px;border-radius:8px;font:700 11px sans-serif;white-space:nowrap">'+m.label+'</div></div>',iconSize:[70,36],iconAnchor:[35,9]});L.marker([m.lat,m.lng],{icon:ic}).addTo(layer);pts.push([m.lat,m.lng]);});if(pts.length>1){L.polyline(pts,{color:'#BF5600',weight:3,dashArray:'6 8'}).addTo(layer);map.fitBounds(pts,{padding:[50,50],maxZoom:17});}else if(pts.length===1)map.setView(pts[0],16);};window.ReactNativeWebView.postMessage('ready');</script></body></html>`;

export default function JobMap({ rc, cc, pickup, shopWord = 'shop' }) {
  const [me, setMe] = useState(null);
  const ref = useRef(null);
  const ready = useRef(false);
  useEffect(() => { let sub = null; let dead = false; (async () => { try { let p = await Location.getForegroundPermissionsAsync(); if (p.status !== 'granted') p = await Location.requestForegroundPermissionsAsync(); if (p.status !== 'granted' || dead) return; sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 }, (l) => setMe({ lat: l.coords.latitude, lng: l.coords.longitude })); } catch {} })(); return () => { dead = true; if (sub) sub.remove(); }; }, []);
  const c = pickup ? rc : cc;
  const target = c ? { lat: c[1], lng: c[0], color: pickup ? '#F0801A' : '#C93A3F', label: pickup ? 'Pickup' : 'Customer' } : null;
  const markers = [...(me ? [{ ...me, color: '#2563EB', label: 'You' }] : []), ...(target ? [target] : [])];
  const km = me && target ? (6371 * 2 * Math.asin(Math.sqrt(Math.sin(((target.lat - me.lat) * Math.PI) / 360) ** 2 + Math.cos((me.lat * Math.PI) / 180) * Math.cos((target.lat * Math.PI) / 180) * Math.sin(((target.lng - me.lng) * Math.PI) / 360) ** 2))).toFixed(1) : null;
  const key = JSON.stringify(markers);
  const push = () => { if (ready.current) ref.current?.injectJavaScript(`window.setState(${JSON.stringify({ markers })});true;`); };
  useEffect(push, [key]);
  return (<View style={{ height: 260, borderRadius: 18, overflow: 'hidden', marginTop: 14, backgroundColor: '#eef1e8' }}><WebView ref={ref} originWhitelist={['*']} source={{ html: HTML, baseUrl: 'https://khabarlagbe.com' }} javaScriptEnabled domStorageEnabled scrollEnabled={false} nestedScrollEnabled onMessage={(e) => { if (e.nativeEvent.data === 'ready') { ready.current = true; push(); } }} /><View style={{ position: 'absolute', left: 10, bottom: 10, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}><Text style={{ fontWeight: '800' }}>{me ? (km ? `${km} km to ${pickup ? shopWord : 'customer'}` : 'Live location on') : 'Finding your location...'}</Text></View></View>);
}
