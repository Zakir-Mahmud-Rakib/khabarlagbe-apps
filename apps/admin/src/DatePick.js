import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from './Icon';
import { colors } from './theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const show = (v) => { if (!v) return ''; const [y, m, d] = v.split('-'); return `${Number(d)} ${MONTHS[Number(m) - 1].slice(0, 3)} ${y}`; };

// Tap to choose a date from a calendar (no typing). value and onChange use "YYYY-MM-DD"; '' = no date.
export default function DatePick({ value, onChange, placeholder = 'Choose date', style, clearable = true }) {
  const [open, setOpen] = useState(false);
  const base = /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value : today();
  const [y0, m0] = base.split('-').map(Number);
  const [view, setView] = useState({ y: y0, m: m0 - 1 });
  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const move = (d) => setView((v) => { const t = new Date(v.y, v.m + d, 1); return { y: t.getFullYear(), m: t.getMonth() }; });
  const pick = (d) => { onChange(iso(view.y, view.m, d)); setOpen(false); };
  const openIt = () => { const [y, m] = base.split('-').map(Number); setView({ y, m: m - 1 }); setOpen(true); };

  return (
    <>
      <Pressable onPress={openIt} style={[{ height: 46, borderRadius: 16, backgroundColor: '#fff', paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center' }, style]}>
        <Ionicons name="calendar" size={18} color={colors.primary} />
        <Text style={{ flex: 1, marginLeft: 8, fontSize: 15, color: value ? colors.text : colors.muted }} numberOfLines={1}>{value ? show(value) : placeholder}</Text>
        {value && clearable ? <Pressable hitSlop={10} onPress={() => onChange('')}><Ionicons name="close-circle" size={18} color={colors.muted} /></Pressable> : null}
      </Pressable>
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: '#fff', borderRadius: 24, padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <Pressable onPress={() => move(-1)} hitSlop={10} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="chevron-back" size={22} color={colors.text} /></Pressable>
              <Text style={{ flex: 1, textAlign: 'center', fontWeight: '800', fontSize: 17, color: colors.text }}>{MONTHS[view.m]} {view.y}</Text>
              <Pressable onPress={() => move(1)} hitSlop={10} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="chevron-forward" size={22} color={colors.text} /></Pressable>
            </View>
            <View style={{ flexDirection: 'row' }}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={{ width: '14.285%', textAlign: 'center', color: colors.muted, fontWeight: '700', fontSize: 12, marginBottom: 6 }}>{d}</Text>)}</View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {cells.map((d, i) => {
                const v = d ? iso(view.y, view.m, d) : '';
                const sel = v && v === value, now = v && v === today();
                return (
                  <View key={i} style={{ width: '14.285%', alignItems: 'center', marginBottom: 4 }}>
                    {d ? (
                      <Pressable onPress={() => pick(d)} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? colors.primary : 'transparent', borderWidth: now && !sel ? 1.5 : 0, borderColor: colors.primary }}>
                        <Text style={{ fontWeight: sel || now ? '800' : '500', color: sel ? '#fff' : colors.text }}>{d}</Text>
                      </Pressable>
                    ) : <View style={{ width: 40, height: 40 }} />}
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Pressable onPress={() => { onChange(today()); setOpen(false); }} style={{ padding: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Today</Text></Pressable>
              <Pressable onPress={() => setOpen(false)} style={{ padding: 10 }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Close</Text></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
