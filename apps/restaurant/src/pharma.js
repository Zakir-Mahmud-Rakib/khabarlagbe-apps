import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Pharmacy look: deep indigo on warm paper (from the pharmacy design board).
export const P = {
  primary: '#3A3596',
  deep: '#2E2A7E',
  ink: '#1B1A2E',
  muted: '#6B6A7A',
  line: '#E2E0F0',
  soft: '#EDECF8',
  page: '#FAF7F2',
  green: '#1E8E5A',
  greenBg: '#E3F4EA',
  amber: '#B45309',
  amberBg: '#FFF3E0',
  red: '#B42318',
  redBg: '#FDECEA',
};

// colours in the same shape as the shared theme, for screens that were written against it
export const pcolors = { primary: P.primary, primaryDark: P.deep, accent: P.primary, primarySoft: P.soft, text: P.ink, muted: P.muted, border: P.line, bg: '#fff', card: '#fff', page: P.page, success: P.green, danger: P.red, brand: P.primary, field: P.soft };

const BN = '০১২৩৪৫৬৭৮৯';
export const bn = (v) => String(v ?? '').replace(/[0-9]/g, (d) => BN[d]);
export const tk = (n) => `৳${bn(Math.round(n || 0).toLocaleString('en-US'))}`;
export const tk2 = (n) => `৳${bn((Math.round((n || 0) * 100) / 100).toLocaleString('en-US'))}`;

export const shadow = { shadowColor: '#2E2A7E', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 3 }, elevation: 2 };

export function PCard({ children, style }) {
  return <View style={[{ backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: P.line }, shadow, style]}>{children}</View>;
}

export function PPill({ text, color = P.primary, bg = P.soft }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{text}</Text>
    </View>
  );
}

export function PBtn({ title, onPress, outline, danger, icon, disabled, loading, style }) {
  const off = disabled || loading;
  return (
    <Pressable onPress={off ? undefined : onPress} style={[{ height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, backgroundColor: outline || danger ? '#fff' : off ? '#A9A7D3' : P.primary, borderWidth: outline || danger ? 1.5 : 0, borderColor: danger ? P.red : P.primary }, style]}>
      {icon ? <Ionicons name={icon} size={18} color={outline ? P.primary : danger ? P.red : '#fff'} /> : null}
      <Text style={{ fontWeight: '800', fontSize: 15, color: danger ? P.red : outline ? P.primary : '#fff' }}>{loading ? '…' : title}</Text>
    </Pressable>
  );
}

export function PHeader({ title, sub, back, right }) {
  return (
    <View style={{ paddingTop: 52, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', backgroundColor: P.page }}>
      {back ? <Pressable onPress={back} style={{ width: 40, height: 40, marginLeft: -8, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-back" size={24} color={P.ink} /></Pressable> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: P.ink }}>{title}</Text>
        {sub ? <Text style={{ color: P.muted, fontSize: 12, marginTop: 1 }}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Tabs3({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: P.soft, borderRadius: 999, padding: 4, marginBottom: 14 }}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} style={{ flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: 'center', backgroundColor: on ? '#fff' : 'transparent' }}>
            <Text style={{ fontWeight: '800', fontSize: 13, color: on ? P.primary : P.muted }}>{it.label}{it.count ? ` ${bn(it.count)}` : ''}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return bn(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`); };
export const minsLeft = (ms) => `${bn(Math.max(0, Math.ceil(ms / 60000)))} মিনিট`;
