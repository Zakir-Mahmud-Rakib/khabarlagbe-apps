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
  ['vehiclePapers', 'vehiclePapers', '#E3F1F6', '#12305A', '#7FB5C8'],
];

export default function Documents() {
  const t = useT();
  const router = useRouter();
  const reload = useDrive((s) => s.loadProfile);
  const [f, setF] = useState(null);
  const [types, setTypes] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/driver/profile').then((p) => {
      const d = p.driver || {};
      setTypes(p.vehicleTypes || []);
      setF({
        vehicleTypeId: d.vehicleType?._id || d.vehicleType || '', plate: d.plate || '', vehicleModel: d.vehicleModel || '',
        homeAddress: d.homeAddress || '', emergencyPhone: d.emergencyPhone || '', payout: d.payout || '',
        kyc: { nidFront: '', nidBack: '', selfie: '', license: '', vehiclePapers: '', ...(d.kyc || {}) },
      });
    }).catch((e) => Alert.alert(t('couldNotLoad'), e.message));
  }, []);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setDoc = (k, v) => setF((p) => ({ ...p, kyc: { ...p.kyc, [k]: v } }));

  const save = async (submit) => {
    setBusy(true);
    try {
      const d = await api.put('/driver/profile', {
        vehicleTypeId: f.vehicleTypeId || undefined, plate: f.plate, vehicleModel: f.vehicleModel, homeAddress: f.homeAddress, emergencyPhone: f.emergencyPhone, payout: f.payout,
        docs: Object.fromEntries(DOCS.map(([k]) => [k, f.kyc[k]])), submit: !!submit,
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
  const left = DOCS.filter(([k]) => !f.kyc[k]);
  const doneN = DOCS.length - left.length;
  const ready = left.length === 0 && f.vehicleTypeId && f.plate.trim();

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {top}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 }}>{t('yourVehicle')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {types.map((ty) => {
            const on = f.vehicleTypeId === ty._id;
            return (
              <Pressable key={ty._id} disabled={status === 'approved'} onPress={() => set('vehicleTypeId', ty._id)} style={{ paddingHorizontal: 18, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primary : '#fff', borderWidth: 1, borderColor: on ? colors.primary : colors.border, opacity: status === 'approved' && !on ? 0.4 : 1 }}>
                <Text style={{ fontWeight: '700', color: on ? '#fff' : colors.text }}>{ty.nameBn || ty.name}</Text>
              </Pressable>
            );
          })}
        </View>
        <Input label={t('plate')} value={f.plate} onChangeText={(v) => set('plate', v)} placeholder={t('plateEg')} />
        <Input label={t('model')} value={f.vehicleModel} onChangeText={(v) => set('vehicleModel', v)} />
        <Input label={t('homeAddr')} value={f.homeAddress} onChangeText={(v) => set('homeAddress', v)} />
        <Input label={t('emergency')} value={f.emergencyPhone} onChangeText={(v) => set('emergencyPhone', v.replace(/[^0-9+]/g, ''))} keyboardType="phone-pad" />
        <Input label={t('payoutNo')} value={f.payout} onChangeText={(v) => set('payout', v)} keyboardType="phone-pad" />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, marginBottom: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{t('docsTitle')} · {nd(doneN)}/{nd(5)}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, alignSelf: 'center' }}>{t('tapPhoto')}</Text>
        </View>
        <View style={{ height: 10, borderRadius: 99, backgroundColor: colors.border, marginBottom: 12 }}>
          <View style={{ width: `${doneN * 20}%`, height: 10, borderRadius: 99, backgroundColor: colors.success }} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {DOCS.map(([k, lk, bg, fg, bd]) => <DocTile key={k} title={t(lk)} value={f.kyc[k]} onChange={(u) => setDoc(k, u)} locked={locked} bg={bg} fg={fg} border={bd} />)}
        </View>
        <Text style={{ color: left.length ? '#12305A' : '#0E5A33', fontSize: 13, marginVertical: 12 }}>{left.length ? t('remaining', { x: left.map(([, lk]) => t(lk)).join(', ') }) : t('allDone')}</Text>

        {!locked ? <Button title={t('save')} variant="outline" onPress={() => save(false)} loading={busy} style={{ marginBottom: 10 }} /> : null}
        {status !== 'approved' && status !== 'pending' ? <Button title={status === 'rejected' ? t('sendAgain') : t('sendReview')} onPress={() => save(true)} loading={busy} disabled={!ready} /> : null}
        <Text style={{ fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 10 }}>{t('lockedNote')}</Text>
      </ScrollView>
    </View>
  );
}
