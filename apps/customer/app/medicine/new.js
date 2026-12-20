import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useMed } from '../../src/med';
import useBrowseLoc from '../../src/useBrowseLoc';
import { authSource, choosePhoto, uploadPrivate } from '../../src/photo';
import { colors, modes } from '../../src/theme';
import { useT } from '../../src/i18n';

const M = modes.medicine;
const DAYS = [3, 5, 7, 10, 15, 30];

export default function NewMedicineRequest() {
  const t = useT();
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const { loc } = useBrowseLoc();
  const wanted = useMed((s) => s.wanted);
  const setQty = useMed((s) => s.setQty);
  const remove = useMed((s) => s.remove);
  const clear = useMed((s) => s.clear);
  const [photos, setPhotos] = useState([]); // [{id,url}]
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(7);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [scan, setScan] = useState(null); // null | 'busy' | list | {error}
  const [perDay, setPerDay] = useState({}); // medicineId -> doses per day read from the prescription
  const [daysRead, setDaysRead] = useState(0); // days found on the prescription
  const add = useMed((st) => st.add);
  const needsRx = wanted.some((w) => w.rx);

  const addPhoto = async () => {
    if (photos.length >= 5) return;
    const camera = await new Promise((res) => Alert.alert(t('Prescription photo'), t('Where is the photo?'), [
      { text: t('Take photo'), onPress: () => res(true) },
      { text: t('Gallery'), onPress: () => res(false) },
      { text: t('Cancel'), style: 'cancel', onPress: () => res(null) },
    ], { cancelable: true, onDismiss: () => res(null) }));
    if (camera === null) return;
    try {
      const uri = await choosePhoto({ camera });
      if (!uri) return;
      setBusy(true);
      const up = await uploadPrivate(uri);
      setPhotos((p) => [...p, up]);
      readRx(up.id);
    } catch (e) { Alert.alert(t('Could not upload'), e.message); } finally { setBusy(false); }
  };

  const readRx = async (imageId) => {
    setScan('busy');
    try {
      const d = await api.post('/rx/scan', { imageId });
      setScan(d.items.filter((i) => i.matches.length));
      if (d.days) { setDays(d.days); setDaysRead(d.days); }
    } catch (e) { setScan({ error: e.message }); }
  };
  const counted = (m) => /tab|cap/i.test(m.form || ''); // tablets and capsules are counted per day
  const pick = (m, pd) => {
    add(m);
    if (pd && counted(m)) { setPerDay((x) => ({ ...x, [m.id]: pd })); setQty(m.id, pd * days); }
  };
  const chooseDays = (d) => {
    setDays(d);
    wanted.forEach((w) => { if (perDay[w.medicineId] && counted(w)) setQty(w.medicineId, perDay[w.medicineId] * d); });
  };

  const send = async () => {
    if (!loc) return Alert.alert(t('Choose your delivery address first'));
    if (!photos.length && !wanted.length) return Alert.alert(t('Add a prescription photo or choose medicines'));
    if (needsRx && !photos.length) return Alert.alert(t('A prescription photo is needed for medicines marked Rx'));
    setSending(true);
    try {
      const d = await api.post('/rx', {
        images: photos.map((p) => p.id), days: photos.length ? days : undefined, note: note.trim(),
        wanted: wanted.map((w) => ({ medicineId: w.medicineId, qty: w.qty })),
        address: { line: loc.label, lat: loc.lat, lng: loc.lng, phone: user?.phone },
      });
      clear();
      router.replace(`/medicine/${d.request._id}`);
    } catch (e) { Alert.alert(t('Could not send'), e.message); } finally { setSending(false); }
  };

  const Sec = ({ n, title, children }) => (
    <View style={{ marginBottom: 20 }}>
      <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginBottom: 8 }}>{n}. {title}</Text>
      {children}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={colors.text} /></Pressable>
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginLeft: 4 }}>{t('Medicine request')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
        <Sec n={1} title={t('Prescription photo')}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {photos.map((p, i) => (
              <View key={p.id} style={{ marginRight: 10 }}>
                <Image source={authSource(p.url)} style={{ width: 96, height: 120, borderRadius: 12, backgroundColor: '#EEE' }} />
                <Pressable onPress={() => setPhotos(photos.filter((_, j) => j !== i))} style={{ position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={14} color="#fff" /></Pressable>
              </View>
            ))}
            {photos.length < 5 && (
              <Pressable onPress={addPhoto} style={{ width: 96, height: 120, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: M.accent, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
                {busy ? <ActivityIndicator color={M.accent} /> : <><Ionicons name="camera" size={28} color={M.accent} /><Text style={{ color: M.accent, fontWeight: '700', fontSize: 12, marginTop: 4 }}>{t('Add photo')}</Text></>}
              </Pressable>
            )}
          </ScrollView>
          <Text style={{ fontSize: 12, color: colors.muted, marginTop: 8 }}>{t('Clear photo. The doctor’s name and date should be visible. Only pharmacies that can bid on your request see it.')}</Text>
        </Sec>
        {scan ? (
          <View style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#D9D6EE', borderLeftWidth: 4, borderLeftColor: M.accent, padding: 14, marginBottom: 20 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>{t('Medicines read from your prescription')}</Text>
            {scan && scan.error ? <Text style={{ color: colors.muted, marginTop: 6 }}>{scan.error}</Text> : scan === 'busy' ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}><ActivityIndicator color={M.accent} /><Text style={{ marginLeft: 10, color: colors.muted }}>{t('Reading the prescription…')}</Text></View> : scan.length === 0 ? <Text style={{ color: colors.muted, marginTop: 6 }}>{t('Could not read any medicine. The pharmacist will read the photo.')}</Text> : (
              <>
                <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2, marginBottom: 6 }}>{t('Tap to add. Please check the name and strength.')}</Text>
                {scan.map((it, k) => (
                  <View key={k} style={{ borderTopWidth: k ? 1 : 0, borderTopColor: '#EFEAF6', paddingVertical: 8 }}>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{t('Read')}: {it.read}{it.perDay ? ` · ${t('{n} per day', { n: it.perDay })} × ${days} ${t('days')} = ${it.perDay * days}` : ''}</Text>
                    {it.matches.slice(0, 3).map((m) => {
                      const on = wanted.some((w) => w.medicineId === m.id);
                      return (
                        <Pressable key={m.id} onPress={() => (on ? remove(m.id) : pick(m, it.perDay))} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                          <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={M.accent} />
                          <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={{ fontWeight: '700', color: colors.text }}>{m.brand} <Text style={{ fontWeight: '400', color: colors.muted }}>{m.strength}</Text></Text>
                            <Text style={{ fontSize: 12, color: colors.muted }}>{m.generic} · {m.form}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </>
            )}
          </View>
        ) : null}
        {photos.length > 0 && (
          <Sec n={2} title={t('How many days of medicine?')}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {DAYS.map((d) => (
                <Pressable key={d} onPress={() => chooseDays(d)} style={{ minWidth: 54, height: 42, borderRadius: 12, marginRight: 8, marginBottom: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: days === d ? M.accent : '#fff', borderWidth: 1, borderColor: days === d ? M.accent : '#E7E3EE' }}>
                  <Text style={{ fontWeight: '700', color: days === d ? '#fff' : colors.text }}>{d}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: 12, color: colors.muted }}>{daysRead && days === daysRead ? t('Read from your prescription: {n} days. You can change it.', { n: daysRead }) : t('The pharmacist works out the quantity from the prescription and these days.')}</Text>
          </Sec>
        )}
        <Sec n={photos.length ? 3 : 2} title={t('Medicines you chose')}>
          {wanted.length === 0 ? <Text style={{ color: colors.muted }}>{t('None. You can search and add medicines.')}</Text> : wanted.map((w) => (
            <View key={w.medicineId} style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E3EE', padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{w.name} <Text style={{ fontWeight: '400', color: colors.muted }}>{w.strength}</Text></Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{w.generic} · {w.form}{w.rx ? ' · Rx' : ''}</Text>
              </View>
              <Pressable onPress={() => setQty(w.medicineId, w.qty - 1)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="remove" size={18} color={M.accent} /></Pressable>
              <Text style={{ width: 34, textAlign: 'center', fontWeight: '800' }}>{w.qty}</Text>
              <Pressable onPress={() => setQty(w.medicineId, w.qty + 1)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: M.accent, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="add" size={18} color="#fff" /></Pressable>
              <Pressable onPress={() => remove(w.medicineId)} style={{ marginLeft: 8 }}><Ionicons name="trash-outline" size={20} color={colors.danger} /></Pressable>
            </View>
          ))}
          <Pressable onPress={() => router.push('/medicine/search')}><Text style={{ color: M.accent, fontWeight: '700', marginTop: 4 }}>+ {t('Search and add medicine')}</Text></Pressable>
        </Sec>
        <Sec n={photos.length ? 4 : 3} title={t('Note (optional)')}>
          <TextInput value={note} onChangeText={setNote} placeholder={t('e.g. Square brand if possible')} placeholderTextColor={colors.muted} style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E3EE', height: 48, paddingHorizontal: 14, color: colors.text }} />
        </Sec>
        <Sec n={photos.length ? 5 : 4} title={t('Deliver to')}>
          <View style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E3EE', padding: 12, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="location" size={22} color={M.accent} />
            <Text style={{ marginLeft: 10, flex: 1, color: colors.text }} numberOfLines={2}>{loc?.label || t('Finding you…')}</Text>
          </View>
          <Text style={{ fontSize: 12, color: colors.muted, marginTop: 6 }}>{t('Change the address from the Home screen.')}</Text>
        </Sec>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', padding: 14, paddingBottom: 26, borderTopWidth: 1, borderTopColor: colors.border }}>
        <Pressable disabled={sending || busy} onPress={send} style={{ height: 52, borderRadius: 12, backgroundColor: sending || busy ? '#A9A7D4' : M.accent, alignItems: 'center', justifyContent: 'center' }}>
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{t('Send to nearby pharmacies')}</Text>}
        </Pressable>
      </View>
    </View>
  );
}
