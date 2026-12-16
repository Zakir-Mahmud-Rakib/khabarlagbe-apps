import { useState } from 'react';
import { Linking, Pressable, Switch, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Card, Empty, ErrorText } from '../src/ui';
import { colors } from '../src/theme';

const ROLES = [['rider', 'Riders'], ['customer', 'Customers'], ['admin', 'Admins']];

export default function Users() {
  const [role, setRole] = useState('rider');
  const [q, setQ] = useState('');
  const { data, error, refreshing, refresh, reload } = useLoad(`/admin/users?role=${role}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`);
  const [err, setErr] = useState('');
  const toggle = async (u) => {
    setErr('');
    try {
      await api.patch(`/admin/users/${u._id}/active`, { isActive: !u.isActive });
      reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  const list = data?.users;
  return (
    <SubScreen title="Users" refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        {ROLES.map(([k, l]) => (
          <Pressable key={k} onPress={() => setRole(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: role === k ? colors.primary : '#fff', borderWidth: 1, borderColor: role === k ? colors.primary : colors.border }}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: role === k ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput value={q} onChangeText={setQ} placeholder="Search name or phone" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 14, marginBottom: 12, color: colors.text }} />
      <ErrorText>{error || err}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="👤" text="No users" />}
      {list?.map((u) => (
        <Card key={u._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{u.name}</Text>
              <Text onPress={() => u.phone && Linking.openURL(`tel:${u.phone}`)} style={{ color: colors.primary, fontSize: 13, marginTop: 2 }}>{u.phone}</Text>
              <Text style={{ color: u.isActive === false ? colors.danger : colors.success, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{u.isActive === false ? 'Blocked' : 'Active'}</Text>
            </View>
            <Switch value={u.isActive !== false} onValueChange={() => toggle(u)} trackColor={{ true: colors.primary }} />
          </View>
        </Card>
      ))}
    </SubScreen>
  );
}
