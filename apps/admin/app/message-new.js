import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Card, Empty, Segment } from '../src/ui';
import { colors } from '../src/theme';

export default function NewMessage() {
  const router = useRouter();
  const [role, setRole] = useState('riders');
  const [q, setQ] = useState('');
  const [people, setPeople] = useState(null);
  useEffect(() => {
    const t = setTimeout(() => api.get(`/admin/support/people?role=${role}&q=${encodeURIComponent(q.trim())}`).then((r) => setPeople(r.people)).catch(() => setPeople([])), 250);
    return () => clearTimeout(t);
  }, [role, q]);
  return (
    <SubScreen title="New message">
      <Segment items={[{ key: 'riders', label: 'Riders' }, { key: 'restaurants', label: 'Restaurants' }]} value={role} onChange={(k) => { setRole(k); setPeople(null); }} />
      <TextInput value={q} onChangeText={setQ} placeholder="Search name or phone" placeholderTextColor={colors.muted} style={{ height: 52, borderRadius: 20, backgroundColor: '#fff', paddingHorizontal: 16, fontSize: 16, color: colors.text, marginVertical: 12 }} />
      {people && people.length === 0 ? <Empty icon="🔎" text="No one found" /> : (
        <Card style={{ paddingVertical: 4 }}>
          {(people || []).map((p) => (
            <Pressable key={p.userId} onPress={() => router.replace({ pathname: '/thread', params: { id: p.userId, name: p.name, role: role === 'riders' ? 'rider' : 'restaurant' } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: role === 'riders' ? '#DDF3E6' : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontWeight: '800', color: role === 'riders' ? '#0A6B37' : colors.primary }}>{p.name.trim().charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{p.name}</Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{p.phone}{role === 'riders' ? (p.online ? ' · Online' : ' · Offline') : ''}</Text>
              </View>
            </Pressable>
          ))}
        </Card>
      )}
    </SubScreen>
  );
}
