import { useCallback, useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, Switch, Text, View, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { useOrders } from '../../src/orders';
import { P, PCard, bn, tk, minsLeft } from '../../src/pharma';

function Tile({ n, label, tint }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: P.line }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: tint || P.primary }}>{bn(n)}</Text>
      <Text style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

// Pharmacy home: shop status, today at a glance, newest prescription requests, money due.
export default function PharmacyHome() {
  const router = useRouter();
  const [shop, setShop] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [bids, setBids] = useState(0);
  const [acc, setAcc] = useState(null);
  const [now, setNow] = useState(Date.now());
  const { orders, load: loadOrders } = useOrders();
  const load = useCallback(async () => {
    api.get('/restaurants/me/profile').then((d) => setShop(d.restaurant)).catch(() => {});
    api.get('/pharmacy/requests?tab=new').then((d) => setFresh(d.requests)).catch(() => setFresh([]));
    api.get('/pharmacy/requests?tab=bid').then((d) => setBids(d.requests.filter((r) => new Date(r.biddingEndsAt).getTime() > Date.now()).length)).catch(() => {});
    api.get('/accounts/my').then(setAcc).catch(() => {});
    loadOrders();
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  useEffect(() => {
    let off;
    try { const s = getSocket(); const h = () => load(); s?.on?.('rx:new', h); off = () => s?.off?.('rx:new', h); } catch {}
    return () => off && off();
  }, [load]);
  const toggle = async (v) => {
    setShop((s) => ({ ...s, isOpen: v }));
    try { const d = await api.patch('/restaurants/me/open', { isOpen: v }); setShop(d.restaurant); } catch { setShop((s) => ({ ...s, isOpen: !v })); }
  };
  const open = (fresh || []).filter((r) => new Date(r.biddingEndsAt).getTime() > now);
  const today = (orders || []).filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString()).length;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: P.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 100 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {shop?.logo ? <Image source={{ uri: shop.logo }} style={{ width: 52, height: 52, borderRadius: 14, marginRight: 12, backgroundColor: P.soft }} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={{ color: P.muted, fontSize: 12, fontWeight: '700' }}>ফার্মেসি অ্যাপ</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: P.ink }} numberOfLines={1}>{shop?.name || ' '}</Text>
        </View>
      </View>
      {shop?.address ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}><Ionicons name="location-outline" size={14} color={P.muted} /><Text style={{ color: P.muted, fontSize: 12 }} numberOfLines={1}>{shop.address}</Text></View> : null}
      <View style={{ marginTop: 14, backgroundColor: shop?.isOpen ? P.greenBg : P.soft, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name={shop?.isOpen ? 'checkmark-circle' : 'moon'} size={22} color={shop?.isOpen ? P.green : P.muted} />
        <Text style={{ flex: 1, marginLeft: 10, fontWeight: '800', color: shop?.isOpen ? P.green : P.muted }}>{shop?.isOpen ? 'দোকান এখন খোলা (অনুরোধ নিচ্ছে)' : 'দোকান বন্ধ, নতুন অনুরোধ আসবে না'}</Text>
        {shop ? <Switch value={!!shop.isOpen} onValueChange={toggle} trackColor={{ true: P.primary, false: '#C9C7E0' }} thumbColor="#fff" /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}>
        <Tile n={open.length} label="নতুন অনুরোধ" />
        <Tile n={bids} label="চলমান বিড" tint={P.amber} />
        <Tile n={today} label="আজকের অর্ডার" tint={P.green} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: P.ink }}>নতুন প্রেসক্রিপশন অনুরোধ</Text>
        <Pressable onPress={() => router.push('/rx')}><Text style={{ color: P.primary, fontWeight: '800' }}>সব দেখুন</Text></Pressable>
      </View>
      {fresh && open.length === 0 ? <PCard><Text style={{ color: P.muted }}>এখন কোনো নতুন অনুরোধ নেই। অনুরোধ এলে ঘণ্টা বাজবে।</Text></PCard> : null}
      {open.slice(0, 3).map((r) => (
        <Pressable key={r._id} onPress={() => router.push(`/rx/${r._id}`)}>
          <PCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: P.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="document-text" size={22} color={P.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: P.ink }}>অনুরোধ #{bn(r.reqNo)}</Text>
              <Text style={{ color: P.muted, fontSize: 12 }}>{r.wanted?.length ? `${bn(r.wanted.length)}টি ওষুধ` : 'প্রেসক্রিপশনের ছবি'}{r.days ? ` · ${bn(r.days)} দিন` : ''} · {bn(r.distanceKm)} কিমি</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}><Ionicons name="time-outline" size={14} color={P.amber} /><Text style={{ color: P.amber, fontWeight: '700', fontSize: 12 }}>{minsLeft(new Date(r.biddingEndsAt).getTime() - now)}</Text></View>
          </PCard>
        </Pressable>
      ))}
      <Pressable onPress={() => router.push('/pledger')}>
        <View style={{ backgroundColor: P.primary, borderRadius: 20, padding: 18, marginTop: 6, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', right: -30, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.1)' }} />
          <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12 }}>প্ল্যাটফর্মের কাছে পাবেন</Text>
          <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginVertical: 4 }}>{tk(Math.max(0, acc?.balance || 0))}</Text>
          <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12 }}>পেআউট মাস শেষে · হিসাব দেখুন ›</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}
