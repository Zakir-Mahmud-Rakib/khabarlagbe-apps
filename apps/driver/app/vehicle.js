import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../src/api';
import { colors } from '../src/theme';
import { Button, Input } from '../src/ui';
import { useLang, useT } from '../src/i18n';

// Sign-up step 3: choose the vehicle. It is saved once and then locked (only admin can change it).
export default function Vehicle() {
  const t = useT();
  const router = useRouter();
  const lang = useLang((s) => s.lang);
  const [types, setTypes] = useState(null);
  const [pick, setPick] = useState('');
  const [plate, setPlate] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/driver/profile').then((p) => {
      setTypes(p.vehicleTypes || []);
      if (p.vehicleLocked) router.replace('/documents');
    }).catch((e) => Alert.alert(t('couldNotLoad'), e.message));
  }, []);

  const chosen = (types || []).find((x) => x._id === pick);
  const name = (x) => (lang === 'bn' ? x.nameBn || x.name : x.name);
  const go = async () => {
    setBusy(true);
    try {
      await api.put('/driver/profile', { vehicleTypeId: pick, plate: plate.trim() || undefined });
      router.replace('/documents');
    } catch (e) { Alert.alert(t('couldNotSave'), e.message); } finally { setBusy(false); }
  };
  const confirm = () => Alert.alert(t('confirmVehicle', { x: name(chosen) }), t('vehicleWarn'), [{ text: t('cancel'), style: 'cancel' }, { text: t('continueBtn'), onPress: go }]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 56, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>{[1, 2, 3, 4].map((n) => <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: n <= 3 ? colors.primary : colors.border }} />)}</View>
        <Text style={{ color: '#1F6F8B', fontWeight: '700', fontSize: 13 }}>{t('stepOf', { a: 3, b: 4 })}</Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 8, lineHeight: 34 }}>{t('chooseVehicle')}</Text>
        <View style={{ flexDirection: 'row', gap: 10, backgroundColor: '#FFF3D6', borderRadius: 16, padding: 14, marginVertical: 14 }}>
          <Ionicons name="lock-closed-outline" size={22} color="#5A4300" />
          <Text style={{ flex: 1, color: '#5A4300', lineHeight: 20, fontSize: 14 }}>{t('vehicleWarn')}</Text>
        </View>
        {!types ? <ActivityIndicator color={colors.primary} /> : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
            {types.map((x) => {
              const on = pick === x._id;
              return (
                <Pressable key={x._id} onPress={() => setPick(x._id)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ width: '48%', minHeight: 92, borderRadius: 18, borderWidth: on ? 2 : 1.5, borderColor: on ? colors.primary : '#E1DACB', backgroundColor: '#fff', padding: 16, justifyContent: 'center' }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary }}>{name(x)}</Text>
                  <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>{lang === 'bn' ? x.name : x.nameBn}</Text>
                  {on ? <View style={{ position: 'absolute', top: 10, right: 10, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark" size={14} color={colors.primary} /></View> : null}
                </Pressable>
              );
            })}
          </View>
        )}
        {chosen && chosen.docRule === 'full' ? <View style={{ marginTop: 16 }}><Input label={t('plateNeeded')} value={plate} onChangeText={setPlate} placeholder={t('plateEg')} /></View> : null}
        {chosen ? <Text style={{ color: colors.muted, marginTop: 12, lineHeight: 20 }}>{chosen.docRule === 'nid' ? t('ruleNid') : t('ruleFull')}</Text> : null}
      </ScrollView>
      <View style={{ padding: 24, paddingTop: 8 }}>
        <Button title={chosen ? t('confirmVehicle', { x: name(chosen) }) : t('chooseVehicle')} onPress={confirm} disabled={!chosen || (chosen.docRule === 'full' && !plate.trim())} loading={busy} />
      </View>
    </View>
  );
}
