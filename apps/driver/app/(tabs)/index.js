import { useState, useEffect, useCallback } from 'react';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useDrive } from '../../src/ride';
import { colors, radius, shadow, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText } from '../../src/ui';
import { nd, useT } from '../../src/i18n';
import { useFocusEffect } from 'expo-router';
import SlideButton from '../../src/SlideButton';

const km = (n, t) => `${nd((n || 0).toFixed(1))} ${t('km')}`;

// One request card. The driver sees only the route and distance, then types his own fare.
// He has `driverResponseSeconds` to answer before the card is greyed out (a late answer is still possible).
function RequestCard({ r, settings, onBid, onWithdraw }) {
  const t = useT();
  const [now, setNow] = useState(Date.now());
  const lo = r.fareMin || 10, hi = r.fareMax || 200000, offer = r.offerFare || hi;
  const [fare, setFare] = useState(r.myBid ? String(r.myBid.fare) : String(Math.min(hi, Math.max(lo, offer))));
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, settings.driverResponseSeconds - Math.floor((now - new Date(r.createdAt).getTime()) / 1000));
  const bidLeft = r.myBid ? Math.max(0, settings.bidValidSeconds - Math.floor((now - new Date(r.myBid.at).getTime()) / 1000)) : 0;
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { Alert.alert(t('sendFail'), e.message); } finally { setBusy(false); } };
  const eta = Math.max(2, Math.round((r.distanceKm || 1) * 0.6));
  const n = Math.round(Number(fare) || 0);
  const bump = (d) => setFare(String(Math.min(hi, Math.max(lo, n + d))));

  return (
    <Card style={{ opacity: !r.myBid && left === 0 ? 0.65 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ flex: 1, fontWeight: '800', fontSize: 17, color: colors.text }}>{r.customerName || t('passenger')}</Text>
        <View style={{ backgroundColor: colors.primarySoft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontWeight: '800', color: colors.primary }}>{km(r.distanceKm, t)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 6 }}>
        <Ionicons name="radio-button-on" size={16} color={colors.success} style={{ marginTop: 2 }} />
        <Text style={{ flex: 1, marginLeft: 8, color: colors.text }} numberOfLines={2}>{r.pickup?.address || t('pickupPlace')}</Text>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        <Ionicons name="location" size={16} color={colors.danger} style={{ marginTop: 2 }} />
        <Text style={{ flex: 1, marginLeft: 8, color: colors.text }} numberOfLines={2}>{r.drop?.address || t('dropPlace')}</Text>
      </View>
      <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 12 }}>{t('aboutMin', { n: Math.round(r.durationMin || 0) })}{r.note ? ` · "${r.note}"` : ''}</Text>

      {r.myBid ? (
        <View>
          <View style={{ backgroundColor: colors.primarySoft, borderRadius: 14, padding: 12, marginBottom: 10 }}>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>{t('fareSent', { x: nd(taka(r.myBid.fare)) })}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{bidLeft > 0 ? t('waitAnswer', { n: bidLeft }) : t('timeUp')}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button small variant="outline" title={t('withdraw')} onPress={() => run(() => onWithdraw(r._id))} style={{ flex: 1 }} />
            {bidLeft === 0 ? <Button small title={t('resendFare')} onPress={() => run(() => onBid(r._id, n, eta))} disabled={!n} style={{ flex: 1 }} /> : null}
          </View>
        </View>
      ) : (
        <View>
          <View style={{ backgroundColor: colors.primarySoft, borderRadius: 14, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: colors.text }}>{t('customerOffer')}</Text>
            <Text style={{ fontWeight: '800', fontSize: 18, color: colors.primary }}>{nd(taka(offer))}</Text>
          </View>
          <Button title={t('agreeAt', { x: nd(taka(offer)) })} onPress={() => run(() => onBid(r._id, offer, eta))} loading={busy} />
          <Text style={{ color: colors.text, fontWeight: '700', marginTop: 14, marginBottom: 6 }}>{t('orYourFare')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Pressable accessibilityLabel="-" onPress={() => bump(-5)} style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="remove" size={24} color={colors.text} /></Pressable>
            <Text style={{ flex: 1, textAlign: 'center', fontWeight: '800', fontSize: 30, color: colors.primary }}>{nd(taka(n))}</Text>
            <Pressable accessibilityLabel="+" onPress={() => bump(5)} style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: n >= hi ? '#9DB9C4' : colors.primary, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="add" size={24} color="#fff" /></Pressable>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginBottom: 10 }}>{t('fareLimit', { x: nd(taka(lo)) + ' – ' + nd(taka(hi)) })}</Text>
          <Button variant="outline" title={t('sendFareX', { x: nd(taka(n)) })} onPress={() => run(() => onBid(r._id, n, eta))} loading={busy} disabled={!n} />
          <Text style={{ textAlign: 'center', color: left > 0 ? colors.muted : colors.danger, fontSize: 12, marginTop: 8 }}>{left > 0 ? t('answerIn', { n: left }) : t('lateOk')}</Text>
        </View>
      )}
    </Card>
  );
}

