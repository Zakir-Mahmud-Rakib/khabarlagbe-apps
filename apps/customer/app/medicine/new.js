import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useMed } from '../../src/med';
import useBrowseLoc from '../../src/useBrowseLoc';
import { authSource, choosePhoto, uploadPrivate } from '../../src/photo';
import { colors, modes } from '../../src/theme';
import { useT } from '../../src/i18n';
import { useKind } from '../../src/kind';

const M = modes.medicine;
const DAYS = [3, 5, 7, 10, 15, 30];

export default function NewMedicineRequest() {
  useKind('medicine');
  const t = useT();
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const { loc } = useBrowseLoc();
  const wanted = useMed((s) => s.wanted);
  const setQty = useMed((s) => s.setQty);
  const remove = useMed((s) => s.remove);
  const clear = useMed((s) => s.clear);
  const patch = useMed((s) => s.patch);
  const swap = useMed((s) => s.swap);
  const add = useMed((s) => s.add);
  // leaving this screen (back button, finished or not) starts the next request from scratch
  // (except when we go to log in: the chosen medicines stay for after the login)
  const keep = useRef(false);
  useEffect(() => () => { if (!keep.current) useMed.getState().clear(); }, []);
  // guests are taken to log in, and come back here afterwards
  const needLogin = () => {
    if (token) return false;
    keep.current = true;
    router.replace({ pathname: '/login', params: { next: '/medicine/new' } });
    return true;
  };
  const [step, setStep] = useState(wanted.length ? 2 : 1);
  const [photos, setPhotos] = useState([]); // [{id,url}]
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(7);
  const [customDays, setCustomDays] = useState(false);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [scan, setScan] = useState(null); // null | 'busy' | 'done' | {error}
  const [edit, setEdit] = useState(null); // medicineId being edited
  const needsRx = wanted.some((w) => w.rx);
  const counted = (m) => /tab|cap/i.test(m.form || ''); // tablets and capsules are counted per day
  const dose = (p) => String(p || '').split('+').reduce((a, x) => a + (Number(x) || 0), 0);
  const daysOf = (w) => w.days || days;
  const qtyOf = (w) => (w.pattern && counted(w) && dose(w.pattern) > 0 ? Math.max(1, Math.min(999, Math.ceil(dose(w.pattern) * daysOf(w)))) : w.qty);
  const mealText = (x) => (x === 'before' ? t('Before meal') : x === 'after' ? t('After meal') : x === 'with' ? t('With food') : '');
  const lineText = (w) => [w.pattern, mealText(w.meal), w.pattern || w.days ? t('{n} days', { n: daysOf(w) }) : ''].filter(Boolean).join(' · ') || t('Tap the pencil to add dose and days');

  const addPhoto = async (camera) => {
    if (photos.length >= 5 || needLogin()) return;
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
      // The server reads the photo in the background; we ask for the answer every 2 seconds (up to 3 minutes).
      const start = await api.post('/rx/scan', { imageId, async: true });
      let d;
      if (!start.job) d = start; // an older server answers straight away
      else {
        const t0 = Date.now();
        for (;;) {
          await new Promise((r) => setTimeout(r, 2000));
          const p = await api.get(`/rx/scan/${start.job}`);
          if (p.status === 'done') { d = p; break; }
          if (p.status === 'error') throw new Error(p.message || 'Could not read the prescription right now');
          if (Date.now() - t0 > 180000) throw new Error('Reading is taking too long. Add the medicines yourself or send the photo, the pharmacist will read it.');
        }
      }
      if (d.days) { setDays(d.days); setCustomDays(![7, 15, 30].includes(d.days)); }
      for (const it of d.items.filter((i) => i.matches.length)) {
        add(it.matches[0], { pattern: it.pattern || '', meal: it.meal || '', days: it.days || 0, alts: it.matches.slice(1), readAs: it.read });
      }
      d.items.filter((i) => !i.matches.length && String(i.read || '').trim()).forEach((i, n) => {
        // not in our medicine list: keep it as a new medicine with the name as read, the customer can fix the spelling
        add({ id: `c${Date.now()}${n}`, brand: String(i.read).trim().slice(0, 60), generic: '', form: 'Tab', strength: '', company: '', rx: false }, { custom: true, pattern: i.pattern || '', meal: i.meal || '', days: i.days || 0, alts: [], readAs: i.read });
      });
      setScan('done');
    } catch (e) { setScan({ error: e.message }); }
  };

  const goNext = () => {
    if (!photos.length && !wanted.length) return Alert.alert(t('Add a prescription photo or choose medicines'));
    setStep(2);
  };

  const send = async () => {
    if (needLogin()) return;
    if (!loc) return Alert.alert(t('Choose your delivery address first'));
    if (!photos.length && !wanted.length) return Alert.alert(t('Add a prescription photo or choose medicines'));
    if (needsRx && !photos.length) return Alert.alert(t('A prescription photo is needed for: {names}', { names: wanted.filter((w) => w.rx).map((w) => w.name).slice(0, 4).join(', ') }), '', [{ text: t('Cancel'), style: 'cancel' }, { text: t('Add photo'), onPress: () => setStep(1) }]);
    if (scan === 'busy') return Alert.alert(t('Reading the prescription…'));
    setSending(true);
    try {
      const d = await api.post('/rx', {
        images: photos.map((p) => p.id), days: photos.length ? days : undefined,
        note: note.trim(),
        wanted: wanted.map((w) => ({ medicineId: w.custom ? undefined : w.medicineId, ...(w.custom ? { name: w.name, form: w.form, strength: w.strength } : {}), qty: qtyOf(w), instruction: [w.pattern, mealText(w.meal), w.pattern || w.days ? `${daysOf(w)} days` : ''].filter(Boolean).join(' · ') })),
        address: { line: loc.label, lat: loc.lat, lng: loc.lng, phone: user?.phone },
      });
      clear();
      router.replace(`/medicine/${d.request._id}`);
    } catch (e) { Alert.alert(t('Could not send'), e.message); } finally { setSending(false); }
  };

  const ed = wanted.find((w) => w.medicineId === edit);
  const PATTERNS = ['1+0+0', '0+0+1', '1+0+1', '1+1+1', '0+1+0'];
  const Chip = ({ on, label, onPress }) => (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, marginRight: 8, marginBottom: 8, backgroundColor: on ? M.accent : '#fff', borderWidth: 1, borderColor: on ? M.accent : '#E2E0F0' }}>
      <Text style={{ fontWeight: on ? '700' : '500', color: on ? '#fff' : colors.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
  const Round = ({ icon, onPress, solid }) => (
    <Pressable onPress={onPress} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: solid ? M.accent : M.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color={solid ? '#fff' : M.accent} /></Pressable>
  );
  const Header = ({ title, n, back }) => (
    <View style={{ paddingTop: 52, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#ECE9E3' }}>
      <Pressable onPress={back} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={colors.text} /></Pressable>
      <View style={{ marginLeft: 4 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{title}</Text>
        <Text style={{ fontSize: 12.5, color: colors.muted }}>{t('Step {n} of 4', { n })}</Text>
      </View>
    </View>
  );
  const Btn = ({ label, onPress, disabled, loading }) => (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', padding: 14, paddingBottom: 26, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Pressable disabled={disabled} onPress={onPress} style={{ height: 50, borderRadius: 16, backgroundColor: disabled ? '#A9A7D4' : M.accent, alignItems: 'center', justifyContent: 'center' }}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{label}</Text>}
      </Pressable>
    </View>
  );

  if (step === 1) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <Header title={t('Upload prescription')} n={1} back={() => router.back()} />
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {photos.map((p, i) => (
              <View key={p.id} style={{ marginRight: 10 }}>
                <Image source={authSource(p.url)} style={{ width: 150, height: 200, borderRadius: 18, backgroundColor: '#E6EEDA' }} />
                <Pressable onPress={() => setPhotos(photos.filter((_, j) => j !== i))} style={{ position: 'absolute', top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={15} color="#fff" /></Pressable>
              </View>
            ))}
            {photos.length < 5 && (
              <View style={{ width: photos.length ? 150 : 330, height: 200, borderRadius: 18, backgroundColor: '#E6EEDA', alignItems: 'center', justifyContent: 'center' }}>
                {busy ? <ActivityIndicator color={M.accent} /> : <><Ionicons name="document-text-outline" size={44} color="#7E946A" /><Text style={{ color: '#5E7350', marginTop: 8, fontWeight: '600', textAlign: 'center', paddingHorizontal: 12 }}>{t('Clear photo. The doctor’s name and date should be visible.')}</Text></>}
              </View>
            )}
          </ScrollView>
          <View style={{ flexDirection: 'row', marginBottom: 18 }}>
            {[[true, 'camera-outline', 'Camera'], [false, 'images-outline', 'Gallery']].map(([cam, ic, lb]) => (
              <Pressable key={lb} disabled={busy || photos.length >= 5} onPress={() => addPhoto(cam)} style={{ flex: 1, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: M.accent, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginRight: cam ? 10 : 0 }}>
                <Ionicons name={ic} size={20} color={M.accent} /><Text style={{ color: M.accent, fontWeight: '700', marginLeft: 8 }}>{t(lb)}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginBottom: 10 }}>{t('How many days of medicine?')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {[7, 15, 30].map((d) => <Chip key={d} on={!customDays && days === d} label={t('{n} days', { n: d })} onPress={() => { setCustomDays(false); setDays(d); }} />)}
            <Chip on={customDays} label={t('Other')} onPress={() => setCustomDays(true)} />
          </View>
          {customDays ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <Round icon="remove" onPress={() => setDays(Math.max(1, days - 1))} />
              <Text style={{ width: 90, textAlign: 'center', fontWeight: '800', fontSize: 16 }}>{t('{n} days', { n: days })}</Text>
              <Round icon="add" solid onPress={() => setDays(Math.min(90, days + 1))} />
            </View>
          ) : null}
          <TextInput value={note} onChangeText={setNote} placeholder={t('Tell the pharmacy anything (optional)')} placeholderTextColor={colors.muted} multiline style={{ backgroundColor: '#fff', borderRadius: 14, minHeight: 48, paddingHorizontal: 14, paddingVertical: 12, color: colors.text, marginTop: 6 }} />
          <Pressable onPress={() => router.push({ pathname: '/medicine/search', params: { from: 'new' } })} style={{ marginTop: 18 }}><Text style={{ color: M.accent, fontWeight: '700', textAlign: 'center' }}>{t('No prescription? Choose medicines from the list')}</Text></Pressable>
        </ScrollView>
        <Btn label={t('Next: read the photo')} onPress={goNext} disabled={busy} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Header title={t('What was read from the photo')} n={2} back={() => (photos.length || !wanted.length ? setStep(1) : router.back())} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: '#FFF3CD', borderRadius: 14, padding: 12, flexDirection: 'row', marginBottom: 12 }}>
          <Ionicons name="alert-circle-outline" size={20} color="#6B5200" />
          <Text style={{ flex: 1, marginLeft: 8, fontSize: 12.5, lineHeight: 18, color: '#6B5200' }}>{t('AI can misread. If something is wrong, tap the pencil to fix it. The pharmacy will also check.')}</Text>
        </View>
        {scan === 'busy' ? <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}><ActivityIndicator color={M.accent} /><Text style={{ marginLeft: 10, color: colors.muted }}>{t('Reading the prescription…')}</Text></View> : null}
        {scan && scan.error ? <Text style={{ color: colors.muted, padding: 8 }}>{scan.error}</Text> : null}
        {scan === 'done' && wanted.length === 0 ? <Text style={{ color: colors.muted, padding: 8 }}>{t('Could not read any medicine. The pharmacist will read the photo.')}</Text> : null}
        <Pressable onPress={() => setStep(1)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: photos.length ? '#E8F5EA' : needsRx ? '#FDECEC' : '#fff', borderRadius: 14, padding: 12, marginBottom: 10 }}>
          <Ionicons name={photos.length ? 'checkmark-circle' : 'camera-outline'} size={22} color={photos.length ? '#1E7A3C' : needsRx ? colors.danger : M.accent} />
          <Text style={{ flex: 1, marginLeft: 10, color: colors.text, fontWeight: '700' }}>{photos.length ? t('Prescription photo added') + ` (${photos.length})` : needsRx ? t('Prescription photo needed') : t('Add a prescription photo (optional)')}</Text>
          <Text style={{ color: M.accent, fontWeight: '800' }}>{photos.length ? t('Add more') : t('Add photo')}</Text>
        </Pressable>
        {wanted.map((w) => (
          <View key={w.medicineId} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', elevation: 1 }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#EDECF8', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="medical-outline" size={20} color={M.accent} /></View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>{w.name} <Text style={{ fontWeight: '400', color: colors.muted }}>{w.strength}</Text>{w.rx ? <Text style={{ color: colors.danger, fontSize: 12 }}>  Rx</Text> : null}{w.custom ? <Text style={{ color: '#8A6D00', fontSize: 12 }}>  {t('New medicine')}</Text> : null}</Text>
              <Text style={{ fontSize: 12.5, color: colors.muted, marginTop: 1 }}>{lineText(w)}</Text>
              <Text style={{ fontSize: 12, color: M.accent, marginTop: 1 }}>{t('Quantity: {n}', { n: qtyOf(w) })}</Text>
            </View>
            <Pressable onPress={() => setEdit(w.medicineId)} style={{ padding: 8 }}><Ionicons name="create-outline" size={22} color={colors.muted} /></Pressable>
          </View>
        ))}
        <Pressable onPress={() => router.push({ pathname: '/medicine/search', params: { from: 'new' } })} style={{ padding: 8 }}><Text style={{ color: M.accent, fontWeight: '700', textAlign: 'center', fontSize: 13 }}>+ {t('Add a medicine yourself')}</Text></Pressable>
        <View style={{ marginTop: 14 }}>
          <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginBottom: 8 }}>{t('Deliver to')}</Text>
          <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="location" size={22} color={M.accent} />
            <Text style={{ marginLeft: 10, flex: 1, color: colors.text }} numberOfLines={2}>{loc?.label || t('Finding you…')}</Text>
          </View>
          <Text style={{ fontSize: 12, color: colors.muted, marginTop: 6 }}>{t('Change the address from the Home screen.')}</Text>
        </View>
      </ScrollView>
      <Btn label={t('Send to nearby pharmacies')} onPress={send} disabled={sending || busy} loading={sending} />
      <Modal visible={!!ed} transparent animationType="slide" onRequestClose={() => setEdit(null)}>
        <Pressable onPress={() => setEdit(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.4)' }} />
        {ed ? (
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30, maxHeight: '80%' }}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{ed.name} <Text style={{ fontWeight: '400', color: colors.muted }}>{ed.strength}</Text></Text>
              <Text style={{ fontSize: 12.5, color: colors.muted, marginBottom: 12 }}>{ed.generic} · {ed.form}{ed.readAs ? `  ·  ${t('Read')}: ${ed.readAs}` : ''}</Text>
              {ed.custom ? (
                <>
                  <Text style={{ fontWeight: '700', marginBottom: 6 }}>{t('Medicine name')}</Text>
                  <TextInput value={ed.name} onChangeText={(v) => patch(ed.medicineId, { name: v.slice(0, 60) })} style={{ borderWidth: 1, borderColor: '#E2E0F0', borderRadius: 12, paddingHorizontal: 12, height: 44, marginBottom: 14, fontSize: 15 }} />
                </>
              ) : null}
              {counted(ed) ? (
                <>
                  <Text style={{ fontWeight: '700', marginBottom: 8 }}>{t('How to take (morning + noon + night)')}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {PATTERNS.map((p) => <Chip key={p} on={ed.pattern === p} label={p} onPress={() => patch(ed.medicineId, { pattern: ed.pattern === p ? '' : p })} />)}
                  </View>
                  <Text style={{ fontWeight: '700', marginBottom: 8 }}>{t('With food')}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {[['before', 'Before meal'], ['after', 'After meal'], ['with', 'With food']].map(([k, lb]) => <Chip key={k} on={ed.meal === k} label={t(lb)} onPress={() => patch(ed.medicineId, { meal: ed.meal === k ? '' : k })} />)}
                  </View>
                  <Text style={{ fontWeight: '700', marginBottom: 8 }}>{t('Days')}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                    <Round icon="remove" onPress={() => patch(ed.medicineId, { days: Math.max(1, daysOf(ed) - 1) })} />
                    <Text style={{ width: 90, textAlign: 'center', fontWeight: '800', fontSize: 16 }}>{t('{n} days', { n: daysOf(ed) })}</Text>
                    <Round icon="add" solid onPress={() => patch(ed.medicineId, { days: Math.min(90, daysOf(ed) + 1) })} />
                  </View>
                </>
              ) : null}
              {!(ed.pattern && counted(ed)) ? (
                <>
                  <Text style={{ fontWeight: '700', marginBottom: 8 }}>{t('Quantity')}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                    <Round icon="remove" onPress={() => setQty(ed.medicineId, ed.qty - 1)} />
                    <Text style={{ width: 60, textAlign: 'center', fontWeight: '800', fontSize: 16 }}>{ed.qty}</Text>
                    <Round icon="add" solid onPress={() => setQty(ed.medicineId, ed.qty + 1)} />
                  </View>
                </>
              ) : <Text style={{ color: M.accent, fontWeight: '700', marginBottom: 14 }}>{t('Quantity: {n}', { n: qtyOf(ed) })}</Text>}
              {(ed.alts || []).length ? (
                <>
                  <Text style={{ fontWeight: '700', marginBottom: 6 }}>{t('Not this one? Choose another match')}</Text>
                  {ed.alts.map((m) => (
                    <Pressable key={m.id} onPress={() => { swap(ed.medicineId, m); patch(m.id, { alts: [] }); setEdit(m.id); }} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#EFEAF6' }}>
                      <Text style={{ fontWeight: '700', color: colors.text }}>{m.brand} <Text style={{ fontWeight: '400', color: colors.muted }}>{m.strength}</Text></Text>
                      <Text style={{ fontSize: 12, color: colors.muted }}>{m.generic} · {m.form}</Text>
                    </Pressable>
                  ))}
                </>
              ) : null}
              <View style={{ flexDirection: 'row', marginTop: 16 }}>
                <Pressable onPress={() => { remove(ed.medicineId); setEdit(null); }} style={{ flex: 1, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: colors.danger, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}><Text style={{ color: colors.danger, fontWeight: '700' }}>{t('Remove')}</Text></Pressable>
                <Pressable onPress={() => setEdit(null)} style={{ flex: 1, height: 46, borderRadius: 14, backgroundColor: M.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{t('Done')}</Text></Pressable>
              </View>
            </ScrollView>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}
