import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { colors, modes, taka } from '../../src/theme';
import { useT } from '../../src/i18n';
import { useKind } from '../../src/kind';

const M = modes.medicine;
const SORTS = [['price', 'Lowest price'], ['eta', 'Fastest'], ['rating', 'Top rated']];

const mmss = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export default function MedicineRequest() {
  useKind('medicine');
  const t = useT();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const [sort, setSort] = useState('price');
  const [open, setOpen] = useState(null); // bid _id being viewed
  const [busy, setBusy] = useState(false);
  const [off, setOff] = useState({}); // { [bidId]: { [lineIndex]: true } } lines the customer removed
  const [now, setNow] = useState(Date.now());
  const [allWanted, setAllWanted] = useState(false);
  const timer = useRef();

  const load = useCallback(async () => {
    try { setR((await api.get('/rx/' + id)).request); setErr(''); } catch (e) { setErr(e.message); }
  }, [id]);
  useFocusEffect(useCallback(() => {
    load();
    timer.current = setInterval(() => { load(); }, 8000);
    return () => clearInterval(timer.current);
  }, [load]));
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  if (!r) return <View style={{ flex: 1, backgroundColor: colors.page, justifyContent: 'center' }}>{err ? <Text style={{ textAlign: 'center', color: colors.danger, padding: 24 }}>{err}</Text> : <ActivityIndicator color={M.accent} />}</View>;

  const bidding = r.status === 'open' && now < new Date(r.biddingEndsAt).getTime();
  const bids = r.bids.filter((b) => b.status === 'active').slice().sort((a, b) => sort === 'price' ? a.total - b.total : sort === 'eta' ? (a.etaMinutes || 999) - (b.etaMinutes || 999) : (b.pharmacy.rating || 0) - (a.pharmacy.rating || 0));
  const lowest = bids.length ? Math.min(...bids.map((b) => b.total)) : null;
  const chosen = r.bids.find((b) => b.status === 'chosen');

  const gone = (b) => off[b._id] || {};
  const keptTotal = (b) => b.items.reduce((s, i, k) => s + (gone(b)[k] ? 0 : i.unitPrice * i.qty), 0) + (b.deliveryFee || 0);
  const keptCount = (b) => b.items.filter((_, k) => !gone(b)[k]).length;
  const toggle = (b, k) => setOff((o) => ({ ...o, [b._id]: { ...(o[b._id] || {}), [k]: !(o[b._id] || {})[k] } }));
  const accept = (b) => keptCount(b) === 0 ? Alert.alert(t('Keep at least one medicine')) : Alert.alert(t('Check before you order'), `${keptCount(b)} ${t('of')} ${b.items.length} ${t('medicines')} · ${t('Cash on delivery')}\n${b.items.map((i, k) => gone(b)[k] ? null : `${i.qty} × ${i.name} ${i.strength || ''} — ${taka(i.unitPrice * i.qty)}`).filter(Boolean).join('\n')}\n${t('Delivery')} ${taka(b.deliveryFee)}\n${t('Total')} ${taka(keptTotal(b))}`, [
    { text: t('Go back and change'), style: 'cancel' },
    { text: t('Confirm order'), onPress: async () => {
      setBusy(true);
      try { const d = await api.post(`/rx/${r._id}/accept`, { bidId: b._id, excluded: b.items.map((_, k) => k).filter((k) => gone(b)[k]) }); router.replace(`/order/${d.order._id}`); }
      catch (e) { Alert.alert(t('Could not order'), e.message); load(); } finally { setBusy(false); }
    } },
  ]);
  const cancel = () => Alert.alert(t('Cancel this request?'), '', [
    { text: t('No'), style: 'cancel' },
    { text: t('Yes, cancel'), style: 'destructive', onPress: async () => { try { await api.post(`/rx/${r._id}/cancel`); load(); } catch (e) { Alert.alert(t('Could not cancel'), e.message); } } },
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={colors.text} /></Pressable>
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginLeft: 4 }}>{r.reqNo}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <View style={{ backgroundColor: '#25236B', borderRadius: 22, padding: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>{r.images.length ? t('Prescription') : t('Medicine list')}{r.days ? ` · ${t('{n} days', { n: r.days })}` : ''}</Text>
            {r.status === 'accepted' ? <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' }}>✓ {t('Ordered')}</Text> : null}
          </View>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 6 }}>
            {r.status === 'accepted' ? t('You ordered this') : r.status === 'cancelled' ? t('Cancelled') : r.status === 'expired' ? t('Time is over') : bidding ? t('Pharmacies are sending prices') : t('Choose an offer')}
          </Text>
          {r.status === 'accepted' && chosen ? (
            <View style={{ marginTop: 14, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, padding: 10, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{chosen.pharmacy.logo ? <Image source={{ uri: chosen.pharmacy.logo }} style={{ width: 36, height: 36 }} /> : <Ionicons name="storefront" size={19} color={M.accent} />}</View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>{chosen.pharmacy.name}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>{t('{n} medicines', { n: chosen.items.length })} · {t('Cash on delivery')}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 10 }}>{t('Total')}</Text>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>{taka(chosen.total)}</Text>
              </View>
            </View>
          ) : null}
          {r.status === 'open' ? (
            <View style={{ marginTop: 12, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, padding: 10, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 4, borderColor: 'rgba(255,255,255,0.25)', borderTopColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{mmss(new Date(bidding ? r.biddingEndsAt : r.chooseUntil).getTime() - now)}</Text>
              </View>
              <Text style={{ color: '#fff', fontSize: 13, flex: 1, marginLeft: 12 }}>{bidding ? t('Time left to get prices') : t('Pick before')}</Text>
            </View>
          ) : null}
        </View>

        {r.status === 'accepted' ? (
          <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginTop: 12, flexDirection: 'row' }}>
            {[['Request', 1], ['Pharmacy', 1], ['Order', 1], ['Delivery', 0]].map(([lb, done], k) => (
              <View key={lb} style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: k <= 2 ? M.accent : '#E2E0F0', backgroundColor: done ? M.accent : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                  {done ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                </View>
                <Text style={{ fontSize: 10.5, marginTop: 5, color: k === 2 ? colors.text : colors.muted, fontWeight: k === 2 ? '800' : '500' }}>{t(lb)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {r.wanted.length > 0 && (
          <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginTop: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{ fontWeight: '800', fontSize: 14, color: colors.text }}>{t('You asked for')}</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: M.accent }}>{t('{n} medicines', { n: r.wanted.length })}</Text>
            </View>
            {(allWanted ? r.wanted : r.wanted.slice(0, 4)).map((w, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: '#E2E0F0' }}>
                <View style={{ minWidth: 36, height: 28, borderRadius: 9, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: M.accent, fontWeight: '800', fontSize: 12 }}>{w.qty}×</Text></View>
                <Text style={{ flex: 1, marginLeft: 10, fontSize: 13, fontWeight: '700', color: colors.text }} numberOfLines={1}>{w.name} {w.strength}</Text>
                <Text style={{ fontSize: 11.5, color: colors.muted }}>{w.form}</Text>
              </View>
            ))}
            {r.wanted.length > 4 ? (
              <Pressable onPress={() => setAllWanted((v) => !v)} style={{ paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E2E0F0', alignItems: 'center' }}>
                <Text style={{ color: M.accent, fontWeight: '700', fontSize: 12.5 }}>{allWanted ? t('Show less') : t('Show {n} more', { n: r.wanted.length - 4 })}</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        {r.status === 'accepted' && chosen ? (
          <Pressable onPress={() => router.replace(`/order/${chosen.order || r.order}`)} style={{ marginTop: 14, height: 52, borderRadius: 16, backgroundColor: M.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
            <Ionicons name="bicycle" size={20} color="#fff" style={{ marginRight: 8 }} /><Text style={{ color: '#fff', fontWeight: '800' }}>{t('Track your order')}</Text>
          </Pressable>
        ) : null}

        {r.status === 'open' || r.status === 'expired' ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 8 }}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{t('{n} offers', { n: bids.length })}</Text>
              {bidding ? <Text style={{ fontSize: 12, color: colors.muted }}>{t('More may arrive')}</Text> : null}
            </View>
            {bids.length > 1 && (
              <View style={{ flexDirection: 'row', marginBottom: 10 }}>
                {SORTS.map(([k, lb]) => (
                  <Pressable key={k} onPress={() => setSort(k)} style={{ paddingHorizontal: 14, height: 36, borderRadius: 8, marginRight: 8, justifyContent: 'center', backgroundColor: sort === k ? M.accent : '#fff', borderWidth: 1, borderColor: sort === k ? M.accent : '#E7E3EE' }}>
                    <Text style={{ fontWeight: sort === k ? '700' : '400', color: sort === k ? '#fff' : colors.text, fontSize: 13 }}>{t(lb)}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {bids.length === 0 ? <Text style={{ color: colors.muted, marginTop: 6 }}>{r.status === 'expired' ? t('No pharmacy sent a price in time.') : t('Waiting for the first price…')}</Text> : null}
            {bids.map((b) => {
              const expanded = open === b._id;
              return (
                <View key={b._id} style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: b.total === lowest ? 2 : 1, borderColor: b.total === lowest ? M.accent : '#E7E3EE', padding: 14, marginBottom: 12 }}>
                  {b.total === lowest && bids.length > 1 ? <Text style={{ position: 'absolute', top: -10, left: 14, backgroundColor: M.accent, color: '#fff', fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' }}>{t('Lowest price')}</Text> : null}
                  <Pressable onPress={() => setOpen(expanded ? null : b._id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{b.pharmacy.logo ? <Image source={{ uri: b.pharmacy.logo }} style={{ width: 44, height: 44 }} /> : <Ionicons name="storefront" size={22} color={M.accent} />}</View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={{ fontWeight: '700', color: colors.text }}>{b.pharmacy.name}</Text>
                      <Text style={{ fontSize: 12, color: colors.muted }}>{b.pharmacy.rating ? `★ ${Number(b.pharmacy.rating).toFixed(1)} · ` : ''}{b.pharmacy.distanceKm != null ? `${b.pharmacy.distanceKm} km · ` : ''}{t('Delivery')} {b.etaMinutes} {t('min')}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 20, fontWeight: '800', color: '#25236B' }}>{taka(keptTotal(b))}</Text>
                      <Text style={{ fontSize: 11, color: colors.muted }}>{t('with delivery')}</Text>
                    </View>
                  </Pressable>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: b.allAvailable ? '#14633A' : '#7A5200', backgroundColor: b.allAvailable ? '#E6F3EC' : '#FFF1D6', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' }}>{b.allAvailable ? t('All medicines available') : t('{n} substitute', { n: b.substitutes })}</Text>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{t('Medicines')} {taka(b.medicineTotal)} + {t('Delivery')} {taka(b.deliveryFee)}</Text>
                  </View>
                  <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: '#EFE7DF', paddingTop: 6 }}>
                    <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 2 }}>{t('Untick any medicine you do not want')}</Text>
                    {b.items.map((i, k) => {
                      const dropped = !!gone(b)[k];
                      return (
                        <Pressable key={k} onPress={() => toggle(b, k)} accessibilityRole="checkbox" accessibilityState={{ checked: !dropped }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 6, borderTopWidth: k ? 1 : 0, borderTopColor: '#EFE7DF' }}>
                          <Ionicons name={dropped ? 'square-outline' : 'checkbox'} size={24} color={dropped ? colors.muted : M.accent} />
                          <View style={{ flex: 1, marginHorizontal: 10 }}>
                            <Text style={{ fontWeight: '700', color: dropped ? colors.muted : colors.text, textDecorationLine: dropped ? 'line-through' : 'none' }}>{i.qty} × {i.name} {i.strength}{i.substitute ? `  (${t('substitute')})` : ''}</Text>
                            <Text style={{ fontSize: 12, color: colors.muted }}>{dropped ? t('Removed') : `${taka(i.unitPrice)} × ${i.qty}`}{!dropped && i.instruction ? ` · ${i.instruction}` : ''}</Text>
                            {i.extra && !dropped ? <Text style={{ fontSize: 12, color: '#7A5200', backgroundColor: '#FFF1D6', alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginTop: 3, overflow: 'hidden' }}>{t('You did not ask for this')}{i.extraReason ? `: ${i.extraReason}` : ''}</Text> : null}
                          </View>
                          <Text style={{ fontWeight: '700', color: dropped ? colors.muted : colors.text }}>{dropped ? '—' : taka(i.unitPrice * i.qty)}</Text>
                        </Pressable>
                      );
                    })}
                    {b.note ? <Text style={{ fontSize: 12, color: colors.muted, marginTop: 4 }}>{b.note}</Text> : null}
                  </View>
                  <Pressable disabled={busy} onPress={() => accept(b)} style={{ marginTop: 12, height: 46, borderRadius: 12, backgroundColor: busy ? '#A9A7D4' : M.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontWeight: '800' }}>{t('Order {n} medicines', { n: keptCount(b) })} · {taka(keptTotal(b))}</Text>
                  </Pressable>
                </View>
              );
            })}
            {r.status === 'open' ? (
              <Pressable onPress={cancel} style={{ alignItems: 'center', padding: 14 }}><Text style={{ color: colors.danger, fontWeight: '700' }}>{t('Cancel request')}</Text></Pressable>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
