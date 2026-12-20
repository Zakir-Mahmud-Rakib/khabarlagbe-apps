import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import MapPin from '../src/MapPin';
import { Button, Chips, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

// Same as "New restaurant" in the web panel: owner login, type and commission, shop details and the map location.
export default function RestaurantNew() {
  const router = useRouter();
  const [f, setF] = useState({ ownerName: '', phone: '', password: '', name: '', address: '', cuisines: '', kind: 'restaurant', commissionPct: '', markupPct: '' });
  const [pos, setPos] = useState({ lat: 23.7461, lng: 90.3742 });
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    setErr('');
    if (!f.ownerName.trim() || !f.phone.trim() || f.password.length < 6) return setErr('Owner name, phone and a password of 6+ characters are required');
    if (!f.name.trim() || !f.address.trim()) return setErr('Shop name and address are required');
    if (!moved) return setErr('Move the map so the pin is on the shop');
    setBusy(true);
    try {
      await api.post('/admin/restaurants', {
        owner: { name: f.ownerName.trim(), phone: f.phone.trim(), password: f.password },
        restaurant: {
          name: f.name.trim(), address: f.address.trim(), cuisines: f.cuisines.split(',').map((x) => x.trim()).filter(Boolean),
          location: { type: 'Point', coordinates: [pos.lng, pos.lat] }, kind: f.kind,
          ...(f.commissionPct !== '' ? { commissionPct: Number(f.commissionPct) } : {}),
          ...(f.kind === 'grocery' && f.markupPct !== '' ? { markupPct: Number(f.markupPct) } : {}),
        },
      });
      router.back();
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <SubScreen title="New restaurant">
      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 8 }}>Owner login</Text>
      <Input label="Owner name" value={f.ownerName} onChangeText={set('ownerName')} />
      <Input label="Owner phone (login)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Input label="Password (6+ characters)" value={f.password} onChangeText={set('password')} autoCapitalize="none" />
      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 8 }}>Type and commission</Text>
      <Chips items={[['restaurant', 'Restaurant'], ['grocery', 'Grocery store'], ['pharmacy', 'Pharmacy']]} value={f.kind} onChange={set('kind')} />
      <Input label="Commission % (empty = default)" value={f.commissionPct} onChangeText={set('commissionPct')} keyboardType="decimal-pad" />
      {f.kind === 'grocery' ? <Input label="Hidden markup %" value={f.markupPct} onChangeText={set('markupPct')} keyboardType="decimal-pad" /> : null}
      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 8 }}>Shop details</Text>
      <Input label="Name" value={f.name} onChangeText={set('name')} />
      <Input label="Address" value={f.address} onChangeText={set('address')} />
      <Input label="Cuisines (separate with commas)" value={f.cuisines} onChangeText={set('cuisines')} />
      <Text style={{ color: colors.muted, marginBottom: 6 }}>Shop location: move the map, the pin stays in the middle</Text>
      <MapPin value={pos} onChange={(p) => { setPos({ lat: p.lat, lng: p.lng }); setMoved(true); }} height={260} />
      <View style={{ height: 14 }} />
      <ErrorText>{err}</ErrorText>
      <Button title="Create restaurant" onPress={save} loading={busy} />
    </SubScreen>
  );
}
