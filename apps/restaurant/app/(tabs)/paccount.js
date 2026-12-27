import { useCallback, useState } from 'react';
import { Image, RefreshControl, ScrollView, Text, View, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { P, PCard, PPill, bn, tk } from '../../src/pharma';

function Row({ icon, label, sub, onPress, danger }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: P.line }}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: danger ? P.redBg : P.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color={danger ? P.red : P.primary} /></View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ fontWeight: '800', color: danger ? P.red : P.ink }}>{label}</Text>
        {sub ? <Text style={{ color: P.muted, fontSize: 12, marginTop: 1 }}>{sub}</Text> : null}
      </View>
      {danger ? null : <Ionicons name="chevron-forward" size={18} color={P.muted} />}
    </Pressable>
  );
}

const hhmm = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h < 12 ? 'সকাল' : h < 17 ? 'বিকাল' : 'রাত'} ${bn(h % 12 || 12)}:${bn(String(m).padStart(2, '0'))}`; };

export default function PharmacyAccount() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const [shop, setShop] = useState(null);
  const [acc, setAcc] = useState(null);
  const load = useCallback(() => {
    api.get('/restaurants/me/profile').then((d) => setShop(d.restaurant)).catch(() => {});
    api.get('/accounts/my').then(setAcc).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const st = shop?.kyc?.status || 'none';
  const kycText = st === 'approved' ? 'সব ডকুমেন্ট অনুমোদিত' : st === 'pending' ? 'যাচাই চলছে' : st === 'rejected' ? 'ডকুমেন্ট আবার দিতে হবে' : 'ডকুমেন্ট জমা দিন';
  return (
    <ScrollView style={{ flex: 1, backgroundColor: P.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 100 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: P.ink, marginBottom: 12 }}>অ্যাকাউন্ট</Text>
      <PCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: P.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{shop?.logo ? <Image source={{ uri: shop.logo }} style={{ width: 52, height: 52 }} /> : <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{(shop?.name || 'ফ').trim().charAt(0)}</Text>}</View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: P.ink }}>{shop?.name || ' '}</Text>
          {shop?.address ? <Text style={{ color: P.muted, fontSize: 12 }} numberOfLines={1}>{shop.address}</Text> : null}
          <View style={{ marginTop: 4 }}>{st === 'approved' ? <PPill text="যাচাইকৃত" color={P.green} bg={P.greenBg} /> : <PPill text={st === 'pending' ? 'যাচাই চলছে' : 'যাচাই বাকি'} color={P.amber} bg={P.amberBg} />}</View>
        </View>
      </PCard>
      <Pressable onPress={() => router.push('/pledger')}>
        <View style={{ backgroundColor: P.primary, borderRadius: 18, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12 }}>{(acc?.balance || 0) < 0 ? 'প্ল্যাটফর্মকে দিতে হবে' : 'প্ল্যাটফর্মের কাছে পাবেন'}</Text>
            <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{tk(Math.abs(acc?.balance || 0))}</Text>
          </View>
          <Text style={{ color: '#fff', fontWeight: '800' }}>হিসাব দেখুন ›</Text>
        </View>
      </Pressable>
      <PCard style={{ paddingVertical: 2 }}>
        <Row icon="storefront-outline" label="দোকান প্রোফাইল ও লোগো" sub="নাম, লোগো, ঠিকানা, ফোন" onPress={() => router.push('/restaurant')} />
        <Row icon="shield-checkmark-outline" label="KYC যাচাই" sub={kycText} onPress={() => router.push('/restaurant')} />
        <Row icon="time-outline" label="দোকানের সময়" sub={shop?.openingTime ? `${hhmm(shop.openingTime)} থেকে ${hhmm(shop.closingTime)}` : 'সময় ঠিক করুন'} onPress={() => router.push('/restaurant')} />
        <Row icon="receipt-outline" label="হিসাব ও লেনদেন" sub="কমিশন, পেআউট, ইতিহাস" onPress={() => router.push('/pledger')} />
        <Row icon="chatbubbles-outline" label="সাপোর্ট" sub="অ্যাপের মেসেজ, অর্ডার রেফারেন্সসহ" onPress={() => router.push('/support')} />
        <Row icon="log-out-outline" label="লগ আউট" danger onPress={logout} />
      </PCard>
    </ScrollView>
  );
}
