import { useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { choosePhoto, uploadPhoto } from '../src/upload';
import { Button, Card, Chips, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

const TEMPLATES = [['image', 'My picture'], ['plate', 'Plate'], ['flash', 'Flash sale'], ['coupon', 'Coupon'], ['freedelivery', 'Free delivery'], ['festival', 'Festival'], ['happyhour', 'Happy hour'], ['opening', 'New shop'], ['cashback', 'Cashback']];
const HINT = { image: 'Upload your own picture.', plate: 'Animated plate with the offer.', flash: 'Flash sale with price.', coupon: 'Coupon with a code.', freedelivery: 'Free delivery offer.', festival: 'Festival greeting.', happyhour: 'Happy hour with time.', opening: 'Grand opening.', cashback: 'Cashback offer.' };

// Create a home banner, popup ad, or the small strip under the order map. The restaurant is optional: leave it empty and
// type a company name for an ad that belongs to nobody on the platform (for example Grameenphone).
export default function AdNew() {
  const { placement = 'home' } = useLocalSearchParams();
  const router = useRouter();
  const { data } = useLoad('/admin/restaurants');
  const [f, setF] = useState({ title: '', image: '', restaurant: '', advertiser: '', link: '', days: '7', amountPaid: '0', note: '', template: 'image', modes: [], discountPct: '', tagline: '', headline: '', price: '', code: '', timeText: '' });
  const [pick, setPick] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const popup = placement === 'popup';
  const tpl = popup ? f.template : 'image';
  const rest = (data?.restaurants || []).find((r) => r._id === f.restaurant);
  const list = (data?.restaurants || []).filter((r) => r.name.toLowerCase().includes(q.toLowerCase())).slice(0, 30);

  const addPhoto = async () => {
    try {
      const uri = await choosePhoto({});
      if (!uri) return;
      setPhotoBusy(true);
      const url = await uploadPhoto(uri, { width: placement === 'popup' ? 1080 : 1600 });
      set('image')(url);
    } catch (e) { Alert.alert('Could not upload', e.message); } finally { setPhotoBusy(false); }
  };

  const save = async () => {
    setErr('');
    if (tpl === 'image' && !f.image) return setErr('Add a picture');
    if (!f.restaurant && !f.advertiser.trim()) return setErr('Choose a restaurant, or type the company name');
    if (f.link.trim() && !/^https?:\/\//i.test(f.link.trim())) return setErr('The link must start with http:// or https://');
    const days = Math.max(1, Number(f.days) || 1);
    const body = {
      title: f.title.trim() || rest?.name || f.advertiser.trim() || 'Ad', placement,
      startAt: new Date().toISOString(), endAt: new Date(Date.now() + days * 864e5).toISOString(),
      amountPaid: Number(f.amountPaid) || 0, note: f.note, isActive: true,
      advertiser: f.advertiser.trim(), link: f.link.trim(), restaurant: f.restaurant || undefined,
    };
    if (tpl === 'image') body.image = f.image;
    if (popup) {
      Object.assign(body, { template: tpl, modes: f.modes, discountPct: Number(f.discountPct) || 0, tagline: f.tagline.trim(), headline: f.headline.trim(), price: Number(f.price) || 0, code: f.code.trim().toUpperCase(), timeText: f.timeText.trim() });
    }
    setBusy(true);
    try { await api.post('/admin/promos/banners', body); router.back(); } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <SubScreen title={popup ? 'New popup ad' : placement === 'tracking' ? 'New order-map ad' : 'New home banner'}>
      {popup ? (
        <>
          <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 4 }}>Show in</Text>
          <Text style={{ color: colors.muted, marginBottom: 8, fontSize: 12 }}>Each section shows its own popups the first time a customer opens it. Pick none and it shows in Food only.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {[['food', 'Food'], ['grocery', 'Grocery'], ['medicine', 'Medicine'], ['ride', 'Ride']].map(([id, label]) => {
              const on = f.modes.includes(id);
              return (
                <Pressable key={id} onPress={() => setF((p) => ({ ...p, modes: on ? p.modes.filter((m) => m !== id) : [...p.modes, id] }))} style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? colors.primary : '#fff', borderWidth: 1, borderColor: on ? colors.primary : colors.border }}>
                  <Text style={{ fontWeight: '800', color: on ? '#fff' : colors.text }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Chips items={TEMPLATES} value={f.template} onChange={set('template')} />
          <Text style={{ color: colors.muted, marginBottom: 12 }}>{HINT[f.template]}</Text>
        </>
      ) : null}
      {tpl === 'image' ? (
        <Pressable onPress={addPhoto} style={{ height: placement === 'popup' ? 220 : placement === 'tracking' ? 70 : 120, borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFF9F2', borderWidth: f.image ? 0 : 2, borderStyle: 'dashed', borderColor: '#E0CDB8', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          {f.image ? <Image source={{ uri: f.image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ color: colors.muted, fontWeight: '700' }}>{photoBusy ? 'Uploading…' : placement === 'tracking' ? 'Tap to add a wide strip picture' : 'Tap to add a picture'}</Text>}
        </Pressable>
      ) : (
        <>
          <Input label="Big offer number (%)" value={f.discountPct} onChangeText={set('discountPct')} keyboardType="numeric" />
          <Input label="Headline" value={f.headline} onChangeText={set('headline')} />
          <Input label="Tagline" value={f.tagline} onChangeText={set('tagline')} />
          <Input label="Price / amount (৳)" value={f.price} onChangeText={set('price')} keyboardType="numeric" />
          <Input label="Coupon code" value={f.code} onChangeText={set('code')} autoCapitalize="characters" />
          <Input label="Time (for example 3 PM to 6 PM)" value={f.timeText} onChangeText={set('timeText')} />
        </>
      )}
      <Input label="Title (only you see it)" value={f.title} onChangeText={set('title')} />

      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 6 }}>Who is this ad for?</Text>
      <Card>
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>Restaurant or shop (optional)</Text>
        <Pressable onPress={() => setPick((v) => !v)} style={{ height: 48, borderRadius: 14, backgroundColor: colors.field, justifyContent: 'center', paddingHorizontal: 14 }}>
          <Text style={{ color: rest ? colors.text : colors.muted, fontWeight: '700' }}>{rest ? rest.name : 'None (company ad)'}</Text>
        </Pressable>
        {pick ? (
          <View style={{ marginTop: 8 }}>
            <Input value={q} onChangeText={setQ} placeholder="Search" />
            <Pressable onPress={() => { set('restaurant')(''); setPick(false); }} style={{ paddingVertical: 10 }}><Text style={{ color: colors.primary, fontWeight: '700' }}>None (company ad)</Text></Pressable>
            {list.map((r) => <Pressable key={r._id} onPress={() => { set('restaurant')(r._id); setPick(false); }} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }}><Text style={{ color: colors.text }}>{r.name}</Text></Pressable>)}
          </View>
        ) : null}
        <View style={{ height: 12 }} />
        <Input label="Company name (for ads without a restaurant)" value={f.advertiser} onChangeText={set('advertiser')} placeholder="Grameenphone" />
        <Input label="Link when tapped (optional)" value={f.link} onChangeText={set('link')} autoCapitalize="none" placeholder="https://" />
      </Card>

      <Input label="Runs for (days)" value={f.days} onChangeText={set('days')} keyboardType="numeric" />
      <Input label="Amount paid (৳)" value={f.amountPaid} onChangeText={set('amountPaid')} keyboardType="numeric" />
      <Input label="Note (only you see this)" value={f.note} onChangeText={set('note')} placeholder="Who paid and how" />
      <ErrorText>{err}</ErrorText>
      <Button title="Start ad" onPress={save} loading={busy} />
    </SubScreen>
  );
}