function GoDial({ online, approved, busy, onPress, t }) {
  const bg = !approved ? '#C9C3B3' : online ? '#2E8B57' : colors.accent;
  const fg = !approved ? '#6B665A' : online ? '#fff' : colors.primary;
  return (
    <View style={{ alignItems: 'center', paddingVertical: 18 }}>
      <View style={{ width: 176, height: 176, borderRadius: 88, backgroundColor: approved ? (online ? '#CFEBDC' : '#FBE7B8') : '#E7E2D4', alignItems: 'center', justifyContent: 'center' }}>
        <Pressable disabled={busy} onPress={onPress} accessibilityRole="button" accessibilityLabel={online ? t('goOffline') : t('goBtn')} style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
          {!approved ? <Ionicons name="lock-closed" size={44} color={fg} /> : <Text style={{ fontSize: online ? 22 : 40, fontWeight: '800', color: fg }}>{online ? t('online') : t('goBtn')}</Text>}
        </Pressable>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 18, color: colors.text, marginTop: 14 }}>{!approved ? t('goLocked') : online ? t('youOnline') : t('youOffline')}</Text>
      <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center', paddingHorizontal: 24 }}>{!approved ? t('goLockedSub') : online ? t('waiting') : t('tapGo')}</Text>
    </View>
  );
}

