import React from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, gradient, radius, shadow } from './theme';

export function Button({ title, onPress, loading, disabled, variant = 'solid', style }) {
  const off = disabled || loading;
  const outline = variant === 'outline';
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        s.btn,
        outline ? s.btnOutline : { backgroundColor: off ? colors.disabled : colors.primary },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? colors.primary : '#fff'} />
      ) : (
        <Text style={[s.btnText, outline && { color: colors.primary }]}>{title}</Text>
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

export function Center({ children }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>{children}</View>;
}

export function ErrorText({ children }) {
  return children ? <Text style={{ color: colors.danger, marginBottom: 10 }}>{children}</Text> : null;
}

const styles = () => ({
  btn: { height: 52, shadowColor: colors.shade, shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnOutline: { shadowOpacity: 0, elevation: 0, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#fff' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, color: colors.muted, marginBottom: 6, fontWeight: '600' },
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.field,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
  },
});
const s = new Proxy({}, { get: (_, k) => styles()[k] });

// "Sponsored" label for boosted restaurants and dishes (always shown, so customers can trust the list).
export function Sponsored({ style }) {
  return (
    <View
      style={[
        { position: 'absolute', top: 8, left: 8, backgroundColor: '#fff', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
        style,
      ]}
    >
      <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800' }}>Sponsored</Text>
    </View>
  );
}

// Gradient header used by login / sign up: back button, title, subtitle. Cards overlap it by 32px.
export function AuthHeader({ title, subtitle, onBack, logo }) {
  return (
    <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: 56, paddingHorizontal: 24, paddingBottom: 56, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: -60, top: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.12)' }} />
      {onBack ? (
        <Pressable onPress={onBack} accessibilityLabel="Back" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
      ) : null}
      {logo}
      <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', textAlign: logo ? 'center' : 'left' }}>{title}</Text>
      {subtitle ? <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 14, marginTop: 4, textAlign: logo ? 'center' : 'left' }}>{subtitle}</Text> : null}
    </LinearGradient>
  );
}

// White card that overlaps the gradient header.
export function AuthCard({ children, style }) {
  return <View style={[{ backgroundColor: '#fff', borderRadius: radius.lg, padding: 20, marginHorizontal: 20, marginTop: -32 }, shadow, style]}>{children}</View>;
}

// Password box with a Show / Hide toggle.
export function PasswordInput({ label, value, onChangeText, placeholder }) {
  const [show, setShow] = React.useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} secureTextEntry={!show} style={[s.input, { paddingRight: 64 }]} />
        <Pressable onPress={() => setShow(!show)} hitSlop={10} style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>{show ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
