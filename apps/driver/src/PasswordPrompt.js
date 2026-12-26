import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { colors } from './theme';

// Works on Android and iPhone (Alert.prompt only exists on iPhone).
export default function PasswordPrompt({ visible, title, message, action = 'Delete', onCancel, onSubmit }) {
  const [pw, setPw] = useState('');
  useEffect(() => { if (!visible) setPw(''); }, [visible]);
  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 18 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{title}</Text>
          <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 12 }}>{message}</Text>
          <TextInput value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" placeholder="Password" placeholderTextColor="#9aa3a8" style={{ borderWidth: 1, borderColor: '#d9dee1', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text }} />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 18, marginTop: 16 }}>
            <Pressable onPress={onCancel} hitSlop={8}><Text style={{ fontWeight: '800', color: colors.muted, fontSize: 15 }}>Cancel</Text></Pressable>
            <Pressable onPress={() => pw && onSubmit(pw)} hitSlop={8}><Text style={{ fontWeight: '800', color: '#D32F2F', fontSize: 15 }}>{action}</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
