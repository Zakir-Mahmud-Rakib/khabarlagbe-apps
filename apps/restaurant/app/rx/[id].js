import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { authSource } from '../../src/upload';
import { colors, taka } from '../../src/theme';
import { Button, Card, ErrorText, Pill } from '../../src/ui';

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
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(null);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const timer = useRef();

  useEffect(() => {
    api.get('/pharmacy/requests/' + id).then(({ request }) => {
      setR(request);
      if (request.mine) {
        setLines(request.mine.items.map((i, k) => ({ key: 'm' + k, medicineId: i.medicineId, name: i.name, strength: i.strength, form: i.form, qty: i.qty, price: String(i.unitPrice), instruction: i.instruction || '', substitute: !!i.substitute })));
        setFee(String(request.mine.deliveryFee)); setEta(String(request.mine.etaMinutes)); setNote(request.mine.note || '');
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

  if (!r) return <View style={{ flex: 1, backgroundColor: colors.page, padding: 24, paddingTop: 80 }}>{err ? <ErrorText>{err}</ErrorText> : <Text style={{ color: colors.muted }}>Loading…</Text>}</View>;

  const open = r.status === 'open' && Date.now() < new Date(r.biddingEndsAt).getTime();
  const upd = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const addMed = (m, substitute) => { setLines((ls) => [...ls, { key: 'a' + Date.now() + m.id, medicineId: m.id, name: m.brand, strength: m.strength, form: m.form, qty: 1, price: '', instruction: '', substitute }]); setQ(''); setHits([]); };
  const medTotal = lines.reduce((s, l) => s + num(l.price) * l.qty, 0);
  const total = medTotal + num(fee);

  const submit = async () => {
    if (!lines.length) return setErr('Add at least one medicine');
    if (lines.some((l) => !num(l.price))) return setErr('Enter a price for every medicine');
    setBusy(true); setErr('');
    try {
      await api.post(`/pharmacy/requests/${r._id}/bid`, { deliveryFee: num(fee), etaMinutes: parseInt(eta, 10) || 45, note, items: lines.map((l) => ({ medicineId: l.medicineId, name: l.name, strength: l.strength, form: l.form, qty: l.qty, unitPrice: num(l.price), instruction: l.instruction, substitute: l.substitute })) });
      Alert.alert('Offer sent', `Total ${taka(total)}. The customer will pick the best offer.`, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const withdraw = () => Alert.alert('Withdraw your offer?', '', [{ text: 'No', style: 'cancel' }, { text: 'Withdraw', style: 'destructive', onPress: async () => { try { await api.post(`/pharmacy/requests/${r._id}/withdraw`); router.back(); } catch (e) { setErr(e.message); } } }]);

  const field = { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44, color: colors.text };
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={colors.text} /></Pressable>
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{r.reqNo}</Text>
        <View style={{ marginLeft: 10 }}>{open ? <Pill text="Open" color="#2F7D16" bg="#F1F9EC" /> : <Pill text={r.status === 'accepted' ? 'Ordered' : 'Closed'} color={colors.muted} bg={colors.field} />}</View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        {r.imageUrls?.length ? (
          <Card>
            <Text style={{ fontWeight: '800', marginBottom: 8 }}>Prescription · {r.days} days</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {r.imageUrls.map((u) => <Pressable key={u} onPress={() => setZoom(u)}><Image source={authSource(u)} style={{ width: 110, height: 140, borderRadius: 10, marginRight: 8, backgroundColor: '#eee' }} /></Pressable>)}
            </ScrollView>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Tap a photo to enlarge. Add every medicine with its price below.</Text>
          </Card>
        ) : null}
        {r.note ? <Card><Text style={{ fontWeight: '700' }}>Customer note</Text><Text style={{ color: colors.muted, marginTop: 2 }}>{r.note}</Text></Card> : null}
        <Text style={{ color: colors.muted, marginBottom: 8 }}>{r.distanceKm} km away · {r.bidCount} offer{r.bidCount === 1 ? '' : 's'} so far</Text>

        {open || r.mine ? (
          <>
            <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 8 }}>Your quotation</Text>
            {lines.map((l) => (
              <Card key={l.key} style={{ padding: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }}>{l.name} {l.strength}</Text>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{l.form}{l.substitute ? ' · substitute' : ''}</Text>
                  </View>
                  {open ? <Pressable onPress={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}><Ionicons name="trash-outline" size={20} color={colors.danger} /></Pressable> : null}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                  <Text style={{ color: colors.muted, marginRight: 6 }}>Qty</Text>
                  <TextInput editable={open} value={String(l.qty)} onChangeText={(v) => upd(l.key, { qty: Math.max(1, Math.min(999, parseInt(v, 10) || 1)) })} keyboardType="number-pad" style={[field, { width: 64, textAlign: 'center' }]} />
                  <Text style={{ color: colors.muted, marginHorizontal: 8 }}>৳ each</Text>
                  <TextInput editable={open} value={l.price} onChangeText={(v) => upd(l.key, { price: v })} keyboardType="decimal-pad" placeholder="0" style={[field, { flex: 1 }]} />
                </View>
                <TextInput editable={open} value={l.instruction} onChangeText={(v) => upd(l.key, { instruction: v })} placeholder="How to take (optional), e.g. 1+0+1 after meal" placeholderTextColor={colors.muted} style={[field, { marginTop: 8 }]} />
              </Card>
            ))}
            {open ? (
              <>
                <TextInput value={q} onChangeText={setQ} placeholder="Search medicine to add or substitute…" placeholderTextColor={colors.muted} style={[field, { height: 48 }]} />
                {hits.map((m) => (
                  <View key={m.id} style={{ backgroundColor: '#fff', borderRadius: 10, padding: 10, marginTop: 6, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border }}>
                    <View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{m.brand} {m.strength}</Text><Text style={{ fontSize: 12, color: colors.muted }}>{m.generic} · {m.form}{m.price ? ` · listed ৳${m.price}` : ''}</Text></View>
                    <Pressable onPress={() => addMed(m, false)} style={{ paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Add</Text></Pressable>
                    <Pressable onPress={() => addMed(m, true)} style={{ paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Substitute</Text></Pressable>
                  </View>
                ))}
                <View style={{ flexDirection: 'row', marginTop: 16 }}>
                  <View style={{ flex: 1, marginRight: 8 }}><Text style={{ color: colors.muted, marginBottom: 4 }}>Delivery fee ৳</Text><TextInput value={fee} onChangeText={setFee} keyboardType="number-pad" style={field} /></View>
                  <View style={{ flex: 1 }}><Text style={{ color: colors.muted, marginBottom: 4 }}>Delivery time (min)</Text><TextInput value={eta} onChangeText={setEta} keyboardType="number-pad" style={field} /></View>
                </View>
                <TextInput value={note} onChangeText={setNote} placeholder="Note for the customer (optional)" placeholderTextColor={colors.muted} style={[field, { marginTop: 10 }]} />
              </>
            ) : null}
          </>
        ) : null}
        {err ? <View style={{ marginTop: 10 }}><ErrorText>{err}</ErrorText></View> : null}
        {open && r.mine ? <Pressable onPress={withdraw} style={{ alignItems: 'center', padding: 16 }}><Text style={{ color: colors.danger, fontWeight: '700' }}>Withdraw my offer</Text></Pressable> : null}
      </ScrollView>
      {open ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', padding: 14, paddingBottom: 26, borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: colors.muted }}>Medicines {taka(medTotal)} + delivery {taka(num(fee))}</Text><Text style={{ fontWeight: '800', color: colors.text }}>{taka(total)}</Text></View>
          <Button title={r.mine ? 'Update offer' : 'Send offer'} onPress={submit} loading={busy} />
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
