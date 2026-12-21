import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { colors } from '../../src/theme';
import { STATUS_LABEL } from '../../src/status';
import { useKind } from '../../src/kind';

const QUICK = ['Where are you?', 'Please call me', "I'm at the gate", 'Leave it at the door'];
const hm = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function Chat() {
  useKind();
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [msgs, setMsgs] = useState(null);
  const [meta, setMeta] = useState({ closed: false, me: 'customer', with: '', orderNo: '', status: '' });
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const ref = useRef(null);

  const load = useCallback(async () => {
    try {
      const d = await api.get(`/orders/${id}/messages`);
      setMsgs(d.messages);
      setMeta({ closed: d.closed, me: d.me, with: d.with, orderNo: d.orderNo, status: d.status });
    } catch (e) {
      setErr(e.message);
      setMsgs((m) => m || []);
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const on = (p) => p.orderId === id && load();
    socket.on('chat:message', on);
    socket.on('order:status', on);
    return () => {
      socket.off('chat:message', on);
      socket.off('order:status', on);
    };
  }, [id, load]);

  const send = async (t) => {
    const body = (t ?? text).trim();
    if (!body || sending) return;
    setSending(true);
    setErr('');
    try {
      const d = await api.post(`/orders/${id}/messages`, { text: body });
      setMsgs((m) => (m || []).concat(d.message));
      setText('');
    } catch (e) {
      setErr(e.message);
    }
    setSending(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingTop: 54, paddingBottom: 12, paddingHorizontal: 14, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} style={{ padding: 4, marginRight: 8 }}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{(meta.with || 'R').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{meta.with || 'Rider'}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {meta.orderNo ? `Order #${meta.orderNo}` : ''}{meta.status ? ` · ${STATUS_LABEL[meta.status] || meta.status}` : ''}
          </Text>
        </View>
      </View>

      {msgs === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <ScrollView ref={ref} contentContainerStyle={{ padding: 16, flexGrow: 1 }} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })}>
          {msgs.length === 0 ? (
            <View style={{ alignItems: 'center', marginTop: 48 }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="chatbubbles-outline" size={30} color={colors.primary} />
              </View>
              <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginTop: 12 }}>Say hello to your rider</Text>
              <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4, paddingHorizontal: 30 }}>Share your gate number, landmarks or anything that helps with delivery.</Text>
            </View>
          ) : null}
          {msgs.map((m) => {
            const mine = m.senderRole === meta.me;
            return (
              <View key={m._id} style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                <View style={{ maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, borderBottomRightRadius: mine ? 4 : 18, borderBottomLeftRadius: mine ? 18 : 4, backgroundColor: mine ? colors.primary : '#fff', borderWidth: mine ? 0 : 0.5, borderColor: colors.border }}>
                  <Text style={{ color: mine ? '#fff' : colors.text, fontSize: 15 }}>{m.text}</Text>
                </View>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{hm(m.createdAt)}{mine && m.readAt ? ' · Seen' : ''}</Text>
              </View>
            );
          })}
        </ScrollView>
      )}

      {meta.closed ? (
        <View style={{ padding: 16, paddingBottom: 28, backgroundColor: '#fff', borderTopWidth: 0.5, borderTopColor: colors.border, alignItems: 'center' }}>
          <Text style={{ color: colors.muted }}>This chat is closed because the order is finished.</Text>
        </View>
      ) : (
        <View style={{ backgroundColor: '#fff', borderTopWidth: 0.5, borderTopColor: colors.border, paddingBottom: 20 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 10 }}>
            {QUICK.map((q) => (
              <Pressable key={q} onPress={() => send(q)} style={{ backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 14, height: 34, justifyContent: 'center', marginRight: 8 }}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>{q}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {err ? <Text style={{ color: colors.danger, paddingHorizontal: 16, paddingTop: 6 }}>{err}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingTop: 10 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message your rider"
              placeholderTextColor={colors.muted}
              multiline
              maxLength={500}
              style={{ flex: 1, maxHeight: 110, minHeight: 44, borderRadius: 22, backgroundColor: colors.page, borderWidth: 0.5, borderColor: colors.border, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, color: colors.text, fontSize: 15 }}
            />
            <Pressable onPress={() => send()} disabled={sending || !text.trim()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: text.trim() ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}>
              {sending ? <ActivityIndicator color="#fff" /> : <Ionicons name="send" size={19} color="#fff" />}
            </Pressable>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
