import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from './Icon';
import { colors } from './theme';

const dhaka = (add = 0) => new Date(Date.now() + 6 * 3600 * 1000 + add * 864e5).toISOString().slice(0, 10);
const box = { height: 46, borderRadius: 16, backgroundColor: '#fff', paddingHorizontal: 14, fontSize: 15, color: colors.text, borderWidth: 1, borderColor: colors.border };

// Search box + "from date / to date" for the Orders and Ledger screens.
export default function FilterBar({ q, setQ, from, setFrom, to, setTo, placeholder, hideSearch }) {
  const preset = (a, b) => { setFrom(a); setTo(b); };
  const month = dhaka().slice(0, 8) + '01';
  const chips = [['Today', dhaka(), dhaka()], ['Yesterday', dhaka(-1), dhaka(-1)], ['This month', month, dhaka()], ['All dates', '', '']];
  const active = (a, b) => from === a && to === b;
  return (
    <View style={{ marginBottom: 12 }}>
      {!hideSearch && <View style={{ flexDirection: 'row', alignItems: 'center', ...box, paddingHorizontal: 12, gap: 8 }}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder={placeholder} placeholderTextColor={colors.muted} autoCapitalize="none" style={{ flex: 1, fontSize: 15, color: colors.text }} />
        {q ? <Pressable onPress={() => setQ('')} hitSlop={10}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable> : null}
      </View>}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <TextInput value={from} onChangeText={setFrom} placeholder="From  2026-12-01" placeholderTextColor={colors.muted} maxLength={10} keyboardType="numbers-and-punctuation" style={{ ...box, flex: 1 }} />
        <TextInput value={to} onChangeText={setTo} placeholder="To  2026-12-17" placeholderTextColor={colors.muted} maxLength={10} keyboardType="numbers-and-punctuation" style={{ ...box, flex: 1 }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {chips.map(([l, a, b]) => (
          <Pressable key={l} onPress={() => preset(a, b)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: active(a, b) ? colors.primary : colors.primarySoft }}>
            <Text style={{ fontWeight: '700', fontSize: 12, color: active(a, b) ? '#fff' : colors.primary }}>{l}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
