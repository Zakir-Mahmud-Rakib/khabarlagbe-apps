import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { authSource } from '../../src/upload';
import { P, pcolors as colors, bn, tk as taka, PBtn, PCard, PPill, PHeader } from '../../src/pharma';
const Card = PCard;
const ErrorText = ({ children }) => <Text style={{ color: P.red }}>{children}</Text>;
const Pill = ({ text, color, bg }) => <PPill text={text} color={color} bg={bg} />;
const Button = ({ title, onPress, loading }) => <PBtn title={title} onPress={onPress} loading={loading} />;

const num = (v) => Math.max(0, Number(String(v).replace(/[^0-9.]/g, '')) || 0);

export default function RxDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const [lines, setLines] = useState([]); // {key, medicineId, name, strength, form, qty, price, instruction, substitute}
  const [fee, setFee] = useState('40');
  const [eta, setEta] = useState('45');
  const [note, setNote] = useState('');
  const [gone, setGone] = useState({}); // medicines this shop does not have
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(null);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const timer = useRef();

  useEffect(() => {
    api.get('/pharmacy/requests/' + id).then(({ request }) => {
      setR(request);
      if (request.mine) {
        setLines([...request.mine.items.map((i, k) => ({ key: 'm' + k, medicineId: i.medicineId, name: i.name, strength: i.strength, form: i.form, qty: i.qty, price: String(i.unitPrice), instruction: i.instruction || '', substitute: !!i.substitute, extra: !!i.extra, extraReason: i.extraReason || '' })), ...(request.mine.unavailable || []).map((n, k) => ({ key: 'u' + k, name: n, strength: '', form: '', qty: 1, price: '', instruction: '', substitute: false, gone: true }))]);
        setFee(String(request.mine.deliveryFee)); setEta(String(request.mine.etaMinutes)); setNote(request.mine.note || ''); setGone(Object.fromEntries((request.mine.unavailable || []).map((n) => [n, true])));
      } else {
        setLines(request.wanted.map((w, k) => ({ key: 'w' + k, medicineId: w.medicineId, name: w.name, strength: w.strength, form: w.form, qty: w.qty || 1, price: w.unitPrice ? String(w.unitPrice) : '', instruction: w.instruction || '', substitute: false })));
      }
    }).catch((e) => setErr(e.message));
  }, [id]);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setHits([]); return; }
    timer.current = setTimeout(() => api.get('/medicines/search?q=' + encodeURIComponent(q.trim()) + '&limit=15').then((d) => setHits(d.medicines)).catch(() => {}), 300);
    return () => clearTimeout(timer.current);
  }, [q]);

  if (!r) return <View style={{ flex: 1, backgroundColor: P.page, padding: 24, paddingTop: 80 }}>{err ? <ErrorText>{err}</ErrorText> : <Text style={{ color: colors.muted }}>লোড হচ্ছে…</Text>}</View>;

  const open = r.status === 'open' && Date.now() < new Date(r.biddingEndsAt).getTime();
  const upd = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const addMed = (m, substitute) => { setLines((ls) => [...ls, { key: 'a' + Date.now() + m.id, medicineId: m.id, name: m.brand, strength: m.strength, form: m.form, qty: 1, price: '', instruction: '', substitute, extra: !substitute && r.wanted.length > 0, extraReason: '' }]); setQ(''); setHits([]); };
  const have = lines.filter((l) => !l.gone);
  const medTotal = have.reduce((s, l) => s + num(l.price) * l.qty, 0);
  const total = medTotal + num(fee);

  const submit = async () => {
    if (!have.length) return setErr('অন্তত একটি ওষুধ থাকতে হবে');
    if (have.some((l) => !num(l.price))) return setErr('প্রতিটি ওষুধের দাম দিন');
    const noWhy = have.find((l) => l.extra && l.extraReason.trim().length < 3);
    if (noWhy) return setErr(`“${noWhy.name}” কাস্টমার চায়নি। কেন যোগ করেছেন লিখুন, অথবা “বাদ দিন” চাপুন`);
    setBusy(true); setErr('');
    try {
      await api.post(`/pharmacy/requests/${r._id}/bid`, { deliveryFee: num(fee), etaMinutes: parseInt(eta, 10) || 45, note, unavailable: lines.filter((l) => l.gone).map((l) => l.name), items: have.map((l) => ({ medicineId: l.medicineId, name: l.name, strength: l.strength, form: l.form, qty: l.qty, unitPrice: num(l.price), instruction: l.instruction, substitute: l.substitute, extraReason: l.extra ? l.extraReason.trim() : '' })) });
      Alert.alert('বিড পাঠানো হয়েছে', `মোট ${taka(total)}। কাস্টমার সেরা অফারটি বেছে নেবেন।`, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const withdraw = () => Alert.alert('বিড তুলে নেবেন?', '', [{ text: 'না', style: 'cancel' }, { text: 'তুলে নিন', style: 'destructive', onPress: async () => { try { await api.post(`/pharmacy/requests/${r._id}/withdraw`); router.back(); } catch (e) { setErr(e.message); } } }]);

  const field = { backgroundColor: '#fff', borderWidth: 1, borderColor: P.line, borderRadius: 12, paddingHorizontal: 12, height: 44, color: colors.text };
  return (
    <View style={{ flex: 1, backgroundColor: P.page }}>
      <PHeader title={`অনুরোধ #${bn(r.reqNo)}`} sub={`${bn(r.distanceKm)} কিমি দূরে · ${bn(r.bidCount)}টি বিড`} back={() => router.back()} right={open ? <Pill text="খোলা" color={P.green} bg={P.greenBg} /> : <Pill text={r.status === 'accepted' ? 'অর্ডার হয়েছে' : 'বন্ধ'} color={P.muted} bg={P.soft} />} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        {r.imageUrls?.length ? (
          <Card>
            <Text style={{ fontWeight: '800', marginBottom: 8 }}>প্রেসক্রিপশন{r.days ? ` · ${bn(r.days)} দিন` : ''}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {r.imageUrls.map((u) => <Pressable key={u} onPress={() => setZoom(u)}><Image source={authSource(u)} style={{ width: 110, height: 140, borderRadius: 10, marginRight: 8, backgroundColor: '#eee' }} /></Pressable>)}
            </ScrollView>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>ছবিতে চাপ দিলে বড় হবে। নিচে প্রতিটি ওষুধের দাম দিন।</Text>
          </Card>
        ) : null}
        {r.note ? <Card><Text style={{ fontWeight: '700' }}>কাস্টমারের নোট</Text><Text style={{ color: colors.muted, marginTop: 2 }}>{r.note}</Text></Card> : null}
        

        {open || r.mine ? (
          <>
            <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 8 }}>আপনার দাম</Text>
            {lines.map((l) => (
              <Card key={l.key} style={{ padding: 12, opacity: l.gone ? 0.5 : 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }}>{l.name} {l.strength}</Text>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{l.form}{l.substitute ? ' · বিকল্প' : ''}</Text>
                  </View>
                  {open ? <Pressable onPress={() => upd(l.key, { gone: !l.gone })} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: l.gone ? P.redBg : P.greenBg }}><Text style={{ fontWeight: '800', fontSize: 12, color: l.gone ? P.red : P.green }}>{l.gone ? 'নেই' : 'আছে'}</Text></Pressable> : null}
                  {open && l.extra ? <Pressable onPress={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: P.redBg, marginLeft: 6 }}><Text style={{ fontWeight: '800', fontSize: 12, color: P.red }}>বাদ দিন</Text></Pressable> : null}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                  <Text style={{ color: colors.muted, marginRight: 6 }}>পরিমাণ</Text>
                  <TextInput editable={open} value={String(l.qty)} onChangeText={(v) => upd(l.key, { qty: Math.max(1, Math.min(999, parseInt(v, 10) || 1)) })} keyboardType="number-pad" style={[field, { width: 64, textAlign: 'center' }]} />
                  <Text style={{ color: colors.muted, marginHorizontal: 8 }}>৳ প্রতিটি</Text>
                  <TextInput editable={open} value={l.price} onChangeText={(v) => upd(l.key, { price: v })} keyboardType="decimal-pad" placeholder="0" style={[field, { flex: 1 }]} />
                </View>
                <TextInput editable={open} value={l.instruction} onChangeText={(v) => upd(l.key, { instruction: v })} placeholder="খাওয়ার নিয়ম, যেমন ১+০+১ খাবারের পরে" placeholderTextColor={colors.muted} style={[field, { marginTop: 8 }]} />
                {l.extra ? (
                  <View style={{ marginTop: 8 }}>
                    <Text style={{ color: '#7A5200', fontSize: 12, marginBottom: 4 }}>কাস্টমার এটা চায়নি। কেন যোগ করেছেন লিখুন। কাস্টমার চাইলে এটা বাদ দিতে পারবেন।</Text>
                    <TextInput editable={open} value={l.extraReason} onChangeText={(v) => upd(l.key, { extraReason: v })} placeholder="কেন যোগ করেছেন (বাধ্যতামূলক)" placeholderTextColor={colors.muted} style={[field, { borderColor: '#E8B85B', backgroundColor: '#FFF8E8' }]} />
                  </View>
                ) : null}
              </Card>
            ))}
            {open ? (
              <>
                <TextInput value={q} onChangeText={setQ} placeholder="ওষুধ খুঁজে যোগ করুন বা বিকল্প দিন…" placeholderTextColor={colors.muted} style={[field, { height: 48 }]} />
                {hits.map((m) => (
                  <View key={m.id} style={{ backgroundColor: '#fff', borderRadius: 10, padding: 10, marginTop: 6, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border }}>
                    <View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{m.brand} {m.strength}</Text><Text style={{ fontSize: 12, color: colors.muted }}>{m.generic} · {m.form}{m.price ? ` · listed ৳${m.price}` : ''}</Text></View>
                    <Pressable onPress={() => addMed(m, false)} style={{ paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>যোগ</Text></Pressable>
                    <Pressable onPress={() => addMed(m, true)} style={{ paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>বিকল্প</Text></Pressable>
                  </View>
                ))}
                <View style={{ flexDirection: 'row', marginTop: 16 }}>
                  <View style={{ flex: 1, marginRight: 8 }}><Text style={{ color: colors.muted, marginBottom: 4 }}>ডেলিভারি চার্জ ৳</Text><TextInput value={fee} onChangeText={setFee} keyboardType="number-pad" style={field} /></View>
                  <View style={{ flex: 1 }}><Text style={{ color: colors.muted, marginBottom: 4 }}>পৌঁছানোর সময়</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{[[30, '৩০ মি.'], [45, '৪৫ মি.'], [60, '১ ঘণ্টা'], [120, '২ ঘণ্টা']].map(([m, t]) => <Pressable key={m} onPress={() => setEta(String(m))} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: String(eta) === String(m) ? P.primary : P.soft }}><Text style={{ fontWeight: '800', fontSize: 12, color: String(eta) === String(m) ? '#fff' : P.primary }}>{t}</Text></Pressable>)}</View></View>
                </View>
                <TextInput value={note} onChangeText={setNote} placeholder="কাস্টমারের জন্য বার্তা (ঐচ্ছিক)" placeholderTextColor={colors.muted} style={[field, { marginTop: 10 }]} />
              </>
            ) : null}
          </>
        ) : null}
        {err ? <View style={{ marginTop: 10 }}><ErrorText>{err}</ErrorText></View> : null}
        {open && r.mine ? <Pressable onPress={withdraw} style={{ alignItems: 'center', padding: 16 }}><Text style={{ color: colors.danger, fontWeight: '700' }}>আমার বিড তুলে নিন</Text></Pressable> : null}
      </ScrollView>
      {open ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', padding: 14, paddingBottom: 26, borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: colors.muted }}>ওষুধ {taka(medTotal)} + ডেলিভারি {taka(num(fee))}</Text><Text style={{ fontWeight: '800', color: colors.text }}>{taka(total)}</Text></View>
          <Text style={{ color: P.muted, fontSize: 11, marginBottom: 8 }}>প্ল্যাটফর্ম কমিশন মাস শেষে হিসাবে কাটা হবে। কাস্টমার দেখবেন: ওষুধ + ডেলিভারি।</Text>
          <Button title={r.mine ? 'বিড আপডেট করুন' : 'বিড পাঠান'} onPress={submit} loading={busy} />
        </View>
      ) : null}
      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable onPress={() => setZoom(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' }}>
          {zoom ? <Image source={authSource(zoom)} resizeMode="contain" style={{ width: '100%', height: '90%' }} /> : null}
        </Pressable>
      </Modal>
    </View>
  );
}
