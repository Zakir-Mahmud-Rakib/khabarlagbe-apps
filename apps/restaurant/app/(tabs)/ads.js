import { useCallback, useState } from 'react';
import { Alert, Image, Linking, Modal, Pressable, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, uploadImage } from '../../src/api';
import { FIELD, TEMPLATES } from '../../src/adTemplates';
import { colors, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText, Input, Pill, when } from '../../src/ui';

const TYPE = { banner: 'Home banner', popup: 'Popup ad', boost: 'Boost (sponsored)' };
const TYPE_HINT = { banner: 'A picture in the slider on the customer home screen', popup: 'A designed ad that shows when the app opens', boost: 'Your shop or dish shows first, with a Sponsored tag' };
const PAY = [['online', 'Pay online (EPS)', 'bKash, Nagad, card'], ['offline', 'Pay offline', 'Cash or bKash to us. We mark it paid, then approve'], ['deduct', 'Cut from my food earnings', 'We deduct it from what we owe you']];
const STATUS = { pending: ['Waiting for approval', '#7A4100', '#FDE9D4'], approved: ['Approved', '#085041', '#E1F5EE'], rejected: ['Rejected', '#791F1F', '#FCEBEB'], cancelled: ['Cancelled', '#444', '#EFEFEF'] };
const PSTAT = { pending: 'Not paid yet', paid: 'Paid', refund_due: 'Refund coming', refunded: 'Refunded', deducted: 'Cut from earnings' };

const Label = ({ children }) => <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16, marginTop: 18, marginBottom: 8 }}>{children}</Text>;
const Choice = ({ on, title, sub, onPress }) => (
  <Pressable onPress={onPress} style={{ borderRadius: 16, padding: 14, marginBottom: 8, backgroundColor: on ? colors.primarySoft : '#fff', borderWidth: 2, borderColor: on ? colors.primary : colors.border }}>
    <Text style={{ fontWeight: '800', color: on ? colors.primary : colors.text }}>{title}</Text>
    {sub ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
  </Pressable>
);

async function pickPhoto(setBusy, setError, aspect = [16, 9]) {
  try {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect, quality: 0.8 });
    if (r.canceled || !r.assets?.length) return null;
    setBusy(true);
    return await uploadImage(r.assets[0].uri);
  } catch (e) {
    setError(e.message || 'Could not upload the photo');
    return null;
  } finally {
    setBusy(false);
  }
}

