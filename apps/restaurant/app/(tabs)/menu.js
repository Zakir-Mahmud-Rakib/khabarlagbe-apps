import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { colors, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText, Input } from '../../src/ui';

export default function Menu() {
  const [foods, setFoods] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null); // {} = new dish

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
    Alert.alert('Delete dish?', `${f.name} will be removed from your menu.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { try { await api.del(`/restaurants/me/foods/${f._id}`); load(); } catch (e) { setError(e.message); } } },
    ]);

  const shown = (foods || []).filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()));
  const stock = (foods || []).filter((f) => f.isAvailable).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 110 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>Menu</Text>
        <Text style={{ color: '#2F7D16', fontWeight: '700', marginBottom: 12 }}>{foods ? `${foods.length} dishes · ${stock} in stock` : ' '}</Text>
        <Input value={q} onChangeText={setQ} placeholder="Search dishes" />
        <ErrorText>{error}</ErrorText>
        {foods && shown.length === 0 && <Empty icon="🍔" text="No dishes yet. Tap Add dish." />}
        {shown.map((f) => (
          <Card key={f._id} style={{ padding: 12, opacity: f.isAvailable ? 1 : 0.65 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Pressable onPress={() => setEdit(f)} style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{f.name}</Text>
                <Text style={{ color: colors.muted, marginTop: 2 }}>{f.category} · {taka(f.discountPrice ?? f.price)}{f.discountPrice != null && f.discountPrice < f.price ? `  (was ${taka(f.price)})` : ''}</Text>
              </Pressable>
              <Switch value={!!f.isAvailable} onValueChange={() => toggle(f)} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />
            </View>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
              <Text onPress={() => setEdit(f)} style={{ color: colors.primary, fontWeight: '700' }}>Edit</Text>
              <Text onPress={() => remove(f)} style={{ color: colors.danger, fontWeight: '700' }}>Delete</Text>
              <Text style={{ color: colors.muted, flex: 1, textAlign: 'right' }}>{f.isAvailable ? 'In stock' : 'Sold out'}</Text>
            </View>
          </Card>
        ))}
      </ScrollView>
      <Pressable onPress={() => setEdit({})} style={{ position: 'absolute', right: 16, bottom: 20, height: 52, paddingHorizontal: 22, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>+ Add dish</Text>
      </Pressable>
      {edit && <DishForm food={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </View>
  );
}

function DishForm({ food, onClose, onSaved }) {
  const [f, setF] = useState({ name: food.name || '', category: food.category || '', price: food.price != null ? String(food.price) : '', discountPrice: food.discountPrice != null ? String(food.discountPrice) : '', description: food.description || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const num = (v) => v.replace(/[^0-9]/g, '');
  const save = async () => {
    setError('');
    if (!f.name.trim() || f.price === '') return setError('Name and price are required');
    setBusy(true);
    try {
      const body = { name: f.name.trim(), category: f.category.trim() || 'General', price: Number(f.price), description: f.description.trim() };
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
    <Modal animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 20, paddingTop: 56 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: '800', marginBottom: 16 }}>{food._id ? 'Edit dish' : 'New dish'}</Text>
        <Input label="Name" value={f.name} onChangeText={set('name')} />
        <Input label="Category" value={f.category} onChangeText={set('category')} placeholder="e.g. Beef Burgers" />
        <Input label="Price (৳)" value={f.price} onChangeText={(v) => set('price')(num(v))} keyboardType="number-pad" />
        <Input label="Offer price (৳, optional)" value={f.discountPrice} onChangeText={(v) => set('discountPrice')(num(v))} keyboardType="number-pad" />
        <Input label="Description (optional)" value={f.description} onChangeText={set('description')} multiline style={{ height: 90, paddingTop: 14 }} />
        <ErrorText>{error}</ErrorText>
        <Button title="Save dish" onPress={save} loading={busy} />
        <Button title="Cancel" variant="outline" onPress={onClose} style={{ marginTop: 12 }} />
      </ScrollView>
    </Modal>
  );
}
