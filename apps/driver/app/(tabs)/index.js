import { useState, useEffect } from 'react';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useDrive } from '../../src/ride';
import { colors, radius, shadow, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText } from '../../src/ui';
import SlideButton from '../../src/SlideButton';

const km = (n) => `${(n || 0).toFixed(1)} km`;

// One request card. The driver sees only the route and distance, then types his own fare.
// He has `driverResponseSeconds` to answer before the card is greyed out (a late answer is still possible).
function RequestCard({ r, settings, onBid, onWithdraw }) {
  const [now, setNow] = useState(Date.now());
  const [fare, setFare] = useState(r.myBid ? String(r.myBid.fare) : '');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, settings.driverResponseSeconds - Math.floor((now - new Date(r.createdAt).getTime()) / 1000));
  const bidLeft = r.myBid ? Math.max(0, settings.bidValidSeconds - Math.floor((now - new Date(r.myBid.at).getTime()) / 1000)) : 0;
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { Alert.alert('পাঠানো যায়নি', e.message); } finally { setBusy(false); } };
  const eta = Math.max(2, Math.round((r.distanceKm || 1) * 0.6));
  const n = Math.round(Number(fare) || 0);
  const bump = (d) => setFare(String(Math.max(0, n + d)));

  return (
    <Card style={{ opacity: !r.myBid && left === 0 ? 0.65 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ flex: 1, fontWeight: '800', fontSize: 17, color: colors.text }}>{r.customerName || 'যাত্রী'}</Text>
        <View style={{ backgroundColor: colors.primarySoft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontWeight: '800', color: colors.primary }}>{km(r.distanceKm)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 6 }}>
        <Ionicons name="radio-button-on" size={16} color={colors.success} style={{ marginTop: 2 }} />
        <Text style={{ flex: 1, marginLeft: 8, color: colors.text }} numberOfLines={2}>{r.pickup?.address || 'ওঠার জায়গা'}</Text>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        <Ionicons name="location" size={16} color={colors.danger} style={{ marginTop: 2 }} />
        <Text style={{ flex: 1, marginLeft: 8, color: colors.text }} numberOfLines={2}>{r.drop?.address || 'নামার জায়গা'}</Text>
      </View>
      <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 12 }}>প্রায় {Math.round(r.durationMin || 0)} মিনিট{r.note ? ` · "${r.note}"` : ''}</Text>

      {r.myBid ? (
        <View>
          <View style={{ backgroundColor: colors.primarySoft, borderRadius: 14, padding: 12, marginBottom: 10 }}>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>ভাড়া {taka(r.myBid.fare)} জানানো হয়েছে</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{bidLeft > 0 ? `যাত্রীর উত্তরের অপেক্ষা · আর ${bidLeft} সেকেন্ড` : 'সময় শেষ। আবার পাঠান, নইলে যাত্রী দেখবে না।'}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button small variant="outline" title="ফিরিয়ে নিন" onPress={() => run(() => onWithdraw(r._id))} style={{ flex: 1 }} />
            {bidLeft === 0 ? <Button small title="আবার পাঠান" onPress={() => run(() => onBid(r._id, n, eta))} disabled={!n} style={{ flex: 1 }} /> : null}
          </View>
        </View>
      ) : (
        <View>
          <Text style={{ color: colors.muted, fontWeight: '700', marginBottom: 6 }}>আপনার ভাড়া</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Pressable onPress={() => bump(-10)} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="remove" size={22} color={colors.text} /></Pressable>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: 8, backgroundColor: colors.field, borderRadius: 14, height: 48 }}>
              <Text style={{ fontWeight: '800', fontSize: 20, color: colors.text }}>৳</Text>
              <TextInput value={fare} onChangeText={(t) => setFare(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="যেমন ২০০" placeholderTextColor={colors.muted} style={{ minWidth: 90, fontWeight: '800', fontSize: 22, color: colors.text, marginLeft: 4, textAlign: 'center' }} />
            </View>
            <Pressable onPress={() => bump(10)} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="add" size={22} color="#fff" /></Pressable>
          </View>
          <Button title="ভাড়া জানান" onPress={() => run(() => onBid(r._id, n, eta))} loading={busy} disabled={!n} />
          <Text style={{ textAlign: 'center', color: left > 0 ? colors.muted : colors.danger, fontSize: 12, marginTop: 8 }}>{left > 0 ? `${left} সেকেন্ডের মধ্যে জানান` : 'সময় শেষ, তবু জানাতে পারবেন'}</Text>
        </View>
      )}
    </Card>
  );
}

