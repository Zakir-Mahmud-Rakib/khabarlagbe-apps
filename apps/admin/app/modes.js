import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Button, ErrorText } from '../src/ui';
import { colors } from '../src/theme';

const ROWS = [
  ['food', 'Food', 'Restaurants and food shops'],
  ['grocery', 'Grocery', 'Grocery shops and packs'],
  ['ride', 'Ride', 'Cars, bikes, ambulance'],
  ['medicine', 'Medicine', 'Pharmacies and prescriptions'],
];

// Owner only: switch a section of the customer app on or off.
export default function Modes() {
  const router = useRouter();
  const [m, setM] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/modes').then((d) => setM(d.modes)).catch((e) => setError(e.message)); }, []);
  const left = m ? ROWS.filter(([k]) => m[k]).length : 0;
  const save = async () => {
    setBusy(true); setError('');
    try { await api.put('/admin/modes', m); router.back(); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <SubScreen title="Customer app sections">
      <Text style={{ fontSize: 13, color: colors.muted, lineHeight: 19, marginBottom: 16 }}>Turn a section off and customers stop seeing its tab. It comes back the moment you turn it on. No new app needed.</Text>
      {m && ROWS.map(([k, label, sub]) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{label}</Text>
            <Text style={{ fontSize: 12.5, color: colors.muted, marginTop: 2 }}>{sub}</Text>
          </View>
          <Switch value={!!m[k]} onValueChange={(v) => setM({ ...m, [k]: v })} trackColor={{ true: colors.primary }} />
        </View>
      ))}
      <Text style={{ fontSize: 12.5, color: colors.muted, lineHeight: 18, marginVertical: 8 }}>At least one section must stay on. Orders already placed in a hidden section keep working.</Text>
      <ErrorText>{error || (m && left === 0 ? 'Keep at least one section on' : '')}</ErrorText>
      <Button title="Save" onPress={save} loading={busy} disabled={!m || left === 0} />
    </SubScreen>
  );
}