function NewAd({ pricing, foods, onClose, onSaved }) {
  const types = Object.keys(TYPE).filter((t) => pricing[t]?.enabled !== false);
  const [type, setType] = useState(types[0] || 'banner');
  const [target, setTarget] = useState('shop');
  const [food, setFood] = useState(null);
  const [combo, setCombo] = useState({ name: '', items: [], price: '', keep: false });
  const [tpl, setTpl] = useState('plate');
  const [c, setC] = useState({});
  const [image, setImage] = useState('');
  const [photos, setPhotos] = useState([]);
  const [days, setDays] = useState(null);
  const [pay, setPay] = useState('online');
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');

  const t = TEMPLATES.find((x) => x.id === tpl) || TEMPLATES[0];
  const prices = pricing[type]?.prices || [];
  const tier = prices.find((p) => p.days === days);
  const comboFoods = foods.filter((f) => combo.items.includes(f._id));
  const sep = comboFoods.reduce((s, f) => s + (f.discountPrice ?? f.price), 0);
  const setType2 = (x) => { setType(x); setDays(null); if (x === 'boost' && target === 'combo') setTarget('shop'); };

  const submit = async () => {
    setError('');
    if (!tier) return setError('Choose how many days');
    if (target === 'food' && !food) return setError('Choose the dish');
    if (target === 'combo') {
      if (!combo.name.trim()) return setError('Give the combo a name');
      if (!combo.items.length) return setError('Pick the dishes in the combo');
      if (!(Number(combo.price) > 0)) return setError('Enter the combo price');
    }
    const content = {};
    let template = 'image';
    if (type === 'banner') {
      if (!image && !(target === 'combo' && comboFoods.find((f) => f.image))) return setError('Add the banner picture');
      if (image) content.image = image;
    }
    if (type === 'popup' && target !== 'combo') {
      template = tpl;
      for (const k of t.fields || []) if (c[k] !== undefined && c[k] !== '') content[k] = FIELD[k]?.type === 'number' ? Number(c[k]) : k === 'items' ? String(c[k]).split(',').map((x) => x.trim()).filter(Boolean) : c[k];
      if (tpl === 'image') {
        if (!image) return setError('Add the picture');
        content.image = image;
      } else {
        for (const k of t.req || []) if (content[k] === undefined || content[k] === '') return setError(`Fill in: ${(t.label?.[k] || FIELD[k]?.label || k)}`);
        if (t.reqPhoto && !photos.length) return setError('This design needs a photo');
        if (t.photos > 0 && photos.length) content.photos = photos;
      }
    }
    if (type === 'popup' && target === 'combo') {
      template = 'combo';
      content.items = comboFoods.map((f) => f.name).slice(0, 3);
      content.oldPrice = sep;
      content.photos = comboFoods.map((f) => f.image).filter(Boolean).slice(0, 3);
    }
    setBusy(true);
    try {
      const r = await api.post('/ads', {
        type, target, food: target === 'food' ? food : undefined, days, payMethod: pay, template, content,
        ...(target === 'combo' ? { comboName: combo.name.trim(), comboItems: combo.items, comboPrice: Number(combo.price), keepCombo: combo.keep } : {}),
      });
      if (pay === 'online') {
        try {
          const p = await api.post(`/ads/${r.request._id}/pay-online`, {});
          Linking.openURL(p.redirectUrl);
          Alert.alert('Complete the payment', 'Pay on the page that opened. After it succeeds, we will review your ad.');
        } catch (e) {
          Alert.alert('Request saved', `${e.message}\n\nYou can pay later from the list.`);
        }
      } else if (pay === 'offline') Alert.alert('Request sent', 'Please pay us and we will mark it paid and approve it.');
      else Alert.alert('Request sent', 'We will cut the fee from your earnings when we approve it.');
      onSaved();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>New ad request</Text>

        <Label>1. What kind of ad?</Label>
        {types.map((x) => <Choice key={x} on={type === x} title={TYPE[x]} sub={TYPE_HINT[x]} onPress={() => setType2(x)} />)}

        <Label>2. What is it for?</Label>
        <Choice on={target === 'shop'} title="My whole shop" sub="Opens your shop with all dishes" onPress={() => setTarget('shop')} />
        <Choice on={target === 'food'} title="One dish" onPress={() => setTarget('food')} />
        {type !== 'boost' && <Choice on={target === 'combo'} title="A new combo" sub="We make it a dish in your menu at the combo price" onPress={() => setTarget('combo')} />}

        {target === 'food' && (
          <View>{foods.map((f) => <Choice key={f._id} on={food === f._id} title={f.name} sub={taka(f.discountPrice ?? f.price)} onPress={() => setFood(f._id)} />)}</View>
        )}
        {target === 'combo' && (
          <Card>
            <Input label="Combo name" value={combo.name} onChangeText={(v) => setCombo({ ...combo, name: v })} placeholder="Burger + Fries + Coke" />
            <Text style={{ fontWeight: '700', color: colors.muted, marginBottom: 6 }}>Pick up to 3 dishes</Text>
            {foods.map((f) => {
              const on = combo.items.includes(f._id);
              return <Choice key={f._id} on={on} title={f.name} sub={taka(f.discountPrice ?? f.price)} onPress={() => setCombo({ ...combo, items: on ? combo.items.filter((i) => i !== f._id) : combo.items.length < 3 ? [...combo.items, f._id] : combo.items })} />;
            })}
            <Text style={{ color: colors.muted, marginVertical: 6 }}>Separate prices add up to {taka(sep)}</Text>
            <Input label="Combo price (৳)" value={combo.price} onChangeText={(v) => setCombo({ ...combo, price: v.replace(/[^0-9]/g, '') })} keyboardType="numeric" />
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1, color: colors.text }}>Keep the combo on my menu after the ad ends</Text>
              <Switch value={combo.keep} onValueChange={(v) => setCombo({ ...combo, keep: v })} trackColor={{ true: colors.primary }} />
            </View>
          </Card>
        )}

        {type === 'banner' && (
          <>
            <Label>3. Banner picture</Label>
            <Pressable onPress={async () => { const u = await pickPhoto(setPhotoBusy, setError); if (u) setImage(u); }} style={{ height: 150, borderRadius: 18, backgroundColor: colors.field, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {image ? <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ color: colors.muted, fontWeight: '700' }}>{photoBusy ? 'Uploading…' : target === 'combo' ? 'Tap to add (or we use a dish photo)' : 'Tap to add a picture'}</Text>}
            </Pressable>
          </>
        )}

        {type === 'popup' && target !== 'combo' && (
          <>
            <Label>3. Choose a design</Label>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
              {TEMPLATES.map((x) => (
                <Pressable key={x.id} onPress={() => { setTpl(x.id); setC({}); }} style={{ width: 130, borderRadius: 16, padding: 12, backgroundColor: tpl === x.id ? colors.primarySoft : '#fff', borderWidth: 2, borderColor: tpl === x.id ? colors.primary : colors.border }}>
                  <Text style={{ fontWeight: '800', color: tpl === x.id ? colors.primary : colors.text }}>{x.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{x.hint}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Card style={{ marginTop: 12 }}>
              {tpl === 'image' ? (
                <Pressable onPress={async () => { const u = await pickPhoto(setPhotoBusy, setError, [3, 4]); if (u) setImage(u); }} style={{ height: 200, borderRadius: 18, backgroundColor: colors.field, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                  {image ? <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ color: colors.muted, fontWeight: '700' }}>{photoBusy ? 'Uploading…' : 'Tap to add a tall picture'}</Text>}
                </Pressable>
              ) : (
                <>
                  {(t.fields || []).map((k) => (
                    <Input key={k} label={`${t.label?.[k] || FIELD[k]?.label}${(t.req || []).includes(k) ? ' *' : ''}`} value={String(c[k] ?? '')} onChangeText={(v) => setC({ ...c, [k]: v })} keyboardType={FIELD[k]?.type === 'number' ? 'numeric' : 'default'} maxLength={FIELD[k]?.max} placeholder={FIELD[k]?.ph} />
                  ))}
                  {t.photos > 0 && (
                    <View>
                      <Text style={{ fontWeight: '700', color: colors.muted, marginBottom: 6 }}>{t.reqPhoto ? 'Photo *' : `Photos (up to ${t.photos})`}</Text>
                      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                        {photos.map((u) => <Image key={u} source={{ uri: u }} style={{ width: 72, height: 72, borderRadius: 12 }} />)}
                        {photos.length < t.photos && (
                          <Pressable onPress={async () => { const u = await pickPhoto(setPhotoBusy, setError, [1, 1]); if (u) setPhotos([...photos, u]); }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 26, color: colors.muted }}>{photoBusy ? '…' : '+'}</Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  )}
                </>
              )}
            </Card>
          </>
        )}

        <Label>{type === 'boost' ? '3' : '4'}. How many days?</Label>
        {prices.map((p) => <Choice key={p.days} on={days === p.days} title={`${p.days} days`} sub={taka(p.price)} onPress={() => setDays(p.days)} />)}

        <Label>{type === 'boost' ? '4' : '5'}. How will you pay?</Label>
        {PAY.map(([k, l, s]) => <Choice key={k} on={pay === k} title={l} sub={s} onPress={() => setPay(k)} />)}

        {tier ? <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 14 }}>Total: {taka(tier.price)}</Text> : null}
        <ErrorText>{error}</ErrorText>
        <Button title={pay === 'online' ? 'Send request and pay' : 'Send request'} onPress={submit} loading={busy} style={{ marginTop: 10 }} />
        <Button title="Close" variant="outline" onPress={onClose} style={{ marginTop: 10 }} />
      </ScrollView>
    </Modal>
  );
}

export default function Ads() {
  const [list, setList] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [foods, setFoods] = useState([]);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    try {
      const [m, p, f] = await Promise.all([api.get('/ads/mine'), api.get('/ads/prices'), api.get('/restaurants/me/foods')]);
      setList(m.requests);
      setPricing(p.pricing);
      setFoods(f.foods.filter((x) => x.category !== 'Combo' || x.isAvailable));
      setError('');
    } catch (e) {
      setError(e.message);
      setList((l) => l || []);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pay = async (r) => {
    try {
      const p = await api.post(`/ads/${r._id}/pay-online`, {});
      Linking.openURL(p.redirectUrl);
    } catch (e) {
      Alert.alert('Could not start payment', e.message);
    }
  };
  const cancel = (r) =>
    Alert.alert('Cancel this request?', r.payStatus === 'paid' ? 'You already paid. We will return the money.' : '', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel request', style: 'destructive', onPress: async () => { try { await api.del(`/ads/${r._id}`); load(); } catch (e) { setError(e.message); } } },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 110 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>Ads</Text>
        <Text style={{ color: colors.muted, marginBottom: 12 }}>Promote your shop or a dish. We review every request.</Text>
        <ErrorText>{error}</ErrorText>
        {list && list.length === 0 && !error && <Empty icon="📢" text="No ads yet. Tap New ad request." />}
        {list?.map((r) => {
          const [l, fg, bg] = STATUS[r.status] || [r.status, '#444', '#EFEFEF'];
          return (
            <Card key={r._id}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>{TYPE[r.type]}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{r.target === 'combo' ? `Combo: ${r.combo?.name}` : r.target === 'food' ? 'One dish' : 'Whole shop'} · {r.days} days · {taka(r.amount)}</Text>
                </View>
                <Pill text={l} color={fg} bg={bg} />
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{PSTAT[r.payStatus]}{r.status === 'approved' && r.endAt ? ` · runs until ${when(r.endAt)}` : ''}</Text>
              {r.adminNote ? <Text style={{ color: colors.danger, marginTop: 4 }}>{r.adminNote}</Text> : null}
              {r.status === 'pending' && (
                <View style={{ flexDirection: 'row', gap: 16, marginTop: 10 }}>
                  {r.payMethod === 'online' && r.payStatus !== 'paid' && <Text onPress={() => pay(r)} style={{ color: colors.primary, fontWeight: '800' }}>Pay now</Text>}
                  <Text onPress={() => cancel(r)} style={{ color: colors.danger, fontWeight: '700' }}>Cancel</Text>
                </View>
              )}
            </Card>
          );
        })}
      </ScrollView>
      <Pressable onPress={() => pricing && setAdding(true)} style={{ position: 'absolute', right: 16, bottom: 20, height: 52, paddingHorizontal: 22, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>+ New ad request</Text>
      </Pressable>
      {adding && pricing && <NewAd pricing={pricing} foods={foods} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
    </View>
  );
}
