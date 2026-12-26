import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useMed } from '../../src/med';
import { colors, modes } from '../../src/theme';
import { useT } from '../../src/i18n';
import { useKind } from '../../src/kind';

const M = modes.medicine;

export default function MedicineSearch() {
  useKind('medicine');
  const t = useT();
  const router = useRouter();
  const { from } = useLocalSearchParams();
  const going = useRef(false);
  // backing out without continuing must not leave these medicines for the next request
  useEffect(() => () => { if (from !== 'new' && !going.current) useMed.getState().clear(); }, []);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const timer = useRef();
  const wanted = useMed((s) => s.wanted);
  const add = useMed((s) => s.add);
  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setRows(null); setErr(''); return; }
    timer.current = setTimeout(async () => {
      try { setErr(''); setRows((await api.get('/medicines/search?q=' + encodeURIComponent(q.trim()))).medicines); }
      catch (e) { setErr(e.message); setRows([]); }
    }, 300);
    return () => clearTimeout(timer.current);
  }, [q]);
  const qty = (id) => wanted.find((w) => w.medicineId === id)?.qty || 0;
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={colors.text} /></Pressable>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderColor: M.accent, borderRadius: 14, paddingHorizontal: 12, height: 46 }}>
          <Ionicons name="search" size={18} color={M.accent} />
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder={t('Brand or generic name, e.g. Napa')} placeholderTextColor={colors.muted} style={{ flex: 1, marginLeft: 8, fontSize: 15, color: colors.text }} />
        </View>
      </View>
      {rows === null ? <Text style={{ padding: 20, color: colors.muted }}>{err || t('Type at least 2 letters. Over 17,000 medicines sold in Bangladesh.')}</Text> : (
        <FlatList
          data={rows}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={{ textAlign: 'center', color: err ? colors.danger : colors.muted, marginTop: 30 }}>{err || t('Nothing found. Send a prescription photo and the pharmacist will find it.')}</Text>}
          renderItem={({ item: m }) => (
            <View style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E3EE', padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="medkit" size={22} color={M.accent} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                  <Text style={{ fontWeight: '700', fontSize: 15, color: colors.text }}>{m.brand}</Text>
                  <Text style={{ marginLeft: 6, fontSize: 11, fontWeight: '700', color: m.rx ? '#9E1B32' : '#14633A', backgroundColor: m.rx ? '#FBEAEC' : '#E6F3EC', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, overflow: 'hidden' }}>{m.rx ? 'Rx' : 'OTC'}</Text>
                </View>
                <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2 }} numberOfLines={2}>{m.generic} · {m.strength} · {m.form}</Text>
                <Text style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>{m.company}</Text>
                {m.price ? <Text style={{ fontSize: 12, color: M.accent, marginTop: 2 }}>{t('Listed price')}: ৳{m.price}{m.pack ? ` (${m.pack})` : ''}</Text> : null}
              </View>
              <Pressable onPress={() => add(m)} style={{ minWidth: 44, height: 44, borderRadius: 22, backgroundColor: M.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: qty(m.id) ? 12 : 0 }}>
                {qty(m.id) ? <Text style={{ color: '#fff', fontWeight: '800' }}>{qty(m.id)} +</Text> : <Ionicons name="add" size={24} color="#fff" />}
              </Pressable>
            </View>
          )}
        />
      )}
      {wanted.length > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', padding: 14, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>{t('{n} medicines selected', { n: wanted.length })}</Text>
          <Pressable onPress={() => { if (from === 'new') router.back(); else { going.current = true; router.push('/medicine/new'); } }} style={{ backgroundColor: M.accent, borderRadius: 12, paddingHorizontal: 22, height: 46, justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{t('Continue')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
