import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, shadow } from './theme';

export function Button({ title, onPress, loading, disabled, variant = 'solid', style, small }) {
  const off = disabled || loading;
  const outline = variant === 'outline';
  const danger = variant === 'danger';
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        s.btn,
        small && { height: 44, borderRadius: radius.sm },
        outline && s.btnOutline,
        danger && { backgroundColor: '#fff', borderWidth: 2, borderColor: colors.danger },
        !outline && !danger && { backgroundColor: off ? '#E3B58C' : colors.primary },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={outline || danger ? colors.primary : '#fff'} />
      ) : (
        <Text style={[s.btnText, outline && { color: colors.primary }, danger && { color: colors.danger }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Input({ label, style, ...props }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={colors.muted} style={[s.input, style]} {...props} />
    </View>
  );
}

export function ErrorText({ children }) {
  return children ? <Text style={{ color: colors.danger, marginBottom: 10 }}>{children}</Text> : null;
}

export function Card({ children, style }) {
  return <View style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 16, marginBottom: 12 }, shadow, style]}>{children}</View>;
}

export function Pill({ text, color = colors.primary, bg = colors.primarySoft }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontWeight: '700', fontSize: 12 }}>{text}</Text>
    </View>
  );
}

// Tab-like filter row. items: [{key,label,count}]
export function Segment({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.field, borderRadius: 999, padding: 4, marginBottom: 14 }}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(it.key)} style={{ flex: 1, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? '#fff' : 'transparent', alignItems: 'center' }}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: on ? colors.primary : colors.muted }}>
              {it.label}
              {it.count ? ` (${it.count})` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Empty({ icon = '🍽️', text }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60 }}>
      <Text style={{ fontSize: 40 }}>{icon}</Text>
      <Text style={{ color: colors.muted, marginTop: 10, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

// Banner shown while a loud alert is ringing.
export function RingBanner({ text, onSilence, silenced }) {
  return (
    <View style={{ backgroundColor: silenced ? colors.field : colors.brand, borderRadius: radius.md, padding: 14, marginBottom: 14, flexDirection: 'row', alignItems: 'center' }}>
      <Text style={{ flex: 1, color: silenced ? colors.text : '#fff', fontWeight: '800' }}>{silenced ? '🔕 ' : '🔔 '}{text}</Text>
      {!silenced && (
        <Pressable onPress={onSilence} style={{ backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text style={{ color: colors.brand, fontWeight: '800' }}>Silence</Text>
        </Pressable>
      )}
    </View>
  );
}

export const when = (d) => {
  const x = new Date(d);
  return x.toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const s = StyleSheet.create({
  btn: { height: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnOutline: { borderWidth: 2, borderColor: colors.primary, backgroundColor: '#fff' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, color: colors.muted, marginBottom: 6, fontWeight: '600' },
  input: { height: 56, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 16, fontSize: 16, color: colors.text },
});

// Horizontal scrolling filter pills. items: [[key,label]]
export function Chips({ items, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 6 }}>
      {items.map(([k, l]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: on ? colors.primary : '#fff', shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
            <Text style={{ fontWeight: on ? '800' : '600', fontSize: 14, color: on ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
