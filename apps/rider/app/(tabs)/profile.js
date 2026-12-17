import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useJobs } from '../../src/jobs';
import { colors, radius } from '../../src/theme';
import { Button, Input } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';
import { Chips, DocCard, StatusPill, snapAndUpload } from '../../src/kit';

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

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  useFocusEffect(useCallback(() => { api.get('/support/unread').then((d) => setUnread(d.unread)).catch(() => {}); }, []));
  const setOnline = useJobs((s) => s.setOnline);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [panel, setPanel] = useState('');

  useEffect(() => {
    api.get('/auth/me').then((d) => {
      const u = d.user, r = u.rider || {};
      setF({
        name: u.name || '', email: u.email || '', avatar: u.avatar || '',
        vehicleType: r.vehicleType || '', plate: r.plate || '', homeAddress: r.homeAddress || '',
        emergencyPhone: r.emergencyPhone || '', payout: r.payout || '',
        kyc: { nidFront: '', nidBack: '', selfie: '', license: '', licenseBack: '', bikePapers: '', bikePapersBack: '', ...(r.kyc || {}) },
      });
    }).catch(() => {});
  }, []);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setKyc = (k, v) => setF((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));
  const toggle = (k) => setPanel((p) => (p === k ? '' : k));

  const changePhoto = async () => {
    try {
      const url = await snapAndUpload({ square: true, width: 600, onBusy: setPhotoBusy });
      if (url) set('avatar', url);
    } catch (e) { Alert.alert('Could not upload', e.message); }
  };

  const save = async (submitKyc) => {
    if (!f.name.trim()) return Alert.alert('Name is required');
    if (submitKyc && !(f.kyc.nidFront && f.kyc.nidBack)) return Alert.alert('Add both sides of your National ID first');
    setBusy(true);
    try {
      const d = await api.put('/auth/me', {
        name: f.name.trim(), email: f.email.trim(), avatar: f.avatar,
        rider: {
          vehicleType: f.vehicleType, plate: f.plate, homeAddress: f.homeAddress, emergencyPhone: f.emergencyPhone, payout: f.payout,
          kyc: { nidFront: f.kyc.nidFront, nidBack: f.kyc.nidBack, selfie: f.kyc.selfie, license: f.kyc.license, licenseBack: f.kyc.licenseBack, bikePapers: f.kyc.bikePapers, bikePapersBack: f.kyc.bikePapersBack, submit: !!submitKyc },
        },
      });
      const k = d.user.rider?.kyc || {};
      setF((p) => ({ ...p, kyc: { ...p.kyc, status: k.status, note: k.note } }));
      useAuth.setState((s) => ({ user: { ...s.user, name: d.user.name, email: d.user.email, avatar: d.user.avatar } }));
      Alert.alert(submitKyc ? 'Sent for review' : 'Saved', submitKyc ? 'We will check your documents soon.' : 'Your profile is updated.');
    } catch (e) { Alert.alert('Could not save', e.message); }
    finally { setBusy(false); }
  };

  const testRing = async () => {
    const err = await startRing('new_order');
    setTimeout(() => stopRing('new_order'), 3500);
    if (err) Alert.alert('Sound problem', err + '\n\nCheck that the Media volume is up (press the volume key while this plays).');
  };
  const out = () => { setOnline(false); logout(); };
  const deleteAccount = () => {
    const run = async (pw) => {
      try { await api.post('/auth/me/delete', { password: pw }); setOnline(false); logout(); }
      catch (e) { Alert.alert('Could not delete', e.message); }
    };
    if (Alert.prompt) Alert.prompt('Delete account', 'Enter your password to permanently delete your account.', run, 'secure-text');
    else Linking.openURL('https://khabarlagbe.com/delete-account');
  };

  if (!f) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page }}><ActivityIndicator color={colors.primary} /></View>;
  const status = f.kyc.status || 'none';
  const locked = status === 'pending' || status === 'approved';
  const DOCS = ['nidFront', 'nidBack', 'selfie', 'license', 'licenseBack', 'bikePapers', 'bikePapersBack'];
  const docs = DOCS.filter((k) => f.kyc[k]).length;
  const canAdd = locked && DOCS.some((k) => !f.kyc[k]);
  const SaveBtn = <Button title="Save changes" onPress={() => save(false)} loading={busy} style={{ marginBottom: 14 }} />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 26, fontWeight: '800', marginBottom: 14, color: colors.text }}>Profile</Text>

      <View style={[cardStyle, { alignItems: 'center', paddingVertical: 20 }]}>
        <Pressable onPress={changePhoto} style={{ width: 96, height: 96 }}>
          {f.avatar ? (
            <Image source={{ uri: f.avatar }} style={{ width: 96, height: 96, borderRadius: 48 }} />
          ) : (
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 40, fontWeight: '800', color: colors.text }}>{(f.name || '?')[0].toUpperCase()}</Text>
            </View>
          )}
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            {photoBusy ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="camera" size={14} color="#fff" />}
          </View>
        </Pressable>
        <Text style={{ fontSize: 19, fontWeight: '800', marginTop: 10, color: colors.text }}>{f.name}</Text>
        <Text style={{ color: colors.muted, marginBottom: 8 }}>{user?.phone}</Text>
        <StatusPill status={status} />
      </View>

      {status !== 'approved' ? (
        <View style={[cardStyle, { padding: 14, backgroundColor: '#FFF7EE', borderWidth: 1.5, borderColor: '#F0C9A0' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="shield-checkmark-outline" size={21} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>Verify your account</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{docs} of 7 documents added</Text>
            </View>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.border, marginTop: 12 }}>
            <View style={{ width: `${Math.max(4, (docs / 5) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
          </View>
          {status === 'rejected' && f.kyc.note ? <Text style={{ color: colors.danger, marginTop: 8 }}>Rejected: {f.kyc.note}</Text> : null}
          <Pressable onPress={() => setPanel('kyc')} style={{ marginTop: 12, height: 42, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{docs ? 'Continue' : 'Add documents'}</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={cardStyle}>
        <Row icon="person-outline" label="Personal info" sub="Name, email, address, emergency" open={panel === 'info'} onPress={() => toggle('info')} />
        {panel === 'info' ? (
          <View style={{ padding: 14, paddingTop: 6 }}>
            <Input label="Full name" value={f.name} onChangeText={(v) => set('name', v)} />
            <Input label="Email" value={f.email} onChangeText={(v) => set('email', v)} autoCapitalize="none" keyboardType="email-address" />
            <Input label="Home address" value={f.homeAddress} onChangeText={(v) => set('homeAddress', v)} />
            <Input label="Emergency contact" value={f.emergencyPhone} onChangeText={(v) => set('emergencyPhone', v)} keyboardType="phone-pad" style={{}} />
            {SaveBtn}
          </View>
        ) : null}

        <Row icon="bicycle-outline" label="Vehicle" sub={f.vehicleType ? `${f.vehicleType}${f.plate ? ' · ' + f.plate : ''}` : 'Not added'} open={panel === 'veh'} onPress={() => toggle('veh')} />
        {panel === 'veh' ? (
          <View style={{ padding: 14, paddingTop: 6 }}>
            <Chips items={[['motorbike', 'Motorbike'], ['bicycle', 'Bicycle'], ['scooter', 'Scooter']]} value={f.vehicleType} onChange={(v) => set('vehicleType', v)} />
            <Input label="Plate number" value={f.plate} onChangeText={(v) => set('plate', v)} autoCapitalize="characters" />
            {SaveBtn}
          </View>
        ) : null}

        <Row icon="document-text-outline" label="Documents (KYC)" sub="NID, selfie, license, bike papers" open={panel === 'kyc'} onPress={() => toggle('kyc')} />
        {panel === 'kyc' ? (
          <View style={{ padding: 14, paddingTop: 0 }}>
            <Text style={{ color: colors.muted, marginBottom: 12, lineHeight: 20 }}>Upload clear photos. Only you and our team can see them. Once uploaded, a document stays on file and cannot be removed.</Text>
            <DocCard title="National ID – front" hint="Required" value={f.kyc.nidFront} onChange={(v) => setKyc('nidFront', v)} locked={locked} />
            <DocCard title="National ID – back" hint="Required" value={f.kyc.nidBack} onChange={(v) => setKyc('nidBack', v)} locked={locked} />
            <DocCard title="Selfie holding your ID" value={f.kyc.selfie} onChange={(v) => setKyc('selfie', v)} locked={locked} />
            <DocCard title="Driving license – front" value={f.kyc.license} onChange={(v) => setKyc('license', v)} locked={locked} />
            <DocCard title="Driving license – back" value={f.kyc.licenseBack} onChange={(v) => setKyc('licenseBack', v)} locked={locked} />
            <DocCard title="Bike registration papers – front" value={f.kyc.bikePapers} onChange={(v) => setKyc('bikePapers', v)} locked={locked} />
            <DocCard title="Bike registration papers – back" value={f.kyc.bikePapersBack} onChange={(v) => setKyc('bikePapersBack', v)} locked={locked} />
            {!locked ? <Button title="Submit for review" onPress={() => save(true)} loading={busy} style={{ marginBottom: 14 }} /> : null}
            {canAdd ? <Button title="Save new documents" onPress={() => save(false)} loading={busy} style={{ marginBottom: 14 }} /> : null}
          </View>
        ) : null}

        <Row icon="wallet-outline" label="Payout account" sub={f.payout || 'bKash or Nagad, not added'} open={panel === 'pay'} onPress={() => toggle('pay')} last={panel !== 'pay'} />
        {panel === 'pay' ? (
          <View style={{ padding: 14, paddingTop: 6 }}>
            <Input label="bKash / Nagad number" value={f.payout} onChangeText={(v) => set('payout', v)} keyboardType="phone-pad" />
            {SaveBtn}
          </View>
        ) : null}
      </View>

      <View style={cardStyle}>
        <Row icon="chatbubbles-outline" label="Chat with admin" sub="Ask about payments, cash or your account" onPress={() => router.push('/support')} right={<>{unread > 0 ? <View style={{ backgroundColor: colors.brand, borderRadius: 999, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, marginRight: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{unread}</Text></View> : null}<Ionicons name="chevron-forward" size={20} color={colors.muted} /></>} />
        <Row icon="notifications-outline" label="Test the new-order ring" onPress={testRing} />
        <Row icon="shield-checkmark-outline" label="Privacy policy" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} />
        <Row icon="log-out-outline" label="Log out" danger onPress={out} />
        <Row icon="trash-outline" label="Delete account" danger onPress={deleteAccount} last />
      </View>
    </ScrollView>
  );
}
