import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useJobs } from '../../src/jobs';
import { colors, radius } from '../../src/theme';
import { Button, Card, Input } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';
import { Chips, DocCard, Section, StatusPill, snapAndUpload } from '../../src/kit';

export default function Profile() {
  const { user, logout } = useAuth();
  const setOnline = useJobs((s) => s.setOnline);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    api.get('/auth/me').then((d) => {
      const u = d.user, r = u.rider || {};
      setF({
        name: u.name || '', email: u.email || '', avatar: u.avatar || '',
        vehicleType: r.vehicleType || '', plate: r.plate || '', homeAddress: r.homeAddress || '',
        emergencyPhone: r.emergencyPhone || '', payout: r.payout || '',
        kyc: { nidFront: '', nidBack: '', selfie: '', license: '', bikePapers: '', ...(r.kyc || {}) },
      });
    }).catch(() => {});
  }, []);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setKyc = (k, v) => setF((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));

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
          kyc: { nidFront: f.kyc.nidFront, nidBack: f.kyc.nidBack, selfie: f.kyc.selfie, license: f.kyc.license, bikePapers: f.kyc.bikePapers, submit: !!submitKyc },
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

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 30, fontWeight: '800', marginBottom: 14, color: colors.text }}>Profile</Text>

      <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
        <Pressable onPress={changePhoto} style={{ width: 104, height: 104 }}>
          {f.avatar ? (
            <Image source={{ uri: f.avatar }} style={{ width: 104, height: 104, borderRadius: 52 }} />
          ) : (
            <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 44, fontWeight: '800', color: colors.text }}>{(f.name || '?')[0].toUpperCase()}</Text>
            </View>
          )}
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            {photoBusy ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="camera" size={16} color="#fff" />}
          </View>
        </Pressable>
        <Text style={{ fontSize: 20, fontWeight: '800', marginTop: 10, color: colors.text }}>{f.name}</Text>
        <Text style={{ color: colors.muted, marginBottom: 8 }}>{user?.phone}</Text>
        <StatusPill status={status} />
      </Card>

      <Section title="Personal info" />
      <Card>
        <Input label="Full name" value={f.name} onChangeText={(v) => set('name', v)} />
        <Input label="Email" value={f.email} onChangeText={(v) => set('email', v)} autoCapitalize="none" keyboardType="email-address" />
        <Input label="Home address" value={f.homeAddress} onChangeText={(v) => set('homeAddress', v)} />
        <Input label="Emergency contact" value={f.emergencyPhone} onChangeText={(v) => set('emergencyPhone', v)} keyboardType="phone-pad" style={{}} />
      </Card>

      <Section title="Vehicle" />
      <Card>
        <Chips items={[['motorbike', 'Motorbike'], ['bicycle', 'Bicycle'], ['scooter', 'Scooter']]} value={f.vehicleType} onChange={(v) => set('vehicleType', v)} />
        <Input label="Plate number" value={f.plate} onChangeText={(v) => set('plate', v)} autoCapitalize="characters" />
      </Card>

      <Section title="Payout" />
      <Card>
        <Input label="bKash / Nagad number" value={f.payout} onChangeText={(v) => set('payout', v)} keyboardType="phone-pad" />
      </Card>

      <Button title="Save changes" onPress={() => save(false)} loading={busy} />

      <View style={{ height: 24 }} />
      <Section title="Documents (KYC)" />
      {status === 'rejected' && f.kyc.note ? <Text style={{ color: colors.danger, marginBottom: 10 }}>Rejected: {f.kyc.note}</Text> : null}
      <Text style={{ color: colors.muted, marginBottom: 12, lineHeight: 20 }}>Upload clear photos. Only you and our team can see them.</Text>
      <DocCard title="National ID – front" hint="Required" value={f.kyc.nidFront} onChange={(v) => setKyc('nidFront', v)} />
      <DocCard title="National ID – back" hint="Required" value={f.kyc.nidBack} onChange={(v) => setKyc('nidBack', v)} />
      <DocCard title="Selfie holding your ID" value={f.kyc.selfie} onChange={(v) => setKyc('selfie', v)} />
      <DocCard title="Driving license" value={f.kyc.license} onChange={(v) => setKyc('license', v)} />
      <DocCard title="Bike registration papers" value={f.kyc.bikePapers} onChange={(v) => setKyc('bikePapers', v)} />
      <Button title={status === 'pending' ? 'Update and re-submit' : 'Submit for review'} onPress={() => save(true)} loading={busy} />

      <View style={{ height: 20 }} />
      <Button title="Test the new-order ring" variant="outline" onPress={testRing} />
      <Button title="Log out" variant="danger" onPress={out} style={{ marginTop: 12 }} />
      <Button title="Privacy policy" variant="outline" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} style={{ marginTop: 12 }} />
      <Button title="Delete account" variant="danger" onPress={deleteAccount} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}