export default function Home() {
  const router = useRouter();
  const { profile, online, requests, settings, active, error, setOnline, refresh, bid, withdraw } = useDrive();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const kyc = profile?.driver?.kyc?.status || 'none';

  const toggle = async (v) => {
    setMsg('');
    setBusy(true);
    try { await setOnline(v); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };

  const step = async (path, body) => {
    try { await api.post(path, body); await refresh(); } catch (e) { Alert.alert('Could not update', e.message); }
  };
  const [code, setCode] = useState('');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ flex: 1, fontSize: 26, fontWeight: '800', color: colors.text }}>{active ? 'Current ride' : 'Ride requests'}</Text>
        <Text style={{ fontWeight: '700', color: online ? colors.success : colors.muted, marginRight: 8 }}>{online ? 'Online' : 'Offline'}</Text>
        <Switch value={online} onValueChange={toggle} disabled={busy || !!active} trackColor={{ true: colors.success }} />
      </View>
      <ErrorText>{msg || (online ? error : '')}</ErrorText>

      {kyc !== 'approved' ? (
        <Pressable onPress={() => router.push('/profile')} style={{ backgroundColor: '#FFF4D6', borderRadius: radius.md, padding: 16, marginBottom: 14 }}>
          <Text style={{ fontWeight: '800', color: '#7A5200' }}>{kyc === 'pending' ? 'Your documents are in review' : kyc === 'rejected' ? 'Your documents were rejected' : 'Finish your profile to start driving'}</Text>
          <Text style={{ color: '#7A5200', marginTop: 4 }}>{kyc === 'pending' ? 'We will tell you as soon as you are approved.' : kyc === 'rejected' && profile?.driver?.kyc?.note ? profile.driver.kyc.note : 'Add your vehicle and documents. Tap here.'}</Text>
        </Pressable>
      ) : null}

      {active ? (
        <Card>
          <Text style={{ fontWeight: '800', fontSize: 13, color: colors.primary, marginBottom: 6 }}>{{ accepted: 'GO TO PICKUP', arrived: 'WAITING FOR PASSENGER', ongoing: 'TRIP IN PROGRESS' }[active.status]}</Text>
          <Text style={{ fontWeight: '800', fontSize: 20, color: colors.text }}>{active.customer?.name}</Text>
          <Text style={{ color: colors.muted, marginTop: 2, marginBottom: 12 }}>Fare {taka(active.finalFare)} · cash from passenger</Text>
          <View style={{ flexDirection: 'row', marginBottom: 6 }}>
            <Ionicons name="radio-button-on" size={16} color={colors.success} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, marginLeft: 8 }}>{active.pickup?.address}</Text>
          </View>
          <View style={{ flexDirection: 'row', marginBottom: 14 }}>
            <Ionicons name="location" size={16} color={colors.danger} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, marginLeft: 8 }}>{active.drop?.address}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            {active.customer?.phone ? <Button small variant="outline" title="Call" onPress={() => Linking.openURL(`tel:${active.customer.phone}`)} style={{ flex: 1 }} /> : null}
            <Button small variant="outline" title="Map" onPress={() => {
              const p = active.status === 'ongoing' ? active.drop : active.pickup;
              const c = p?.location?.coordinates;
              if (c) Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${c[1]},${c[0]}`);
            }} style={{ flex: 1 }} />
          </View>
          {active.status === 'accepted' ? <SlideButton label="Slide: I have arrived" onComplete={() => step(`/driver/rides/${active._id}/arrived`)} /> : null}
          {active.status === 'arrived' || active.status === 'accepted' ? (
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: colors.muted, marginBottom: 6 }}>Ask the passenger for their 4-digit start code</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="----" style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: colors.field, textAlign: 'center', fontSize: 24, fontWeight: '800', letterSpacing: 8 }} />
                <Button title="Start trip" onPress={() => step(`/driver/rides/${active._id}/start`, { code })} disabled={code.length !== 4} style={{ flex: 1 }} />
              </View>
            </View>
          ) : null}
          {active.status === 'ongoing' ? <SlideButton label={`Slide: trip finished · collect ${taka(active.finalFare)}`} onComplete={() => step(`/driver/rides/${active._id}/complete`)} /> : null}
          {active.status !== 'ongoing' ? (
            <Pressable onPress={() => Alert.alert('Cancel this ride?', 'The passenger will be told and the request goes back to other drivers.', [{ text: 'Keep ride', style: 'cancel' }, { text: 'Cancel ride', style: 'destructive', onPress: () => step(`/rides/${active._id}/cancel`, { reason: 'Driver cancelled' }) }])} style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}>
              <Text style={{ color: colors.danger, fontWeight: '700', textAlign: 'center' }}>Cancel ride</Text>
            </Pressable>
          ) : null}
        </Card>
      ) : !online ? (
        <Empty icon="🚖" text={kyc === 'approved' ? 'Switch Online to see ride requests near you.' : 'You can go online after your documents are approved.'} />
      ) : requests.length === 0 ? (
        <Empty icon="🔎" text="No requests near you right now. Stay on this screen and keep the app open." />
      ) : (
        requests.map((r) => <RequestCard key={r._id} r={r} settings={settings} onBid={bid} onWithdraw={withdraw} />)
      )}
    </ScrollView>
  );
}
