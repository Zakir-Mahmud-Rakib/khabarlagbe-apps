import { useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Linking, Pressable, Switch, Text, View } from 'react-native';
import { Ionicons } from '../../src/Icon';
import { WebView } from 'react-native-webview';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { Card, Empty, ErrorText } from '../../src/ui';
import { colors } from '../../src/theme';

const HTML = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#m{height:100%;margin:0}</style></head><body><div id="m"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var map=L.map('m').setView([23.8103,90.4125],12);
(function(){var d=0,O='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';function add(u,a){if(d)return;d=1;L.tileLayer(u,{maxZoom:19,attribution:a}).addTo(map);}var t=setTimeout(function(){add(O,'&copy; OpenStreetMap');},2500);fetch('https://api.khabarlagbe.com/api/config/map').then(function(r){return r.json();}).then(function(c){clearTimeout(t);add(c.tileUrl||O,c.attribution||'&copy; OpenStreetMap');}).catch(function(){clearTimeout(t);add(O,'&copy; OpenStreetMap');});})();
var layer=L.layerGroup().addTo(map),fitted=false;
function ic(c,busy){return L.divIcon({className:'',html:'<div style="width:22px;height:22px;border-radius:50%;background:'+c+';border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4)'+(busy?';outline:3px solid #B31942':'')+'"></div>',iconSize:[22,22],iconAnchor:[11,11]})}
window.setRiders=function(a){layer.clearLayers();var p=[];a.forEach(function(r){L.marker([r.lat,r.lng],{icon:ic(r.color,r.busy)}).bindTooltip(r.name).addTo(layer);p.push([r.lat,r.lng])});if(!fitted&&p.length){map.fitBounds(p,{padding:[40,40],maxZoom:16});fitted=true}};
window.focusOn=function(lat,lng){map.setView([lat,lng],16)};
</script></body></html>`;

const COLOR = { live: '#1F8A4C', stale: '#D98A00', offline: '#8A8A8A', none: '#8A8A8A' };
const LABEL = { live: 'Live', stale: 'No update', offline: 'Offline', none: 'No location' };
const stateOf = (r, now) => {
  if (r.lat == null) return 'none';
  if (!r.online) return 'offline';
  return (now - new Date(r.at).getTime()) / 1000 <= 120 ? 'live' : 'stale';
};
const ago = (at, now) => {
  if (!at) return 'never';
  const s = Math.max(0, Math.round((now - new Date(at).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

export default function Riders() {
  const [focused, setFocused] = useState(true);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const { data, error, refreshing, refresh } = useLoad('/admin/riders/live', focused ? 8000 : 0);
  const params = useLocalSearchParams();
  const [onlyOn, setOnlyOn] = useState(false);
  useEffect(() => {
    if (params.on) setOnlyOn(params.on === '1');
  }, [params.on]);
  const web = useRef(null);
  const [ready, setReady] = useState(false);
  const now = data?.now || Date.now();
  const rank = ['live', 'stale', 'offline', 'none'];
  const list = (data?.riders || []).filter((r) => !onlyOn || r.online).sort((a, b) => rank.indexOf(stateOf(a, now)) - rank.indexOf(stateOf(b, now)));

  useEffect(() => { if (!focused) setReady(false); }, [focused]);
  useEffect(() => {
    if (!ready || !web.current) return;
    const pts = list.filter((r) => r.lat != null).map((r) => ({ name: r.name, lat: r.lat, lng: r.lng, color: COLOR[stateOf(r, now)], busy: !!r.job }));
    web.current.injectJavaScript(`window.setRiders(${JSON.stringify(pts)});true;`);
  }, [data, onlyOn, ready]);

  return (
    <Screen title="Riders" sub="Live map, updates every 8 seconds" refreshing={refreshing} onRefresh={refresh}>
      <View style={{ height: 320, borderRadius: 24, overflow: 'hidden', marginBottom: 12, backgroundColor: '#E9EFE4' }}>
        {focused ? <WebView ref={web} originWhitelist={['*']} source={{ html: HTML }} onLoadEnd={() => setReady(true)} onRenderProcessGone={() => setReady(false)} javaScriptEnabled nestedScrollEnabled /> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ flex: 1, color: colors.muted, fontSize: 12 }}>Red ring = carrying an order</Text>
        <Text style={{ marginRight: 8, color: colors.text, fontWeight: '600' }}>Online only</Text>
        <Switch value={onlyOn} onValueChange={setOnlyOn} trackColor={{ true: colors.primary }} />
      </View>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <Empty icon="⏳" text="Loading…" />}
      {data && !list.length && <Empty icon="🏍️" text="No riders" />}
      {list.map((r) => {
        const st = stateOf(r, now);
        return (
          <Pressable key={r._id} onPress={() => r.lat != null && web.current?.injectJavaScript(`window.focusOn(${r.lat},${r.lng});true;`)}>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: COLOR[st] + '22', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: COLOR[st], fontWeight: '800', fontSize: 16 }}>{(r.name || '?').trim().charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{r.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{[r.vehicle, r.plate].filter(Boolean).join(' · ') || r.phone}</Text>
                </View>
                <View style={{ backgroundColor: COLOR[st] + '22', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ color: COLOR[st], fontWeight: '800', fontSize: 12 }}>● {LABEL[st]}</Text>
                </View>
              </View>
              <Text style={{ color: colors.text, fontSize: 13, marginTop: 10 }}>Last location: {ago(r.at, now)}{r.job ? ` · Order ${r.job.orderNo}` : ''}</Text>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                {r.phone ? (
                  <Pressable onPress={() => Linking.openURL(`tel:${r.phone}`)} style={{ flex: 1, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Ionicons name="call" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800' }}>Call</Text>
                  </Pressable>
                ) : null}
                {r.lat != null ? (
                  <Pressable onPress={() => Linking.openURL(`https://www.google.com/maps?q=${r.lat},${r.lng}`)} style={{ flex: 1, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Ionicons name="navigate" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800' }}>Maps</Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
