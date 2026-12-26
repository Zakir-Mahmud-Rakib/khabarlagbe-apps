import { Alert } from 'react-native';
import { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Button, ErrorText } from '../src/ui';
import { colors } from '../src/theme';

const TO = [['riders', 'All riders'], ['online_riders', 'Online riders'], ['restaurants', 'All restaurants']];
const box = { borderRadius: 20, borderWidth: 2, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 16, fontSize: 16, color: colors.text };

export default function Announce() {
  const router = useRouter();
  const [to, setTo] = useState('riders');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true); setError('');
    const ok = await new Promise((res) => Alert.alert('Send announcement?', `Goes to ${to.replace('_', ' ')} now. This cannot be undone.`, [{ text: 'Cancel', style: 'cancel', onPress: () => res(false) }, { text: 'Send', onPress: () => res(true) }]));
    if (!ok) { setBusy(false); return; }
    try { const r = await api.post('/admin/support/announce', { to, title, text, notify }); router.replace('/messages'); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <SubScreen title="Announcement">
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 8 }}>Send to</Text>
      <View style={{ gap: 8, marginBottom: 16 }}>
        {TO.map(([k, l]) => (
          <Pressable key={k} onPress={() => setTo(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, borderWidth: 2, borderColor: to === k ? colors.primary : colors.border, backgroundColor: '#fff' }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: to === k ? colors.primary : '#D9CCBF', alignItems: 'center', justifyContent: 'center' }}>{to === k && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary }} />}</View>
            <Text style={{ fontWeight: '800', color: colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 8 }}>Title</Text>
      <TextInput value={title} onChangeText={setTitle} placeholder="Holiday notice" placeholderTextColor={colors.muted} maxLength={100} style={{ ...box, height: 52, marginBottom: 16 }} />
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 8 }}>Message</Text>
      <TextInput value={text} onChangeText={setText} multiline maxLength={1000} placeholder="Write the message" placeholderTextColor={colors.muted} style={{ ...box, height: 120, paddingTop: 12, textAlignVertical: 'top', marginBottom: 16 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 20, padding: 12, marginBottom: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Also send a notification</Text>
          <Text style={{ fontSize: 12, color: colors.muted }}>They get a popup on their phone</Text>
        </View>
        <Switch value={notify} onValueChange={setNotify} trackColor={{ true: colors.primary }} />
      </View>
      <ErrorText>{error}</ErrorText>
      <Button title="Send" onPress={go} loading={busy} disabled={!text.trim()} />
    </SubScreen>
  );
}
