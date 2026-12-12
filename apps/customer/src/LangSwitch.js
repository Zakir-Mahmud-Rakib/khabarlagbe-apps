import { Pressable, Text, View } from 'react-native';
import { useLang } from './i18n';
import { colors } from './theme';

// Two pills: বাংলা | English
export default function LangSwitch({ style }) {
  const { lang, setLang } = useLang();
  const Pill = ({ id, label }) => (
    <Pressable
      onPress={() => setLang(id)}
      accessibilityRole="button"
      accessibilityState={{ selected: lang === id }}
      style={{ minHeight: 44, minWidth: 88, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: lang === id ? colors.primary : '#fff', borderWidth: 1, borderColor: lang === id ? colors.primary : colors.border }}
    >
      <Text style={{ fontWeight: '800', color: lang === id ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={[{ flexDirection: 'row', gap: 10 }, style]}>
      <Pill id="bn" label="বাংলা" />
      <Pill id="en" label="English" />
    </View>
  );
}