export default function Home() {
  const t = useT();
  const router = useRouter();
  const { profile, online, requests, settings, active, error, setOnline, refresh, bid, withdraw } = useDrive();
  const [code, setCode] = useState('');
  const [earn, setEarn] = useState(null);
  const kyc = profile?.driver?.kyc?.status || 'none';
  const docKeys = profile?.docKeys || ['nidFront', 'nidBack', 'selfie', 'license', 'vehiclePapers'];
  const docsN = docKeys.filter((k) => profile?.driver?.kyc?.[k]).length;
  const [goBusy, setGoBusy] = useState(false);
  const toggle = async () => {
    setGoBusy(true);
    try { await setOnline(!online); } catch (e) { Alert.alert(t('couldNotUpdate'), e.message); } finally { setGoBusy(false); }
  };

  useFocusEffect(useCallback(() => {
    api.get('/driver/earnings').then(setEarn).catch(() => {});
  }, [active?._id, online]));

  const step = async (path, body) => {
    try { await api.post(path, body); await refresh(); } catch (e) { Alert.alert(t('couldNotUpdate'), e.message); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
      {kyc !== 'approved' ? (
        <Pressable onPress={() => router.push('/documents')} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: kyc === 'rejected' ? '#F0B4B6' : '#BFD9E3' }}>
          <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: kyc === 'rejected' ? colors.danger : colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <Ionicons name={kyc === 'pending' ? 'time' : 'document-text'} size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>{kyc === 'pending' ? t('docsWaiting') : kyc === 'rejected' ? t('rejected') : t('finishProfile')}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{kyc === 'pending' ? t('docsWaitingSub') : kyc === 'rejected' && profile?.driver?.kyc?.note ? profile.driver.kyc.note : t('sentOf', { a: docsN, b: docKeys.length })}</Text>
          </View>
          {kyc !== 'pending' ? <Text style={{ color: colors.primary, fontWeight: '800' }}>{kyc === 'rejected' ? t('fixDocs') : t('submitDocs')} ›</Text> : null}
        </Pressable>
      ) : null}

      <ErrorText>{online ? error : ''}</ErrorText>
      {!active ? <GoDial online={online} approved={kyc === 'approved'} busy={goBusy} onPress={toggle} t={t} /> : null}

      {active ? (
        <Card>
          <Text style={{ fontWeight: '800', fontSize: 13, color: colors.primary, marginBottom: 6 }}>{{ accepted: t('goPickup'), arrived: t('waitPassenger'), ongoing: t('tripOn') }[active.status]}</Text>
          <Text style={{ fontWeight: '800', fontSize: 20, color: colors.text }}>{active.customer?.name}</Text>
          <Text style={{ color: colors.muted, marginTop: 2, marginBottom: 12 }}>{t('fareCash', { x: nd(taka(active.finalFare)) })}</Text>
          <View style={{ flexDirection: 'row', marginBottom: 6 }}>
            <Ionicons name="radio-button-on" size={16} color={colors.success} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, marginLeft: 8 }}>{active.pickup?.address}</Text>
          </View>
          <View style={{ flexDirection: 'row', marginBottom: 14 }}>
            <Ionicons name="location" size={16} color={colors.danger} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, marginLeft: 8 }}>{active.drop?.address}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            {active.customer?.phone ? <Button small variant="outline" title={t('call')} onPress={() => Linking.openURL(`tel:${active.customer.phone}`)} style={{ flex: 1 }} /> : null}
            <Button small variant="outline" title={t('map')} onPress={() => {
              const p = active.status === 'ongoing' ? active.drop : active.pickup;
              const c = p?.location?.coordinates;
              if (c) Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${c[1]},${c[0]}`);
            }} style={{ flex: 1 }} />
          </View>
          {active.status === 'accepted' ? <SlideButton label={t('slideArrived')} onComplete={() => step(`/driver/rides/${active._id}/arrived`)} /> : null}
          {active.status === 'arrived' || active.status === 'accepted' ? (
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: colors.muted, marginBottom: 6 }}>{t('askCode')}</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput value={code} onChangeText={(x) => setCode(x.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="----" style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: colors.field, textAlign: 'center', fontSize: 24, fontWeight: '800', letterSpacing: 8 }} />
                <Button title={t('startTrip')} onPress={() => step(`/driver/rides/${active._id}/start`, { code })} disabled={code.length !== 4} style={{ flex: 1 }} />
              </View>
            </View>
          ) : null}
          {active.status === 'ongoing' ? <SlideButton label={t('slideDone', { x: nd(taka(active.finalFare)) })} onComplete={() => step(`/driver/rides/${active._id}/complete`)} /> : null}
          {active.status !== 'ongoing' ? (
            <Pressable onPress={() => Alert.alert(t('cancelQ'), t('cancelSub'), [{ text: t('keepRide'), style: 'cancel' }, { text: t('cancelRide'), style: 'destructive', onPress: () => step(`/rides/${active._id}/cancel`, { reason: 'Driver cancelled' }) }])} style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}>
              <Text style={{ color: colors.danger, fontWeight: '700', textAlign: 'center' }}>{t('cancelRide')}</Text>
            </Pressable>
          ) : null}
        </Card>
      ) : !online ? null
      : requests.length === 0 ? (
        <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 12, marginBottom: 12 }}>{t('noRequests')}</Text>
      ) : (
        requests.map((r) => <RequestCard key={r._id} r={r} settings={settings} onBid={bid} onWithdraw={withdraw} />)
      )}

      {!active ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ width: '48%', backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{t('todayEarn')}</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{nd(taka(earn?.today?.net || 0))}</Text>
          </View>
          <View style={{ width: '48%', backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#E9B4C2' }}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{t('commissionDue')}</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.brand }}>{nd(taka(earn?.commissionOwed || 0))}</Text>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}
