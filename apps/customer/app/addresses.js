import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import AddressForm from '../src/AddressForm';
import { Button } from '../src/ui';
import { colors, radius } from '../src/theme';
import { useKind } from '../src/kind';

export default function Addresses() {
  useKind();
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    api.get('/auth/addresses').then((d) => setList(d.addresses)).catch((e) => { setError(e.message); setList([]); });
  }, [token]);

  const save = useCallback(
    async (body) => {
      setBusy(true);
      setError('');
      try {
        const d = editing === 'new' ? await api.post('/auth/addresses', body) : await api.put(`/auth/addresses/${editing._id}`, body);
        setList(d.addresses);
        setEditing(null);
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
    },
    [editing]
  );

  const remove = (a) =>
    Alert.alert('Delete address?', a.label, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            setList((await api.del(`/auth/addresses/${a._id}`)).addresses);
          } catch (e) {
            setError(e.message);
          }
        },
      },
    ]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 18, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
        <Pressable onPress={() => (editing ? setEditing(null) : router.back())} style={{ marginRight: 12 }}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{editing ? (editing === 'new' ? 'New address' : 'Edit address') : 'Saved addresses'}</Text>
      </View>

      {editing ? (
        <AddressForm initial={editing === 'new' ? null : editing} onSave={save} onCancel={() => { setEditing(null); setError(''); }} busy={busy} error={error} />
      ) : (
        <>
          {list === null && <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}
          {list?.length === 0 && <Text style={{ textAlign: 'center', color: colors.muted, marginVertical: 30 }}>No saved addresses yet</Text>}
          {list?.map((a) => (
            <View key={a._id} style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 16, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>
                  {a.label}
                  {a.isDefault ? <Text style={{ color: colors.primary }}>  · Default</Text> : null}
                </Text>
                <View style={{ flexDirection: 'row' }}>
                  <Pressable onPress={() => setEditing(a)} style={{ marginRight: 16 }}>
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => remove(a)}>
                    <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete</Text>
                  </Pressable>
                </View>
              </View>
              <Text style={{ marginTop: 6, color: colors.text }}>{a.details ? `${a.details}, ` : ''}{a.line}</Text>
              {a.receiverName || a.receiverPhone ? <Text style={{ marginTop: 4, color: colors.muted }}>{a.receiverName} {a.receiverPhone}</Text> : null}
            </View>
          ))}
          {error ? <Text style={{ color: colors.danger, marginBottom: 10 }}>{error}</Text> : null}
          {list && <Button title="+ Add new address" onPress={() => setEditing('new')} />}
        </>
      )}
    </ScrollView>
  );
}
