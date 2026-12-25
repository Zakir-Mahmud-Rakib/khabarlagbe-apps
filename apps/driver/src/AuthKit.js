import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// Shared look for every sign-in and create-account screen: logo on top, role tag, big title, icon fields, big button.
export function AuthScreen({ tag, title, sub, children, top, small }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {top}
        <View style={{ alignItems: 'center', marginBottom: small ? 16 : 24 }}>
          <Image source={require('../assets/logo.png')} style={{ width: small ? 160 : 200, height: small ? 42 : 53 }} resizeMode="contain" />
        </View>
        {tag ? (
          <View style={{ alignSelf: 'flex-start', backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 16 }}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>{tag}</Text>
          </View>
        ) : null}
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{title}</Text>
        {sub ? <Text style={{ fontSize: 15, color: colors.muted, marginTop: 8, marginBottom: 24, lineHeight: 21 }}>{sub}</Text> : <View style={{ height: 24 }} />}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function AuthField({ label, icon, password, style, ...props }) {
  const [hide, setHide] = useState(!!password);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.muted, marginBottom: 8 }}>{label}</Text>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1.5, borderColor: focus ? colors.primary : colors.border, paddingHorizontal: 16 }}>
        <Ionicons name={icon} size={20} color={focus ? colors.primary : colors.muted} />
        <TextInput
          placeholderTextColor="#9A8F86"
          style={[{ flex: 1, fontSize: 15, color: colors.text, height: 56 }, style]}
          secureTextEntry={hide}
          autoCapitalize={password ? 'none' : props.autoCapitalize}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          {...props}
        />
        {password ? (
          <Pressable onPress={() => setHide((v) => !v)} hitSlop={12} accessibilityLabel={hide ? 'Show password' : 'Hide password'}>
            <Ionicons name={hide ? 'eye-outline' : 'eye-off-outline'} size={22} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function AuthButton({ title, onPress, loading, disabled }) {
  const off = loading || disabled;
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      style={({ pressed }) => ({ height: 56, borderRadius: 16, backgroundColor: off ? colors.disabled || colors.primary : colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 8, opacity: pressed ? 0.85 : 1, shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 })}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{title}</Text>}
    </Pressable>
  );
}

export const AuthError = ({ children }) => (children ? <Text style={{ color: colors.danger, fontSize: 13, marginBottom: 8, lineHeight: 18 }}>{children}</Text> : null);
export const AuthLink = ({ title, onPress }) => (
  <Pressable onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', marginTop: 16 }}>
    <Text style={{ textAlign: 'center', color: colors.primary, fontWeight: '700', fontSize: 15 }}>{title}</Text>
  </Pressable>
);
export const AuthNote = ({ children }) => <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 13, marginTop: 8, lineHeight: 19 }}>{children}</Text>;
