import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

function Form({ cat, parent, scope, kind, onClose, onSaved }) {
  const [f, setF] = useState({ name: cat?.name || '', nameBn: cat?.nameBn || '', icon: cat?.icon || '', order: cat?.order != null ? String(cat.order) : '', active: cat ? cat.active !== false : true, featured: !!cat?.featured });
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    setErr('');
    try {
      const body = { ...f, order: f.order === '' ? undefined : Number(f.order) };
      if (cat) await api.patch(`/admin/categories/${cat.id || cat._id}`, body);
      else await api.post('/admin/categories', { ...body, scope, kind, parent: parent?.id || undefined });
      onSaved();
    } catch (e) { setErr(e.message); }
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: 48 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}><Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: colors.text }}>{cat ? 'Edit category' : parent ? `New sub-category of ${parent.name}` : 'New category'}</Text><Pressable onPress={onClose} style={{ padding: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Close</Text></Pressable></View>
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <Input label="Bangla name" value={f.nameBn} onChangeText={set('nameBn')} />
          <Input label="English name (saved on shops and products)" value={f.name} onChangeText={set('name')} />
          <Input label="Icon (emoji)" value={f.icon} onChangeText={set('icon')} />
          <Input label="Order" value={f.order} onChangeText={(v) => set('order')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>Active</Text><Switch value={f.active} onValueChange={set('active')} trackColor={{ true: colors.primary }} /></View>
          {!parent ? <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>Featured (first on the app home)</Text><Switch value={f.featured} onValueChange={set('featured')} trackColor={{ true: colors.primary }} /></View> : null}
          <ErrorText>{err}</ErrorText>
          <Button title="Save" onPress={save} disabled={!f.name.trim()} />
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function Categories() {
  const [scope, setScope] = useState('shop');
  const [kind, setKind] = useState('restaurant');
  const q = useLoad(`/admin/categories?scope=${scope}&kind=${kind}`);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState('');
  const cats = q.data?.categories;
  const toggle = async (c) => { try { await api.patch(`/admin/categories/${c.id}`, { active: !c.active }); q.reload(); } catch (e) { setMsg(e.message); } };
  const del = (c) => Alert.alert(`Delete "${c.name}"?`, `${c.subs?.length ? 'Its sub-categories are deleted too. ' : ''}Shops and products that use it keep their text but it will not be in the lists. This cannot be undone.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { try { await api.del(`/admin/categories/${c.id}`); q.reload(); } catch (e) { setMsg(e.message); } } },
  ]);
  const imp = async () => { setMsg(''); try { const d = await api.post('/admin/categories/import', {}); setMsg(`${d.added} categories added`); q.reload(); } catch (e) { setMsg(e.message); } };
  return (
    <SubScreen title="Categories" refreshing={q.refreshing} onRefresh={q.refresh}>
      <Chips items={[['shop', 'Shop categories'], ['product', 'Product categories']]} value={scope} onChange={setScope} />
      <Chips items={[['restaurant', 'Restaurant'], ['grocery', 'Grocery'], ['pharmacy', 'Pharmacy']]} value={kind} onChange={setKind} />
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <Button small title="+ New category" onPress={() => setEdit({})} style={{ flex: 1 }} />
        <Button small variant="outline" title="Import default list" onPress={imp} style={{ flex: 1 }} />
      </View>
      {msg ? <Text style={{ color: colors.muted, marginBottom: 8 }}>{msg}</Text> : null}
      <ErrorText>{q.error}</ErrorText>
      {!cats && !q.error && <Empty icon="⏳" text="Loading…" />}
      {cats && !cats.length && <Empty icon="🗂️" text="No categories yet. Import the default list or add one." />}
      {cats?.map((c) => (
        <Card key={c.id} style={{ padding: 12, opacity: c.active ? 1 : 0.6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 24, marginRight: 10 }}>{c.icon}</Text>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text }}>{c.nameBn || c.name}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{c.name}{c.featured ? ' · featured' : ''} · {c.used} {scope === 'shop' ? 'shops' : 'products'}{c.subs?.length ? ` · ${c.subs.map((s) => s.nameBn || s.name).join(', ')}` : ''}</Text></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>
            <Pressable onPress={() => setEdit({ cat: c })}><Text style={{ color: colors.primary, fontWeight: '800' }}>Edit</Text></Pressable>
            {scope === 'product' && kind === 'grocery' ? <Pressable onPress={() => setEdit({ parent: c })}><Text style={{ color: colors.primary, fontWeight: '800' }}>+ Sub</Text></Pressable> : null}
            <Pressable onPress={() => toggle(c)}><Text style={{ color: colors.primary, fontWeight: '800' }}>{c.active ? 'Turn off' : 'Turn on'}</Text></Pressable>
            <Pressable onPress={() => del(c)}><Text style={{ color: colors.danger, fontWeight: '800' }}>Delete</Text></Pressable>
          </View>
        </Card>
      ))}
      {edit && <Form cat={edit.cat} parent={edit.parent} scope={scope} kind={kind} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); q.reload(); }} />}
    </SubScreen>
  );
}
