import { useState } from 'react';
import { Linking, Pressable, Switch, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Empty, ErrorText, Input } from '../src/ui';
import { usePerms } from '../src/perms';
import { colors } from '../src/theme';

const ROLES = [['rider', 'Riders'], ['customer', 'Customers'], ['admin', 'Admins']];

function NewUser({ onDone }) {
  const owner = usePerms((s) => s.isOwner);
  const [f, setF] = useState({ role: 'rider', name: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.post('/admin/users', { ...f, name: f.name.trim(), phone: f.phone.trim() });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 10 }}>New user</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        {[['rider', 'Rider'], ['customer', 'Customer'], ...(owner ? [['admin', 'Admin']] : [])].map(([k, l]) => (
          <Pressable key={k} onPress={() => setF({ ...f, role: k })} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: f.role === k ? colors.primary : colors.field }}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: f.role === k ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <Input label="Name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
      <Input label="Phone (login)" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} keyboardType="phone-pad" />
      <Input label="Password (6+ characters)" value={f.password} onChangeText={(v) => setF({ ...f, password: v })} />
      <ErrorText>{err}</ErrorText>
      <Button title="Create user" onPress={save} loading={busy} disabled={!f.name.trim() || !f.phone.trim() || f.password.length < 6} />
    </Card>
  );
}

function ResetPassword({ u, onDone }) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const save = async () => {
    setMsg('');
    try {
      await api.patch(`/admin/users/${u._id}/password`, { password: pw });
      setMsg('Password changed');
      setPw('');
    } catch (e) {
      setMsg(e.message);
    }
  };
  return (
    <View style={{ marginTop: 10 }}>
      <Input label="New password (6+ characters)" value={pw} onChangeText={setPw} />
      {msg ? <Text style={{ color: msg === 'Password changed' ? colors.success : colors.danger, marginBottom: 8, fontWeight: '700' }}>{msg}</Text> : null}
      <Button small title="Change password" onPress={save} disabled={pw.length < 6} />
    </View>
  );
}

export default function Users() {
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState(null);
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
      {adding ? <NewUser onDone={() => { setAdding(false); reload(); }} /> : <Button title="+ New user" onPress={() => setAdding(true)} style={{ marginBottom: 12 }} />}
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
          <Text onPress={() => setOpenId(openId === u._id ? null : u._id)} style={{ color: colors.primary, fontWeight: '800', marginTop: 10 }}>{openId === u._id ? 'Close' : 'Reset password'}</Text>
          {openId === u._id && <ResetPassword u={u} />}
        </Card>
      ))}
    </SubScreen>
  );
}
