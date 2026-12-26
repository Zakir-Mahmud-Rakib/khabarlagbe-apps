import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { colors } from '../src/theme';
import { Button, Input } from '../src/ui';
import { DocCard } from '../src/kit';
import { useMe, docKeysFor, DOC_TITLES } from '../src/me';

const Bar = ({ n }) => (
  <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
    {[1, 2, 3, 4].map((i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= n ? colors.primary : colors.border }} />)}
  </View>
);

// Sign-up steps 3 and 4: Bike or Cycle (locked forever, only admin can change), then the documents for that choice.
export default function Setup() {
  const router = useRouter();
  const { me, load } = useMe();
  const [pick, setPick] = useState('');
  const [docs, setDocs] = useState({});
  const [g, setG] = useState({ name: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    load().then((u) => {
      const r = u?.rider || {};
      if (r.vehicleType) setPick(r.vehicleType);
      setDocs(r.kyc || {});
      setG({ name: r.guarantorName || '', phone: r.guarantorPhone || '' });
      setReady(true);
    });
  }, []);

  const vt = me?.rider?.vehicleType || '';
  const locked = !!vt;
  const status = me?.rider?.kyc?.status || 'none';
  const sent = status === 'pending' || status === 'approved';
  const cycle = (locked ? vt : pick) === 'bicycle';
  const keys = docKeysFor(locked ? vt : pick);

  const choose = () => Alert.alert(cycle ? 'Confirm Cycle' : 'Confirm Bike', 'This is set once. You cannot change it in the app later. Only Khabar Lagbe admin can change it.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', onPress: async () => {
      setBusy(true);
      try { await api.put('/auth/me', { rider: { vehicleType: pick === 'bicycle' ? 'bicycle' : 'motorbike' } }); await load(); }
      catch (e) { Alert.alert('Could not save', e.message); } finally { setBusy(false); }
    } },
  ]);

  const missing = keys.filter((k) => !docs[k]);
  const needG = cycle && (!g.name.trim() || !g.phone.trim());
  const submit = async () => {
    setBusy(true);
    try {
      const kyc = Object.fromEntries(keys.map((k) => [k, docs[k]]));
      await api.put('/auth/me', { rider: { guarantorName: g.name.trim(), guarantorPhone: g.phone.trim(), kyc: { ...kyc, submit: true } } });
      await load();
      router.replace('/');
    } catch (e) { Alert.alert('Could not send', e.message); } finally { setBusy(false); }
  };

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.page }} />;

  if (!locked) {
    const opt = (k, icon, title, sub) => (
      <Pressable key={k} onPress={() => setPick(k)} accessibilityRole="radio" accessibilityState={{ selected: pick === k }} style={{ borderRadius: 20, borderWidth: pick === k ? 2 : 1.5, borderColor: pick === k ? colors.primary : '#E1DACB', backgroundColor: '#fff', padding: 18, flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: pick === k ? colors.accent : colors.field, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}><Ionicons name={icon} size={28} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.primary }}>{title}</Text>
          <Text style={{ color: colors.muted, marginTop: 2, lineHeight: 19 }}>{sub}</Text>
        </View>
      </Pressable>
    );
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 56 }}>
          <Bar n={3} />
          <Text style={{ color: '#1F6F8B', fontWeight: '700', fontSize: 13 }}>Step 3 of 4</Text>
          <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 8 }}>Bike or Cycle?</Text>
          <View style={{ flexDirection: 'row', gap: 10, backgroundColor: '#FFF3D6', borderRadius: 16, padding: 14, marginVertical: 14 }}>
            <Ionicons name="lock-closed-outline" size={22} color="#5A4300" />
            <Text style={{ flex: 1, color: '#5A4300', lineHeight: 20 }}>Choose carefully. This is set once and cannot be changed in the app. Only Khabar Lagbe admin can change it.</Text>
          </View>
          {opt('motorbike', 'bicycle', 'Bike', 'Near and far orders. Needs NID, selfie, driving licence and bike papers.')}
          {opt('bicycle', 'walk', 'Cycle', 'Short orders only (up to 3 km). Needs only your NID and a family guarantor NID.')}
        </ScrollView>
        <View style={{ padding: 24, paddingTop: 8 }}><Button title={pick ? `Confirm ${pick === 'bicycle' ? 'Cycle' : 'Bike'}` : 'Choose one'} onPress={choose} disabled={!pick} loading={busy} /></View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56 }} keyboardShouldPersistTaps="handled">
        <Bar n={4} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#1F6F8B', fontWeight: '700', fontSize: 13 }}>Step 4 of 4</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.accent, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}><Ionicons name="lock-closed" size={12} color={colors.primary} /><Text style={{ fontWeight: '800', fontSize: 12, color: colors.primary }}>{cycle ? 'Cycle' : 'Bike'}</Text></View>
        </View>
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 6 }}>Your documents</Text>
        <Text style={{ color: colors.muted, lineHeight: 20, marginVertical: 8 }}>{cycle ? 'Cycle riders send only their own NID and the NID of one family guarantor. No other papers.' : 'Bike riders send NID, selfie, driving licence and bike papers.'}</Text>
        {cycle ? (
          <View style={{ marginBottom: 6 }}>
            <Input label="Guarantor name" value={g.name} onChangeText={(v) => setG((p) => ({ ...p, name: v }))} editable={!sent} />
            <Input label="Guarantor phone" value={g.phone} onChangeText={(v) => setG((p) => ({ ...p, phone: v }))} keyboardType="phone-pad" editable={!sent} />
          </View>
        ) : null}
        {keys.map((k) => <DocCard key={k} title={DOC_TITLES[k]} hint="Required" value={docs[k]} onChange={(u) => setDocs((p) => ({ ...p, [k]: u }))} locked={sent} />)}
        {!sent ? (
          <>
            <Text style={{ color: missing.length ? colors.text : '#0E5A33', marginVertical: 6 }}>{missing.length ? `Still needed: ${missing.map((k) => DOC_TITLES[k]).join(', ')}` : needG ? 'Add the guarantor name and phone.' : 'All documents are in.'}</Text>
            <Button title="Submit for approval" onPress={submit} disabled={missing.length > 0 || needG} loading={busy} />
            <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 10, fontSize: 12 }}>After you submit, you stay offline until admin approves.</Text>
          </>
        ) : <Button title="Back to home" onPress={() => router.replace('/')} />}
      </ScrollView>
    </View>
  );
}
