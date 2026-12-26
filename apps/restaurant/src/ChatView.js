import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

const hhmm = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const dayLabel = (d) => (new Date(d).toDateString() === new Date().toDateString() ? 'Today' : new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));

// One support chat screen. `mine` is the side the signed-in person is on: 'admin' or 'user'.
export default function ChatView({ title, subtitle, mine, load, send, starters = [], quick = [] }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const list = useRef(null);

  const refresh = useCallback(async () => {
    try { setMsgs(await load()); setError(''); } catch (e) { setError(e.message); setMsgs((m) => m || []); }
  }, [load]);
  useEffect(() => { refresh(); const t = setInterval(refresh, 5000); return () => clearInterval(t); }, [refresh]);
  useEffect(() => { setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80); }, [msgs?.length]);

  const submit = async (t) => {
    const body = (t ?? text).trim();
    if (!body || busy) return;
    setBusy(true);
    try { await send(body); setText(''); await refresh(); } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const rows = [];
  let last = '';
  (msgs || []).forEach((m) => {
    const d = new Date(m.createdAt).toDateString();
    if (d !== last) { rows.push({ key: 'd' + d, day: dayLabel(m.createdAt) }); last = d; }
    rows.push({ key: m._id, m });
  });

  const empty = msgs && msgs.length === 0;
  const chips = empty ? starters : quick;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.page }} edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff', shadowColor: colors.shade, shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{title}</Text>
          {!!subtitle && <Text style={{ fontSize: 12, color: '#0A6B37', fontWeight: '700' }}>{subtitle}</Text>}
        </View>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {msgs === null ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View> : (
          <FlatList
            ref={list}
            data={rows}
            keyExtractor={(r) => r.key}
            contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
            ListEmptyComponent={<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}><Text style={{ color: colors.muted, textAlign: 'center' }}>No messages yet. Write the first one below.</Text></View>}
            renderItem={({ item }) => {
              if (item.day) return <Text style={{ alignSelf: 'center', fontSize: 12, color: colors.muted, backgroundColor: colors.field, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, overflow: 'hidden' }}>{item.day}</Text>;
              const m = item.m;
              const me = m.from === mine;
              return (
                <View style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                  <View style={{ backgroundColor: me ? colors.primary : '#fff', borderRadius: 20, borderBottomRightRadius: me ? 6 : 20, borderBottomLeftRadius: me ? 20 : 6, paddingHorizontal: 16, paddingVertical: 10, shadowColor: colors.shade, shadowOpacity: me ? 0 : 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: me ? 0 : 1 }}>
                    {!!m.announcement && <Text style={{ fontSize: 12, fontWeight: '800', color: me ? '#FFE9D2' : colors.primary, marginBottom: 2 }}>{m.announcement}</Text>}
                    <Text style={{ color: me ? '#fff' : colors.text, fontSize: 16, lineHeight: 22 }}>{m.text}</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.muted, marginTop: 4, marginHorizontal: 8, textAlign: me ? 'right' : 'left' }}>{hhmm(m.createdAt)}{me && m.read ? ' · Seen' : ''}</Text>
                </View>
              );
            }}
          />
        )}
        {!!error && <Text style={{ color: colors.danger, paddingHorizontal: 16 }}>{error}</Text>}
        {chips.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 8 }}>
            {empty && <Text style={{ width: '100%', fontSize: 12, color: colors.muted }}>Not sure what to write? Tap one:</Text>}
            {chips.map((c) => (
              <Pressable key={c} onPress={() => submit(c)} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>{c}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, paddingTop: 4 }}>
          <TextInput value={text} onChangeText={setText} placeholder="Write a message" placeholderTextColor={colors.muted} maxLength={1000} multiline style={{ flex: 1, maxHeight: 112, minHeight: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 12, fontSize: 16, color: colors.text }} />
          <Pressable onPress={() => submit()} disabled={busy || !text.trim()} accessibilityLabel="Send" style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', opacity: busy || !text.trim() ? 0.5 : 1 }}>
            <Ionicons name="send" size={22} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
