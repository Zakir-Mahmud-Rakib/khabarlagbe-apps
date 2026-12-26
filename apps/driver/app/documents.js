import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { useDrive } from '../src/ride';
import { colors, radius } from '../src/theme';
import { Button, Input } from '../src/ui';
import { DocTile } from '../src/kit';
import { nd, useT } from '../src/i18n';

// key, label key, tile colours (soft bg, text, dashed border)
const DOCS = [
  ['nidFront', 'nidFront', '#E8E4FB', '#3D2E9B', '#9C8EE8'],
  ['nidBack', 'nidBack', '#DDF1F7', '#0B5A73', '#6FC0D8'],
  ['selfie', 'selfie', '#FFE3EC', '#9B2A52', '#F08AAE'],
  ['license', 'license', '#FFF1D6', '#7A5200', '#EDB84A'],
  ['vehiclePapers', 'vehiclePapers', '#E3F1F6', '#0E2F38', '#7FB5C8'],
];

export default function Documents() {
  const t = useT();
  const router = useRouter();
  const reload = useDrive((s) => s.loadProfile);
  const [f, setF] = useState(null);
  const [keys, setKeys] = useState(['nidFront', 'nidBack', 'selfie', 'license', 'vehiclePapers']);
  const [rule, setRule] = useState('full');
  const [vname, setVname] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/driver/profile').then((p) => {
      const d = p.driver || {};
      if (!p.vehicleLocked) { router.replace('/vehicle'); return; }
      setKeys(p.docKeys || keys);
      const vt = d.vehicleType || {};
      setRule((p.vehicleTypes || []).find((x) => x._id === (vt._id || vt))?.docRule || 'full');
      setVname(vt.nameBn || vt.name || '');
      setF({
        vehicleTypeId: d.vehicleType?._id || d.vehicleType || '', plate: d.plate || '', vehicleModel: d.vehicleModel || '',
        homeAddress: d.homeAddress || '', emergencyPhone: d.emergencyPhone || '', payout: d.payout || '',
        kyc: { nidFront: '', nidBack: '', selfie: '', license: '', vehiclePapers: '', ...(d.kyc || {}) },
      });
    }).catch((e) => Alert.alert(t('couldNotLoad'), e.message));
  }, []);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setDoc = (k, v) => setF((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));

  const save = async (submit, contactOnly) => {
    setBusy(true);
    try {
      const d = await api.put('/driver/profile', {
        plate: f.plate, vehicleModel: f.vehicleModel, homeAddress: f.homeAddress, emergencyPhone: f.emergencyPhone, payout: f.payout,
        ...(contactOnly ? {} : { docs: Object.fromEntries(DOCS.map(([k]) => [k, f.kyc[k]])) }), submit: !!submit,
      });
      setF((p) => ({ ...p, kyc: { ...p.kyc, status: d.driver.kyc?.status, note: d.driver.kyc?.note } }));
      reload();
      Alert.alert(submit ? t('sentReview') : t('saved'), submit ? t('sentReviewSub') : t('savedSub'));
    } catch (e) { Alert.alert(t('couldNotSave'), e.message); } finally { setBusy(false); }
  };

  const top = (
    <View style={{ backgroundColor: '#fff', paddingTop: 48, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} accessibilityLabel="Back" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </Pressable>
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{t('myDocs')}</Text>
    </View>
  );
  if (!f) return <View style={{ flex: 1, backgroundColor: colors.page }}>{top}<ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /></View>;

  const status = f.kyc.status || 'none';
  const locked = status === 'pending' || status === 'approved';
  const SHOW = DOCS.filter(([k]) => keys.includes(k));
  const left = SHOW.filter(([k]) => !f.kyc[k]);
  const doneN = SHOW.length - left.length;
  const ready = left.length === 0 && (rule === 'nid' || f.plate.trim());

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {top}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>{[1, 2, 3, 4].map((n) => <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />)}</View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#1F6F8B', fontWeight: '700', fontSize: 13 }}>{t('stepOf', { a: 4, b: 4 })}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.accent, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}><Ionicons name="lock-closed" size={12} color={colors.primary} /><Text style={{ fontWeight: '800', fontSize: 12, color: colors.primary }}>{vname}</Text></View>
        </View>
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 6 }}>{t('yourDocs')}</Text>
        <Text style={{ color: colors.muted, lineHeight: 20, marginVertical: 8 }}>{rule === 'nid' ? t('ruleNid') : t('ruleFull')}</Text>
        {rule === 'full' ? <Input label={t('plate')} value={f.plate} onChangeText={(v) => set('plate', v)} placeholder={t('plateEg')} /> : null}
        {rule === 'full' ? <Input label={t('model')} value={f.vehicleModel} onChangeText={(v) => set('vehicleModel', v)} /> : null}
        <Input label={t('homeAddr')} value={f.homeAddress} onChangeText={(v) => set('homeAddress', v)} />
        <Input label={t('emergency')} value={f.emergencyPhone} onChangeText={(v) => set('emergencyPhone', v.replace(/[^0-9+]/g, ''))} keyboardType="phone-pad" />
        <Input label={t('payoutNo')} value={f.payout} onChangeText={(v) => set('payout', v)} keyboardType="phone-pad" />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, marginBottom: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{t('docsTitle')} · {nd(doneN)}/{nd(SHOW.length)}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, alignSelf: 'center' }}>{t('tapPhoto')}</Text>
        </View>
        <View style={{ height: 10, borderRadius: 99, backgroundColor: colors.border, marginBottom: 12 }}>
          <View style={{ width: `${Math.round((doneN / Math.max(1, SHOW.length)) * 100)}%`, height: 10, borderRadius: 99, backgroundColor: colors.success }} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {SHOW.map(([k, lk, bg, fg, bd]) => <DocTile key={k} title={t(lk)} value={f.kyc[k]} onChange={(u) => setDoc(k, u)} locked={locked} bg={bg} fg={fg} border={bd} />)}
        </View>
        <Text style={{ color: left.length ? '#0E2F38' : '#0E5A33', fontSize: 13, marginVertical: 12 }}>{left.length ? t('remaining', { x: left.map(([, lk]) => t(lk)).join(', ') }) : t('allDone')}</Text>

        {locked ? <Button title={t('save')} variant="outline" onPress={() => save(false, true)} loading={busy} style={{ marginBottom: 10 }} /> : null}
        {!locked ? <Button title={t('save')} variant="outline" onPress={() => save(false)} loading={busy} style={{ marginBottom: 10 }} /> : null}
        {status !== 'approved' && status !== 'pending' ? <Button title={status === 'rejected' ? t('sendAgain') : t('submitApproval')} onPress={() => save(true)} loading={busy} disabled={!ready} /> : null}
        <Text style={{ fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 10 }}>{t('afterSubmit')}</Text>
      </ScrollView>
    </View>
  );
}
