import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useJobs } from '../../src/jobs';
import { colors, radius } from '../../src/theme';
import PasswordPrompt from '../../src/PasswordPrompt';
import { Button, Input } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';
import { DocCard, StatusPill, snapAndUpload } from '../../src/kit';
import { docKeysFor, DOC_TITLES } from '../../src/me';
import PhotoViewer from '../../src/PhotoViewer';

const cardStyle = { backgroundColor: '#fff', borderRadius: radius.md, marginBottom: 12, shadowColor: '#0E2F38', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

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
  const [zoom, setZoom] = useState(false);

  const [loadErr, setLoadErr] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setLoadErr('');
    api.get('/auth/me').then((d) => {
      const u = d.user, r = u.rider || {};
      setF({
        name: u.name || '', email: u.email || '', avatar: u.avatar || '',
        vehicleType: r.vehicleType || '', plate: r.plate || '', homeAddress: r.homeAddress || '',
        emergencyPhone: r.emergencyPhone || '', payout: r.payout || '',
        guarantorName: r.guarantorName || '', guarantorPhone: r.guarantorPhone || '',
        kyc: { nidFront: '', nidBack: '', selfie: '', license: '', licenseBack: '', bikePapers: '', bikePapersBack: '', guarantorNidFront: '', guarantorNidBack: '', ...(r.kyc || {}) },
      });
    }).catch((e) => setLoadErr(e.message || 'Could not load your profile'));
  }, [tick]);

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
    if (submitKyc && !docKeysFor(f.vehicleType).every((k) => f.kyc[k])) return Alert.alert('Add every required document first');
    setBusy(true);
    try {
      const d = await api.put('/auth/me', {
        name: f.name.trim(), email: f.email.trim(), avatar: f.avatar,
        rider: {
          plate: f.plate, guarantorName: f.guarantorName, guarantorPhone: f.guarantorPhone, homeAddress: f.homeAddress, emergencyPhone: f.emergencyPhone, payout: f.payout,
          kyc: { nidFront: f.kyc.nidFront, nidBack: f.kyc.nidBack, selfie: f.kyc.selfie, license: f.kyc.license, licenseBack: f.kyc.licenseBack, bikePapers: f.kyc.bikePapers, bikePapersBack: f.kyc.bikePapersBack, guarantorNidFront: f.kyc.guarantorNidFront, guarantorNidBack: f.kyc.guarantorNidBack, submit: !!submitKyc },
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
  const [delOpen, setDelOpen] = useState(false);
  const deleteAccount = () => setDelOpen(true);
  const runDelete = async (pw) => {
    setDelOpen(false);
    try { await api.post('/auth/me/delete', { password: pw }); setOnline(false); logout(); }
    catch (e) { Alert.alert('Could not delete', e.message); }
  };

  if (!f) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page, padding: 24 }}>{loadErr ? <><Text style={{ color: colors.muted, textAlign: 'center', marginBottom: 12 }}>{loadErr}</Text><Pressable onPress={() => setTick((n) => n + 1)} style={{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.primary }}><Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text></Pressable></> : <ActivityIndicator color={colors.primary} />}</View>;
  const status = f.kyc.status || 'none';
  const locked = status === 'pending' || status === 'approved';
  const DOCS = docKeysFor(f.vehicleType);
  const cycle = f.vehicleType === 'bicycle';
  const docs = DOCS.filter((k) => f.kyc[k]).length;
  const canAdd = status === 'approved' && DOCS.some((k) => !f.kyc[k]);
  const SaveBtn = <Button title="Save changes" onPress={() => save(false)} loading={busy} style={{ marginBottom: 14 }} />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <PasswordPrompt visible={delOpen} title="Delete account" message="This permanently deletes your rider account. Enter your password to confirm." onCancel={() => setDelOpen(false)} onSubmit={runDelete} />
      <Text style={{ fontSize: 26, fontWeight: '800', marginBottom: 14, color: colors.text }}>Profile</Text>

      <View style={[cardStyle, { alignItems: 'center', paddingVertical: 20 }]}>
        <Pressable onPress={() => (f.avatar ? setZoom(true) : changePhoto())} style={{ width: 96, height: 96 }}>
          {f.avatar ? (
            <Image source={{ uri: f.avatar }} style={{ width: 96, height: 96, borderRadius: 48 }} />
          ) : (
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 40, fontWeight: '800', color: colors.text }}>{(f.name || '?')[0].toUpperCase()}</Text>
            </View>
          )}
          <Pressable onPress={changePhoto} style={{ position: 'absolute', right: -2, bottom: -2, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.accent, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            {photoBusy ? <ActivityIndicator color={colors.primary} size="small" /> : <Ionicons name="camera" size={15} color={colors.primary} />}
          </Pressable>
        </Pressable>
        <PhotoViewer uri={f.avatar} title="Your photo" visible={zoom} onClose={() => setZoom(false)} />
        <Text style={{ fontSize: 19, fontWeight: '800', marginTop: 10, color: colors.text }}>{f.name}</Text>
        <Text style={{ color: colors.muted, marginBottom: 8 }}>{user?.phone}</Text>
        <StatusPill status={status} />
      </View>

      {status !== 'approved' ? (
        <View style={[cardStyle, { padding: 14, backgroundColor: '#FFF3D6', borderWidth: 1.5, borderColor: '#F2D48A' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="shield-checkmark-outline" size={21} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>Verify your account</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{docs} of {DOCS.length} documents added</Text>
            </View>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.border, marginTop: 12 }}>
            <View style={{ width: `${Math.max(4, (docs / DOCS.length) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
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

        <Row icon="lock-closed-outline" label={cycle ? 'Cycle' : f.vehicleType ? 'Bike' : 'Vehicle'} sub={f.vehicleType ? `Locked at sign-up. To change it, contact admin.${f.plate ? ' · ' + f.plate : ''}` : 'Not chosen yet'} onPress={f.vehicleType ? undefined : () => router.push('/setup')} />
        <Row icon="document-text-outline" label="Documents (KYC)" sub={cycle ? 'Your NID and guarantor NID' : 'NID, selfie, licence, bike papers'} open={panel === 'kyc'} onPress={() => toggle('kyc')} />
        {panel === 'kyc' ? (
          <View style={{ padding: 14, paddingTop: 0 }}>
            <Text style={{ color: colors.muted, marginBottom: 12, lineHeight: 20 }}>Upload clear photos. Only you and our team can see them. Once uploaded, a document stays on file and cannot be removed.</Text>
            {cycle ? (
              <>
                <Input label="Guarantor name" value={f.guarantorName} onChangeText={(v) => set('guarantorName', v)} editable={!locked} />
                <Input label="Guarantor phone" value={f.guarantorPhone} onChangeText={(v) => set('guarantorPhone', v)} keyboardType="phone-pad" editable={!locked} />
              </>
            ) : null}
            {DOCS.map((k) => <DocCard key={k} title={DOC_TITLES[k]} hint="Required" value={f.kyc[k]} onChange={(v) => setKyc(k, v)} locked={locked} />)}
            {!locked ? <Button title="Submit for approval" onPress={() => save(true)} loading={busy} style={{ marginBottom: 14 }} /> : null}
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
