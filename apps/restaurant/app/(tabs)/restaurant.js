import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { colors, radius } from '../../src/theme';
import { Button, Card, Input } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';
import { DocCard, Section, StatusPill, snapAndUpload } from '../../src/kit';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDER = [6, 0, 1, 2, 3, 4, 5]; // week starts on Saturday
const pad = (n) => String(n).padStart(2, '0');
const fmt = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
};
const shift = (t, d) => {
  const [h, m] = t.split(':').map(Number);
  const x = (h * 60 + m + d + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
};

function TimeStep({ value, onChange }) {
  const b = (icon, d) => (
    <Pressable onPress={() => onChange(shift(value, d))} hitSlop={6} style={{ width: 30, height: 36, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={16} color={colors.primary} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10 }}>
      {b('remove', -30)}
      <Text style={{ width: 66, textAlign: 'center', fontWeight: '700', fontSize: 13, color: colors.text }}>{fmt(value)}</Text>
      {b('add', 30)}
    </View>
  );
}

export default function RestaurantTab() {
  const { user, logout } = useAuth();
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [imgBusy, setImgBusy] = useState('');

  useFocusEffect(useCallback(() => {
    api.get('/restaurants/me/profile').then((d) => {
      const x = d.restaurant;
      const byDay = {};
      (x.hours || []).forEach((h) => (byDay[h.day] = h));
      const hours = DAYS.map((_, day) => byDay[day] || { day, on: true, open: x.openingTime || '10:00', close: x.closingTime || '23:00' });
      setR({
        name: x.name || '', phone: x.phone || '', address: x.address || '', description: x.description || '',
        cuisines: (x.cuisines || []).join(', '), minOrder: String(x.minOrder ?? 0), avgPrepMinutes: String(x.avgPrepMinutes ?? 25),
        logo: x.logo || '', cover: x.cover || '', hours, hasHours: !!(x.hours && x.hours.length),
        kyc: { tradeLicense: '', nid: '', tin: '', payout: '', ...(x.kyc || {}) }, isOpen: x.isOpen,
      });
    }).catch(() => {});
  }, []));

  const set = (k, v) => setR((p) => ({ ...p, [k]: v }));
  const setKyc = (k, v) => setR((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));
  const setDay = (day, patch) => setR((p) => ({ ...p, hasHours: true, hours: p.hours.map((h) => (h.day === day ? { ...h, ...patch } : h)) }));

  const pickImg = async (key, opts) => {
    try {
      const url = await snapAndUpload({ ...opts, onBusy: (b) => setImgBusy(b ? key : '') });
      if (url) set(key, url);
    } catch (e) { Alert.alert('Could not upload', e.message); }
  };

  const copyFirst = () => {
    const f = r.hours[ORDER[0]];
    setR((p) => ({ ...p, hasHours: true, hours: p.hours.map((h) => ({ ...h, open: f.open, close: f.close })) }));
  };

  const save = async (submitKyc) => {
    if (!r.name.trim() || !r.address.trim()) return Alert.alert('Name and address are required');
    if (submitKyc && !(r.kyc.tradeLicense || r.kyc.nid)) return Alert.alert('Add your trade license or owner National ID first');
    setBusy(true);
    try {
      const d = await api.put('/restaurants/me/profile', {
        name: r.name.trim(), phone: r.phone.trim(), address: r.address.trim(), description: r.description,
        cuisines: r.cuisines.split(',').map((x) => x.trim()).filter(Boolean),
        minOrder: Number(r.minOrder) || 0, avgPrepMinutes: Number(r.avgPrepMinutes) || 25,
        logo: r.logo, cover: r.cover,
        ...(r.hasHours ? { hours: r.hours } : {}),
        kyc: { ...r.kyc, submit: !!submitKyc },
      });
      const k = d.restaurant.kyc || {};
      setR((p) => ({ ...p, kyc: { ...p.kyc, status: k.status, note: k.note }, isOpen: d.restaurant.isOpen }));
      Alert.alert(submitKyc ? 'Sent for review' : 'Saved', submitKyc ? 'We will check your documents soon.' : 'Your restaurant is updated.');
    } catch (e) { Alert.alert('Could not save', e.message); }
    finally { setBusy(false); }
  };

  const testBell = async () => {
    const err = await startRing('new_order');
    setTimeout(() => stopRing('new_order'), 3500);
    if (err) Alert.alert('Sound problem', err + '\n\nCheck that the Media volume is up (press the volume key while this plays).');
  };
  const deleteAccount = () => {
    const run = async (pw) => {
      try { await api.post('/auth/me/delete', { password: pw }); logout(); }
      catch (e) { Alert.alert('Could not delete', e.message); }
    };
    if (Alert.prompt) Alert.prompt('Delete account', 'Enter your password to permanently delete your account.', run, 'secure-text');
    else Linking.openURL('https://khabarlagbe.com/delete-account');
  };

  if (!r) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page }}><ActivityIndicator color={colors.primary} /></View>;
  const status = r.kyc.status || 'none';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 30, fontWeight: '800', color: colors.text, marginBottom: 14 }}>Restaurant</Text>

      {/* banner + logo */}
      <View style={{ marginBottom: 56 }}>
        <Pressable onPress={() => pickImg('cover', {})} style={{ height: 150, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.primary, justifyContent: 'flex-end', alignItems: 'flex-end', padding: 10 }}>
          {r.cover ? <Image source={{ uri: r.cover }} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" /> : null}
          <View style={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 18, paddingHorizontal: 14, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            {imgBusy === 'cover' ? <ActivityIndicator color={colors.primary} /> : <Text style={{ fontWeight: '700', color: '#8A4300', fontSize: 13 }}>Change banner</Text>}
          </View>
        </Pressable>
        <Pressable onPress={() => pickImg('logo', { square: true, width: 600 })} style={{ position: 'absolute', left: 16, top: 106, width: 88, height: 88 }}>
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: '#fff', borderWidth: 4, borderColor: colors.page, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {r.logo ? <Image source={{ uri: r.logo }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 30, fontWeight: '800', color: colors.primary }}>{(r.name || '?').slice(0, 2).toUpperCase()}</Text>}
          </View>
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.page, alignItems: 'center', justifyContent: 'center' }}>
            {imgBusy === 'logo' ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="camera" size={13} color="#fff" />}
          </View>
        </Pressable>
        <View style={{ position: 'absolute', left: 116, top: 158 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }} numberOfLines={1}>{r.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{r.cuisines}</Text>
        </View>
      </View>

      <Section title="Restaurant info" />
      <Card>
        <Input label="Restaurant name" value={r.name} onChangeText={(v) => set('name', v)} />
        <Input label="Phone" value={r.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" />
        <Input label="Address" value={r.address} onChangeText={(v) => set('address', v)} />
        <Input label="Cuisine (comma separated)" value={r.cuisines} onChangeText={(v) => set('cuisines', v)} />
        <Input label="About" value={r.description} onChangeText={(v) => set('description', v)} multiline style={{ height: 80, textAlignVertical: 'top', paddingTop: 12 }} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Input label="Minimum order (৳)" value={r.minOrder} onChangeText={(v) => set('minOrder', v)} keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><Input label="Prep time (min)" value={r.avgPrepMinutes} onChangeText={(v) => set('avgPrepMinutes', v)} keyboardType="number-pad" /></View>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12 }}>To move the map pin, use the web panel (panel.khabarlagbe.com).</Text>
      </Card>

      <Section title="Opening hours" />
      <Card>
        {ORDER.map((day, i) => {
          const h = r.hours[day];
          return (
            <View key={day} style={{ paddingVertical: 10, borderBottomWidth: i < 6 ? 1 : 0, borderBottomColor: colors.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: h.on ? 8 : 0 }}>
                <Text style={{ flex: 1, fontWeight: '700', fontSize: 15, color: h.on ? colors.text : colors.muted }}>{DAYS[day]}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginRight: 8 }}>{h.on ? 'Open' : 'Closed all day'}</Text>
                <Switch value={h.on} onValueChange={(v) => setDay(day, { on: v })} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />
              </View>
              {h.on ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <TimeStep value={h.open} onChange={(v) => setDay(day, { open: v })} />
                  <Text style={{ color: colors.muted }}>to</Text>
                  <TimeStep value={h.close} onChange={(v) => setDay(day, { close: v })} />
                </View>
              ) : null}
            </View>
          );
        })}
        <Pressable onPress={copyFirst} style={{ marginTop: 12, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>Copy Saturday's time to all days</Text>
        </Pressable>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 10, lineHeight: 18 }}>The shop opens and closes by itself at these times. You can still use the Open switch on the Home tab any time.</Text>
      </Card>

      <Button title="Save changes" onPress={() => save(false)} loading={busy} />

      <View style={{ height: 24 }} />
      <Section title="Documents (KYC)" />
      <View style={{ marginBottom: 10 }}><StatusPill status={status} /></View>
      {status === 'rejected' && r.kyc.note ? <Text style={{ color: colors.danger, marginBottom: 10 }}>Rejected: {r.kyc.note}</Text> : null}
      <DocCard title="Trade license" hint="Required" value={r.kyc.tradeLicense} onChange={(v) => setKyc('tradeLicense', v)} />
      <DocCard title="Owner National ID" value={r.kyc.nid} onChange={(v) => setKyc('nid', v)} />
      <DocCard title="TIN certificate" value={r.kyc.tin} onChange={(v) => setKyc('tin', v)} />
      <Input label="bKash / bank account for payout" value={r.kyc.payout} onChangeText={(v) => setKyc('payout', v)} />
      <Button title={status === 'pending' ? 'Update and re-submit' : 'Submit for review'} onPress={() => save(true)} loading={busy} />

      <View style={{ height: 20 }} />
      <Card><Text style={{ color: colors.muted }}>Owner</Text><Text style={{ fontWeight: '700', color: colors.text }}>{user?.name} · {user?.phone}</Text></Card>
      <Button title="Test the new-order bell" variant="outline" onPress={testBell} />
      <Button title="Log out" variant="danger" onPress={logout} style={{ marginTop: 12 }} />
      <Button title="Privacy policy" variant="outline" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} style={{ marginTop: 12 }} />
      <Button title="Delete account" variant="danger" onPress={deleteAccount} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}
