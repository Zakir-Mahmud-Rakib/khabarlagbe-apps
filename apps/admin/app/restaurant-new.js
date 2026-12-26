import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import MapPin from '../src/MapPin';
import { Button, Chips, ErrorText, Input } from '../src/ui';
import CatSelect from '../src/CatSelect';
import { colors } from '../src/theme';

// Same as "New restaurant" in the web panel: owner login, type and commission, shop details and the map location.
export default function RestaurantNew() {
  const router = useRouter();
  const [f, setF] = useState({ ownerName: '', phone: '', password: '', name: '', address: '', cuisines: [], kind: 'restaurant', commissionPct: '', markupPct: '' });
  const [pos, setPos] = useState({ lat: 23.7461, lng: 90.3742 });
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const typed = useRef(false); // true once the admin typed the address by hand
  const timer = useRef();
  // Moving the pin fills the address (OpenStreetMap lookup). Typing it yourself stops this.
  const fillAddress = (p) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (typed.current) return;
      let line = `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
      try {
        const j = await api.get(`/geo/reverse?lat=${p.lat}&lng=${p.lng}`);
        if (j && j.address) line = j.address;
      } catch {}
      if (!typed.current) setF((x) => ({ ...x, address: line }));
    }, 900);
  };

  const save = async () => {
    setErr('');
    if (!f.ownerName.trim() || !f.phone.trim() || f.password.length < 6) return setErr('Owner name, phone and a password of 6+ characters are required');
    if (!f.name.trim()) return setErr('Shop name is required');
    if (!f.address.trim()) return setErr(moved ? 'Wait a moment for the address to fill, or type it' : 'Move the map so the pin is on the shop');
    if (!moved) return setErr('Move the map so the pin is on the shop');
    setBusy(true);
    try {
      await api.post('/admin/restaurants', {
        owner: { name: f.ownerName.trim(), phone: f.phone.trim(), password: f.password },
        restaurant: {
          name: f.name.trim(), address: f.address.trim(), cuisines: f.cuisines,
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
      <Chips items={[['restaurant', 'Restaurant'], ['grocery', 'Grocery store'], ['pharmacy', 'Pharmacy']]} value={f.kind} onChange={(v) => setF((x) => ({ ...x, kind: v, cuisines: [] }))} />
      <Input label="Commission % (empty = default)" value={f.commissionPct} onChangeText={set('commissionPct')} keyboardType="decimal-pad" />
      {f.kind === 'grocery' ? <Input label="Hidden markup %" value={f.markupPct} onChangeText={set('markupPct')} keyboardType="decimal-pad" /> : null}
      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 8 }}>Shop details</Text>
      <Input label="Name" value={f.name} onChangeText={set('name')} />
      <Input label="Address (filled from the map pin, you can edit)" value={f.address} onChangeText={(v) => { typed.current = true; set('address')(v); }} />
      <CatSelect label="Category" scope="shop" kind={f.kind} multi value={f.cuisines} onChange={set('cuisines')} placeholder="Choose category" hint="Pick from the list. The admin adds new ones in the web panel, Categories." />
      <Text style={{ color: colors.muted, marginBottom: 6 }}>Shop location: move the map, the pin stays in the middle</Text>
      <MapPin value={pos} onChange={(p) => { setPos({ lat: p.lat, lng: p.lng }); setMoved(true); fillAddress(p); }} height={260} />
      <View style={{ height: 14 }} />
      <ErrorText>{err}</ErrorText>
      <Button title="Create restaurant" onPress={save} loading={busy} />
    </SubScreen>
  );
}
