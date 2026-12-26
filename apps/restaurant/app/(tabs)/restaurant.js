import { useLabels, useShop } from '../../src/shop';
import LocationPick from '../../src/LocationPick';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { colors, radius } from '../../src/theme';
import PasswordPrompt from '../../src/PasswordPrompt';
import { Button, Input } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';
import { DocCard, StatusPill, snapAndUpload } from '../../src/kit';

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

const cardStyle = { backgroundColor: '#fff', borderRadius: radius.md, marginBottom: 12, shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

function Row({ icon, label, sub, onPress, open, danger, last, right }) {
  const c = danger ? colors.danger : colors.primary;
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8, paddingHorizontal: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: danger ? '#FDECEC' : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color={c} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ fontWeight: '700', color: danger ? colors.danger : colors.text }}>{label}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {right || (onPress ? <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={20} color={colors.muted} /> : null)}
    </Pressable>
  );
}

export default function RestaurantTab() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  useFocusEffect(useCallback(() => { api.get('/support/unread').then((d) => setUnread(d.unread)).catch(() => {}); }, []));
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [imgBusy, setImgBusy] = useState('');
  const [panel, setPanel] = useState('');
  const [picking, setPicking] = useState(false);
  const L = useLabels();
  const pin = useShop((st) => st.loc);

  const [loadErr, setLoadErr] = useState('');
  const [tick, setTick] = useState(0);
  useFocusEffect(useCallback(() => {
    setLoadErr('');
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
    }).catch((e) => setLoadErr(e.message || 'Could not load your shop'));
  }, [tick]));

  const set = (k, v) => setR((p) => ({ ...p, [k]: v }));
  const setKyc = (k, v) => setR((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));
  const setDay = (day, patch) => setR((p) => ({ ...p, hasHours: true, hours: p.hours.map((h) => (h.day === day ? { ...h, ...patch } : h)) }));
  const toggle = (k) => setPanel((p) => (p === k ? '' : k));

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
        minOrder: Number(r.minOrder) || 0, avgPrepMinutes: Number(r.avgPrepMinutes) || 25,
        logo: r.logo, cover: r.cover,
        ...(r.newLoc ? { location: { type: 'Point', coordinates: [r.newLoc.lng, r.newLoc.lat] } } : {}),
        ...(r.hasHours ? { hours: r.hours } : {}),
        kyc: { ...r.kyc, submit: !!submitKyc },
      });
      const k = d.restaurant.kyc || {};
      setR((p) => ({ ...p, newLoc: null, kyc: { ...p.kyc, status: k.status, note: k.note }, isOpen: d.restaurant.isOpen }));
      useShop.getState().load();
      Alert.alert(submitKyc ? 'Sent for review' : 'Saved', submitKyc ? 'We will check your documents soon.' : L.updated);
    } catch (e) { Alert.alert('Could not save', e.message); }
    finally { setBusy(false); }
  };

  const testBell = async () => {
    const err = await startRing('new_order');
    setTimeout(() => stopRing('new_order'), 3500);
    if (err) Alert.alert('Sound problem', err + '\n\nCheck that the Media volume is up (press the volume key while this plays).');
  };
  const [delOpen, setDelOpen] = useState(false);
  const deleteAccount = () => setDelOpen(true);
  const runDelete = async (pw) => {
    setDelOpen(false);
    try { await api.post('/auth/me/delete', { password: pw }); logout(); }
    catch (e) { Alert.alert('Could not delete', e.message); }
  };

  if (!r) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page, padding: 24 }}>{loadErr ? <><Text style={{ color: colors.muted, textAlign: 'center', marginBottom: 12 }}>{loadErr}</Text><Pressable onPress={() => setTick((n) => n + 1)} style={{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.primary }}><Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text></Pressable></> : <ActivityIndicator color={colors.primary} />}</View>;
  const status = r.kyc.status || 'none';
  const docs = [r.kyc.tradeLicense, r.kyc.nid, r.kyc.tin].filter(Boolean).length;
  const dayOn = r.hours.filter((h) => h.on).length;
  const first = r.hours[ORDER[0]];
  const hoursSub = dayOn === 0 ? 'Closed every day' : `${dayOn === 7 ? 'Every day' : `${dayOn} days`}, ${fmt(first.open)} to ${fmt(first.close)}`;

  const SaveBtn = <Button title="Save changes" onPress={() => save(false)} loading={busy} style={{ marginBottom: 14 }} />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <PasswordPrompt visible={delOpen} title="Delete account" message="This permanently deletes your shop account. Enter your password to confirm." onCancel={() => setDelOpen(false)} onSubmit={runDelete} />
      {/* banner */}
      <Pressable onPress={() => pickImg('cover', {})} style={{ height: 150, backgroundColor: colors.banner, justifyContent: 'flex-end', alignItems: 'flex-end', padding: 12 }}>
        {r.cover ? <Image source={{ uri: r.cover }} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" /> : null}
        <View style={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 18, paddingHorizontal: 14, height: 36, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
          {imgBusy === 'cover' ? <ActivityIndicator color={colors.primary} /> : (<><Ionicons name="camera" size={14} color={colors.deep} /><Text style={{ fontWeight: '700', color: colors.deep, fontSize: 13, marginLeft: 6 }}>Change banner</Text></>)}
        </View>
      </Pressable>

      <View style={{ paddingHorizontal: 16 }}>
        {/* identity + open switch */}
        <View style={[cardStyle, { marginTop: -30, padding: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable onPress={() => pickImg('logo', { square: true, width: 600 })} style={{ width: 64, height: 64, marginTop: -34 }}>
              <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: '#fff', borderWidth: 3, borderColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft }}>
                {r.logo ? <Image source={{ uri: r.logo }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primary }}>{(r.name || '?').slice(0, 2).toUpperCase()}</Text>}
              </View>
              <View style={{ position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                {imgBusy === 'logo' ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="camera" size={11} color="#fff" />}
              </View>
            </Pressable>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }} numberOfLines={1}>{r.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={1}>{r.cuisines || L.addCat}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: r.isOpen ? '#1E7A48' : colors.muted }}>{r.isOpen ? 'Open now' : 'Closed now'}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Opens and closes by your hours. Switch on the Orders tab.</Text>
            </View>
          </View>
        </View>

        {/* verification */}
        {status !== 'approved' ? (
          <View style={[cardStyle, { padding: 14, backgroundColor: colors.tint, borderWidth: 1.5, borderColor: colors.tintBorder }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="shield-checkmark-outline" size={21} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{L.verify}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{docs} of 3 documents added</Text>
              </View>
              <StatusPill status={status} />
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.border, marginTop: 12 }}>
              <View style={{ width: `${Math.max(4, (docs / 3) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
            </View>
            {status === 'rejected' && r.kyc.note ? <Text style={{ color: colors.danger, marginTop: 8 }}>Rejected: {r.kyc.note}</Text> : null}
            <Pressable onPress={() => setPanel('kyc')} style={{ marginTop: 12, height: 42, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>{docs ? 'Continue' : 'Add documents'}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* settings rows */}
        <View style={cardStyle}>
          <Row icon="storefront-outline" label={L.info} sub={L.catSub} open={panel === 'info'} onPress={() => toggle('info')} last={panel !== 'info' && false} />
          {panel === 'info' ? (
            <View style={{ padding: 14, paddingTop: 6 }}>
              <Input label={L.nameL} value={r.name} onChangeText={(v) => set('name', v)} />
              <Input label="Phone" value={r.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" />
              <Input label="Address" value={r.address} onChangeText={(v) => set('address', v)} />
              <Pressable onPress={() => setPicking(true)} style={{ flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.primary, justifyContent: 'center', marginBottom: 12 }}>
                <Ionicons name="search" size={18} color={colors.primary} />
                <Text style={{ marginLeft: 8, color: colors.primary, fontWeight: '800' }}>{r.newLoc ? 'Location changed. Save to apply' : 'Search address / move map pin'}</Text>
              </Pressable>
              <View style={{ marginBottom: 12 }}>
                <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 5 }}>Category</Text>
                <View style={{ minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 12, justifyContent: 'center' }}><Text style={{ color: colors.text, fontWeight: '700' }}>{r.cuisines || 'Not set yet'}</Text></View>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>Set by the admin. Ask the admin to change it.</Text>
              </View>
              <Input label="About" value={r.description} onChangeText={(v) => set('description', v)} multiline style={{ height: 80, textAlignVertical: 'top', paddingTop: 12 }} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Input label="Minimum order (৳)" value={r.minOrder} onChangeText={(v) => set('minOrder', v)} keyboardType="number-pad" /></View>
                <View style={{ flex: 1 }}><Input label="Prep time (min)" value={r.avgPrepMinutes} onChangeText={(v) => set('avgPrepMinutes', v)} keyboardType="number-pad" /></View>
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>Shop type: {L.noun} (set by Khabar Lagbe admin).</Text>
              {SaveBtn}
            </View>
          ) : null}

          <Row icon="time-outline" label="Opening hours" sub={hoursSub} open={panel === 'hours'} onPress={() => toggle('hours')} />
          {panel === 'hours' ? (
            <View style={{ padding: 14, paddingTop: 0 }}>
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
              <Text style={{ color: colors.muted, fontSize: 12, marginVertical: 10, lineHeight: 18 }}>The shop opens and closes by itself at these times. You can still use the Open switch on the Orders tab any time.</Text>
              {SaveBtn}
            </View>
          ) : null}

          <Row icon="document-text-outline" label="Documents (KYC)" sub={status === 'none' ? 'Not submitted' : status === 'pending' ? 'In review' : status === 'approved' ? 'Approved' : 'Rejected'} open={panel === 'kyc'} onPress={() => toggle('kyc')} />
          {panel === 'kyc' ? (
            <View style={{ padding: 14, paddingTop: 0 }}>
              <Text style={{ color: colors.muted, marginBottom: 12 }}>Upload clear photos. Only you and our team can see them.</Text>
              <DocCard title="Trade license" hint="Required" value={r.kyc.tradeLicense} onChange={(v) => setKyc('tradeLicense', v)} />
              <DocCard title="Owner National ID" value={r.kyc.nid} onChange={(v) => setKyc('nid', v)} />
              <DocCard title="TIN certificate" value={r.kyc.tin} onChange={(v) => setKyc('tin', v)} />
              <Button title={status === 'pending' ? 'Update and re-submit' : 'Submit for review'} onPress={() => save(true)} loading={busy} style={{ marginBottom: 14 }} />
            </View>
          ) : null}

          <Row icon="wallet-outline" label="Payout account" sub={r.kyc.payout ? r.kyc.payout : 'bKash or bank, not added'} open={panel === 'pay'} onPress={() => toggle('pay')} last={panel !== 'pay'} />
          {panel === 'pay' ? (
            <View style={{ padding: 14, paddingTop: 6 }}>
              <Input label="bKash / bank account for payout" value={r.kyc.payout} onChangeText={(v) => setKyc('payout', v)} />
              {SaveBtn}
            </View>
          ) : null}
        </View>

        <View style={cardStyle}>
          <Row icon="person-outline" label="Owner" sub={`${user?.name || ''} · ${user?.phone || ''}`} />
          <Row icon="chatbubbles-outline" label="Chat with admin" sub="Ask about payments, menu or approval" onPress={() => router.push('/support')} right={<>{unread > 0 ? <View style={{ backgroundColor: colors.brand, borderRadius: 999, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, marginRight: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{unread}</Text></View> : null}<Ionicons name="chevron-forward" size={20} color={colors.muted} /></>} />
          <Row icon="notifications-outline" label="Test the new-order bell" onPress={testBell} />
          <Row icon="shield-checkmark-outline" label="Privacy policy" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} />
          <Row icon="log-out-outline" label="Log out" danger onPress={logout} />
          <Row icon="trash-outline" label="Delete account" danger onPress={deleteAccount} last />
        </View>
      </View>
      <LocationPick visible={picking} start={r.newLoc || pin} onClose={() => setPicking(false)} onPick={(p) => { setR((prev) => ({ ...prev, address: p.label || prev.address, newLoc: { lat: p.lat, lng: p.lng } })); setPicking(false); }} />
    </ScrollView>
  );
}
