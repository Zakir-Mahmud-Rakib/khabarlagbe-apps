import { useCallback, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, uploadImage } from '../../src/api';
import { colors, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText, Input } from '../../src/ui';
import CatSelect, { useCats } from '../../src/CatSelect';

const UNITS = [['kg', 'kg'], ['g', 'gram'], ['l', 'litre'], ['ml', 'ml'], ['pc', 'piece'], ['halli', 'halli (4)'], ['dozen', 'dozen'], ['pack', 'packet']];
const UNIT_SHORT = { kg: 'kg', g: 'g', l: 'litre', ml: 'ml', pc: 'pc', halli: 'halli', dozen: 'dozen', pack: 'pack' };
export const unitText = (f) => (f.unitType ? `${f.unitQty && f.unitQty !== 1 ? f.unitQty + ' ' : ''}${UNIT_SHORT[f.unitType] || f.unitType}` : '');

export default function Menu() {
  const [grocery, setGrocery] = useState(false);
  const [shopCats, setShopCats] = useState([]);
  const [foods, setFoods] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null); // {} = new dish

  useFocusEffect(useCallback(() => { api.get('/restaurants/me/profile').then((d) => { setGrocery(d.restaurant?.kind === 'grocery'); setShopCats(d.restaurant?.cuisines || []); }).catch(() => {}); }, []));

  const load = useCallback(async () => {
    try {
      setFoods((await api.get('/restaurants/me/foods')).foods);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = async (f) => {
    setFoods((l) => l.map((x) => (x._id === f._id ? { ...x, isAvailable: !f.isAvailable } : x)));
    try {
      await api.put(`/restaurants/me/foods/${f._id}`, { isAvailable: !f.isAvailable });
    } catch (e) {
      setError(e.message);
      load();
    }
  };
  const remove = (f) =>
    Alert.alert(grocery ? 'Delete product?' : 'Delete dish?', `${f.name} will be removed from your ${grocery ? 'shop' : 'menu'}.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { try { await api.del(`/restaurants/me/foods/${f._id}`); load(); } catch (e) { setError(e.message); } } },
    ]);

  const shown = (foods || []).filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()));
  const stock = (foods || []).filter((f) => f.isAvailable).length;
  const noun = grocery ? 'products' : 'dishes';

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 110 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>{grocery ? 'Products' : 'Menu'}</Text>
        <Text style={{ color: '#2F7D16', fontWeight: '700', marginBottom: 12 }}>{foods ? `${foods.length} ${noun} · ${stock} in stock` : ' '}</Text>
        <Input value={q} onChangeText={setQ} placeholder={`Search ${noun}`} />
        <ErrorText>{error}</ErrorText>
        {foods && shown.length === 0 && <Empty icon={grocery ? '🛒' : '🍔'} text={grocery ? 'No products yet. Tap Add product.' : 'No dishes yet. Tap Add dish.'} />}
        {shown.map((f) => (
          <Card key={f._id} style={{ padding: 12, opacity: f.isAvailable ? 1 : 0.65 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
{f.image ? <Image source={{ uri: f.image }} style={{ width: 56, height: 56, borderRadius: 12, backgroundColor: colors.field }} /> : null}
              <Pressable onPress={() => setEdit(f)} style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{f.name}</Text>
                <Text style={{ color: colors.muted, marginTop: 2 }}>{f.category} · {taka(f.discountPrice ?? f.price)}{f.unitType ? ` / ${unitText(f) || '1'}` : ''}{f.discountPrice != null && f.discountPrice < f.price ? `  (was ${taka(f.price)})` : ''}</Text>
                {f.stock != null ? <Text style={{ color: f.stock > 0 ? colors.muted : colors.danger, marginTop: 1, fontSize: 12, fontWeight: '700' }}>{f.stock > 0 ? `Stock: ${f.stock}` : 'Out of stock'}</Text> : null}
              </Pressable>
              <Switch value={!!f.isAvailable} onValueChange={() => toggle(f)} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />
            </View>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <Text onPress={() => setEdit(f)} style={{ color: colors.primary, fontWeight: '700' }}>Edit</Text>
              <Text onPress={() => remove(f)} style={{ color: colors.danger, fontWeight: '700' }}>Delete</Text>
              <Text style={{ color: colors.muted, flex: 1, textAlign: 'right' }}>{f.isAvailable && f.stock !== 0 ? 'In stock' : 'Sold out'}</Text>
            </View>
          </Card>
        ))}
      </ScrollView>
      <Pressable onPress={() => setEdit({})} style={{ position: 'absolute', right: 16, bottom: 20, height: 52, paddingHorizontal: 22, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{grocery ? '+ Add product' : '+ Add dish'}</Text>
      </Pressable>
      {edit && <DishForm grocery={grocery} shopCats={shopCats} food={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </View>
  );
}

function DishForm({ grocery, shopCats, food, onClose, onSaved }) {
  const prodCats = useCats('product', grocery ? 'grocery' : 'restaurant');
  const [sub, setSub] = useState(food.subcategory || '');
  const [image, setImage] = useState(food.image || '');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [f, setF] = useState({ name: food.name || '', category: food.category || '', price: food.price != null ? String(food.price) : '', discountPrice: food.discountPrice != null ? String(food.discountPrice) : '', description: food.description || '', brand: food.brand || '', unitQty: food.unitQty != null ? String(food.unitQty) : '1', stock: food.stock != null ? String(food.stock) : '' });
  const [unitType, setUnitType] = useState(food.unitType || 'kg');
  const [allowFraction, setAllowFraction] = useState(food.allowFraction === true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const [avail, setAvail] = useState(food.isAvailable !== false);
  const [popular, setPopular] = useState(!!food.isPopular);
  const [groups, setGroups] = useState((food.addonGroups || []).map((g) => ({ title: g.title || '', required: !!g.required, multiple: !!g.multiple, options: (g.options || []).map((o) => ({ name: o.name || '', price: String(o.price || 0) })) })));
  const upG = (i, patch) => setGroups((gs) => gs.map((g, k) => (k === i ? { ...g, ...patch } : g)));
  const upO = (i, j, patch) => upG(i, { options: groups[i].options.map((o, k) => (k === j ? { ...o, ...patch } : o)) });
  const pick = async (camera) => {
    setError('');
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setError('Camera permission is needed to take a photo');
      }
      const opts = { mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.8 };
      const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (r.canceled || !r.assets?.length) return;
      setPhotoBusy(true);
      setImage(await uploadImage(r.assets[0].uri));
    } catch (e) {
      setError(e.message || 'Could not upload the photo');
    } finally {
      setPhotoBusy(false);
    }
  };
  const num = (v) => v.replace(/[^0-9]/g, '');
  const save = async () => {
    setError('');
    if (!f.name.trim() || f.price === '') return setError('Name and price are required');
    if (grocery && !(Number(f.unitQty) > 0)) return setError('Enter the pack quantity, for example 1 or 500');
    setBusy(true);
    try {
      const body = { name: f.name.trim(), category: f.category.trim() || 'General', subcategory: grocery ? sub : '', price: Number(f.price), description: f.description.trim() };
      body.isAvailable = avail; body.isPopular = popular; body.addonGroups = groups.filter((g) => g.title.trim()).map((g) => ({ title: g.title.trim(), required: g.required, multiple: g.multiple, options: g.options.filter((o) => o.name.trim()).map((o) => ({ name: o.name.trim(), price: Number(o.price) || 0 })) }));
      if (grocery) {
        body.unitType = unitType;
        body.unitQty = Number(f.unitQty) || 1;
        body.allowFraction = (unitType === 'kg' || unitType === 'l') && allowFraction;
        body.brand = f.brand.trim();
        body.stock = f.stock === '' ? null : Number(f.stock);
      }
      if (image) body.image = image;
      else if (food._id) body.image = null;
      if (f.discountPrice !== '') body.discountPrice = Number(f.discountPrice);
      else if (food._id) body.discountPrice = null;
      if (food._id) await api.put(`/restaurants/me/foods/${food._id}`, body);
      else await api.post('/restaurants/me/foods', body);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
     <View style={{ flex: 1, backgroundColor: colors.page }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingTop: 56, paddingBottom: 160 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator>
        <Text style={{ fontSize: 24, fontWeight: '800', marginBottom: 16 }}>{food._id ? (grocery ? 'Edit product' : 'Edit dish') : grocery ? 'New product' : 'New dish'}</Text>
  <Text style={{ fontWeight: '700', color: colors.muted, marginBottom: 6 }}>Photo</Text>
  <View style={{ height: 180, borderRadius: 18, backgroundColor: colors.field, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
{image ? <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ fontSize: 40 }}>🍽️</Text>}
{photoBusy ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontWeight: '800', color: colors.primary }}>Uploading...</Text></View> : null}
</View>
  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
  <Button title={image ? 'Change photo' : 'Choose photo'} variant="outline" small onPress={() => pick(false)} disabled={photoBusy} style={{ flex: 1 }} />
  <Button title="Take photo" variant="outline" small onPress={() => pick(true)} disabled={photoBusy} style={{ flex: 1 }} />
{image ? <Button title="Remove" variant="danger" small onPress={() => setImage('')} disabled={photoBusy} style={{ flex: 1 }} /> : null}
  </View>
        <Input label="Name" value={f.name} onChangeText={set('name')} />
        {grocery ? <Input label="Brand (optional)" value={f.brand} onChangeText={set('brand')} placeholder="e.g. Radhuni" /> : null}
        {prodCats && prodCats.length ? (
          <>
            <CatSelect
              label="Category" scope="product" kind={grocery ? 'grocery' : 'restaurant'} value={f.category} placeholder="Choose category"
              filter={(c) => grocery || !c.forShop?.length || c.forShop.some((n) => shopCats.some((m) => m.toLowerCase() === n.toLowerCase()))}
              onChange={(v) => { set('category')(v); setSub(''); }}
              hint="Pick from the list. Missing one? Ask the admin to add it."
            />
            {grocery && (prodCats.find((c) => c.name.toLowerCase() === String(f.category).toLowerCase())?.subs || []).length > 0 ? (
              <CatSelect label="Sub-category" scope="product" kind="grocery" value={sub} onChange={setSub} placeholder="Choose sub-category" items={prodCats.find((c) => c.name.toLowerCase() === String(f.category).toLowerCase()).subs} />
            ) : null}
          </>
        ) : (
          <Input label="Category" value={f.category} onChangeText={set('category')} placeholder={grocery ? 'e.g. Vegetables' : 'e.g. Beef Burgers'} />
        )}
        {grocery ? (
          <View>
            <Text style={{ fontWeight: '700', color: colors.muted, marginBottom: 6 }}>Unit type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {UNITS.map(([k, label]) => (
                <Pressable key={k} onPress={() => setUnitType(k)} style={{ height: 38, paddingHorizontal: 16, borderRadius: 19, justifyContent: 'center', backgroundColor: unitType === k ? colors.primary : '#fff', borderWidth: 1, borderColor: unitType === k ? colors.primary : colors.border }}>
                  <Text style={{ fontWeight: '800', color: unitType === k ? '#fff' : colors.text }}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <Input label={`Pack quantity (price below is for this many ${UNIT_SHORT[unitType]})`} value={f.unitQty} onChangeText={(v) => set('unitQty')(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
            {unitType === 'kg' || unitType === 'l' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, marginBottom: 4 }}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>Customers can buy part of a pack</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Off: whole packs only (1, 2, 3). On: also half packs (0.5, 1.5) for loose items.</Text>
                </View>
                <Switch value={allowFraction} onValueChange={setAllowFraction} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />
              </View>
            ) : null}
          </View>
        ) : null}
        <Input label={grocery ? `Price (৳) for ${f.unitQty && f.unitQty !== '1' ? f.unitQty + ' ' : '1 '}${UNIT_SHORT[unitType]}` : 'Price (৳)'} value={f.price} onChangeText={(v) => set('price')(num(v))} keyboardType="number-pad" />
        <Input label="Offer price (৳, optional)" value={f.discountPrice} onChangeText={(v) => set('discountPrice')(num(v))} keyboardType="number-pad" />
         {grocery ? <Input label="Stock count (leave empty if you do not track it)" value={f.stock} onChangeText={(v) => set('stock')(num(v))} keyboardType="number-pad" /> : null}
        <Input label="Description (optional)" value={f.description} onChangeText={set('description')} multiline style={{ height: 90, paddingTop: 14 }} />
                                                                                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Switch value={avail} onValueChange={setAvail} /><Text style={{ marginLeft: 8, fontWeight: '700', flex: 1 }}>Available</Text><Switch value={popular} onValueChange={setPopular} /><Text style={{ marginLeft: 8, fontWeight: '700', flex: 1 }}>Popular</Text></View>
  <Text style={{ fontSize: 18, fontWeight: '800', marginBottom: 8 }}>{grocery ? 'Other pack sizes (optional)' : 'Options (size, extras)'}</Text>
  {grocery ? <Text style={{ color: colors.muted, marginBottom: 8 }}>Example: group "Pack", options "500 g" +৳0 and "1 kg" +৳70. The extra amount is added to the price above.</Text> : null}
{groups.map((g, i) => (<View key={i} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 10 }}><Input label="Group name (e.g. Size)" value={g.title} onChangeText={(v) => upG(i, { title: v })} /><View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}><Switch value={g.required} onValueChange={(v) => upG(i, { required: v })} /><Text style={{ marginLeft: 6, flex: 1 }}>Required</Text><Switch value={g.multiple} onValueChange={(v) => upG(i, { multiple: v })} /><Text style={{ marginLeft: 6, flex: 1 }}>Multiple</Text></View>{g.options.map((o, j) => (<View key={j} style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 2 }}><Input label="Option" value={o.name} onChangeText={(v) => upO(i, j, { name: v })} /></View><View style={{ flex: 1 }}><Input label="+৳" value={o.price} onChangeText={(v) => upO(i, j, { price: num(v) })} keyboardType="number-pad" /></View></View>))}<Button title="+ Add option" variant="outline" small onPress={() => upG(i, { options: [...g.options, { name: '', price: '0' }] })} /><Button title="Remove group" variant="danger" small onPress={() => setGroups((gs) => gs.filter((_, k) => k !== i))} style={{ marginTop: 8 }} /></View>))}
  <Button title="+ Add option group" variant="outline" onPress={() => setGroups((gs) => [...gs, { title: '', required: false, multiple: false, options: [{ name: '', price: '0' }] }])} style={{ marginBottom: 16 }} />
        <ErrorText>{error}</ErrorText>
        <Button title={grocery ? 'Save product' : 'Save dish'} onPress={save} loading={busy} />
        <Button title="Cancel" variant="outline" onPress={onClose} style={{ marginTop: 12 }} />
      </ScrollView>
      </KeyboardAvoidingView>
     </View>
    </Modal>
  );
}
