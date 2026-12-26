import { Pressable, Text, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '../src/Icon';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { Card, Chips, Empty } from '../src/ui';
import { colors } from '../src/theme';

const ago = (d) => {
  const x = new Date(d); const now = new Date();
  if (x.toDateString() === now.toDateString()) return x.toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' });
  return x.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short' });
};

export default function Messages() {
  const router = useRouter();
  const [f, setF] = useState('');
  const path = '/admin/support' + (f === 'unread' ? '?unread=1' : f ? `?role=${f}` : '');
  const { data, refreshing, refresh } = useLoad(path, 10000);
  const list = data?.conversations || [];
  return (
    <View style={{ flex: 1 }}>
      <SubScreen title="Messages" refreshing={refreshing} onRefresh={refresh}>
        <Chips items={[['', 'All'], ['riders', 'Riders'], ['restaurants', 'Restaurants'], ['unread', `Unread${data?.unread ? ` (${data.unread})` : ''}`]]} value={f} onChange={setF} />
        <Pressable onPress={() => router.push('/announce')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.primarySoft, borderRadius: 20, padding: 12, marginVertical: 12 }}>
          <Ionicons name="megaphone" size={22} color={colors.primary} />
          <Text style={{ flex: 1, fontWeight: '800', color: colors.primary }}>Send an announcement</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
        </Pressable>
        {data && list.length === 0 ? <Empty icon="💬" text="No chats yet. Tap New message to start one." /> : (
          <Card style={{ paddingVertical: 4 }}>
            {list.map((c) => (
              <Pressable key={c.userId} onPress={() => router.push({ pathname: '/thread', params: { id: c.userId, name: c.name, role: c.role } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.role === 'rider' ? '#DDF3E6' : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontWeight: '800', fontSize: 18, color: c.role === 'rider' ? '#0A6B37' : colors.primary }}>{c.name.trim().charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontWeight: '800', color: colors.text, flexShrink: 1 }} numberOfLines={1}>{c.name}</Text>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{c.role === 'rider' ? 'Rider' : 'Restaurant'}</Text>
                  </View>
                  <Text numberOfLines={1} style={{ color: c.unread ? colors.text : colors.muted, fontWeight: c.unread ? '800' : '500' }}>{c.lastFrom === 'admin' ? 'You: ' : ''}{c.last}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={{ fontSize: 12, color: colors.muted }}>{ago(c.at)}</Text>
                  {c.unread > 0 && <View style={{ backgroundColor: colors.brand, borderRadius: 999, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{c.unread}</Text></View>}
                </View>
              </Pressable>
            ))}
          </Card>
        )}
      </SubScreen>
      <Pressable onPress={() => router.push('/message-new')} accessibilityLabel="New message" style={{ position: 'absolute', right: 16, bottom: 24, height: 56, paddingHorizontal: 20, borderRadius: 28, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>New message</Text>
      </Pressable>
    </View>
  );
}
