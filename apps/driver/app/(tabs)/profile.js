import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useDrive } from '../../src/ride';
import { colors, radius } from '../../src/theme';
import { Button, Input } from '../../src/ui';
import { DocCard, Section, StatusPill } from '../../src/kit';

const DOCS = [
  ['nidFront', 'National ID (front)'], ['nidBack', 'National ID (back)'], ['selfie', 'Your photo (selfie)'],
  ['license', 'Driving licence'], ['vehiclePapers', 'Vehicle papers'],
];

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const setOnline = useDrive((s) => s.setOnline);
  const reload = useDrive((s) => s.loadProfile);
  const [f, setF] = useState(null);
  const [types, setTypes] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/driver/profile').then((p) => {
      const d = p.driver || {};
      setTypes(p.vehicleTypes || []);
      setF({
        vehicleTypeId: d.vehicleType?._id || d.vehicleType || '', plate: d.plate || '', vehicleModel: d.vehicleModel || '',
        homeAddress: d.homeAddress || '', emergencyPhone: d.emergencyPhone || '', payout: d.payout || '',
        rating: d.rating || 0, ratingCount: d.ratingCount || 0,
        kyc: { nidFront: '', nidBack: '', selfie: '', license: '', vehiclePapers: '', ...(d.kyc || {}) },
      });
    }).catch((e) => Alert.alert('Could not load', e.message));
  }, []);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setDoc = (k, v) => setF((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));

  const save = async (submit) => {
    setBusy(true);
    try {
      const d = await api.put('/driver/profile', {
        vehicleTypeId: f.vehicleTypeId || undefined, plate: f.plate, vehicleModel: f.vehicleModel, homeAddress: f.homeAddress, emergencyPhone: f.emergencyPhone, payout: f.payout,
        docs: Object.fromEntries(DOCS.map(([k]) => [k, f.kyc[k]])), submit: !!submit,
      });
      setF((p) => ({ ...p, kyc: { ...p.kyc, status: d.driver.kyc?.status, note: d.driver.kyc?.note } }));
      reload();
      Alert.alert(submit ? 'Sent for review' : 'Saved', submit ? 'We will check your documents soon.' : 'Your profile is updated.');
    } catch (e) { Alert.alert('Could not save', e.message); } finally { setBusy(false); }
  };
  const out = () => { setOnline(false).catch(() => {}); logout(); };

  if (!f) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page }}><ActivityIndicator color={colors.primary} /></View>;
  const status = f.kyc.status || 'none';
  const locked = status === 'pending' || status === 'approved';
  const ready = DOCS.every(([k]) => f.kyc[k]) && f.vehicleTypeId && f.plate.trim();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 26, fontWeight: '800', marginBottom: 14, color: colors.text }}>Profile</Text>
      <View style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 18, alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{user?.name}</Text>
        <Text style={{ color: colors.muted, marginBottom: 8 }}>{user?.phone}</Text>
        <StatusPill status={status} />
        {f.ratingCount > 0 ? <Text style={{ marginTop: 8, color: colors.text, fontWeight: '700' }}>★ {Number(f.rating).toFixed(1)} · {f.ratingCount} ratings</Text> : null}
        {status === 'rejected' && f.kyc.note ? <Text style={{ color: colors.danger, marginTop: 8, textAlign: 'center' }}>{f.kyc.note}</Text> : null}
      </View>

      <Section title="Your vehicle" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {types.map((t) => {
          const on = f.vehicleTypeId === t._id;
          return (
            <Pressable key={t._id} disabled={status === 'approved'} onPress={() => set('vehicleTypeId', t._id)} style={{ paddingHorizontal: 18, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : '#fff', borderWidth: 1, borderColor: on ? colors.primary : colors.border, opacity: status === 'approved' && !on ? 0.4 : 1 }}>
              <Text style={{ fontWeight: '700', color: on ? '#fff' : colors.text }}>{t.nameBn || t.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Input label="Plate number" value={f.plate} onChangeText={(v) => set('plate', v)} placeholder="e.g. Dhaka Metro-Tha 11-1234" />
      <Input label="Vehicle model (optional)" value={f.vehicleModel} onChangeText={(v) => set('vehicleModel', v)} />
      <Input label="Home address" value={f.homeAddress} onChangeText={(v) => set('homeAddress', v)} />
      <Input label="Emergency contact phone" value={f.emergencyPhone} onChangeText={(v) => set('emergencyPhone', v.replace(/[^0-9+]/g, ''))} keyboardType="phone-pad" />
      <Input label="bKash / Nagad number for payouts" value={f.payout} onChangeText={(v) => set('payout', v)} keyboardType="phone-pad" />

      <Section title="Documents" />
      {DOCS.map(([k, label]) => <DocCard key={k} title={label} value={f.kyc[k]} onChange={(u) => setDoc(k, u)} locked={locked} />)}

      <Button title="Save changes" variant="outline" onPress={() => save(false)} loading={busy} style={{ marginBottom: 10 }} />
      {status !== 'approved' && status !== 'pending' ? <Button title={status === 'rejected' ? 'Send again for review' : 'Send for review'} onPress={() => save(true)} loading={busy} disabled={!ready} style={{ marginBottom: 14 }} /> : null}

      <Button title="Chat with admin" variant="outline" onPress={() => router.push('/support')} style={{ marginBottom: 10 }} />
      <Button title="Log out" variant="danger" onPress={out} />
    </ScrollView>
  );
}
