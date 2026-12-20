import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './store';
import { useDrive } from './ride';
import { useLang, useT } from './i18n';
import { grad } from './theme';

// Top bar on every tab: avatar, big Online switch, language chip.
export default function Header() {
  const t = useT();
  const user = useAuth((s) => s.user);
  const { online, active, setOnline, profile } = useDrive();
  const { lang, setLang } = useLang();
  const kyc = profile?.driver?.kyc?.status || 'none';
  const toggle = async () => {
    if (!online && kyc !== 'approved') {
      Alert.alert(t('offline'), t('needApproval'), [{ text: t('cancel') || 'OK', style: 'cancel' }, { text: t('documents') || 'Documents', onPress: () => router.push('/documents') }]);
      return;
    }
    try { await setOnline(!online); } catch (e) { Alert.alert(t('couldNotUpdate'), e.message); }
  };
  return (
    <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: 44, paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#E3F1F6', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#12305A', fontWeight: '800', fontSize: 18 }}>{(user?.name || 'D').trim().charAt(0).toUpperCase()}</Text>
      </View>
      <Pressable
        onPress={toggle}
        disabled={!!active}
        accessibilityRole="switch"
        accessibilityState={{ checked: online }}
        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: online ? '#2E7D4F' : '#0F2A4D', borderRadius: 999, paddingLeft: 20, paddingRight: 5, height: 46, opacity: !online && kyc !== 'approved' ? 0.75 : 1 }}
      >
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16, marginRight: 12 }}>{online ? t('online') : t('offline')}</Text>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={online ? 'checkmark' : 'close'} size={22} color={online ? '#2E7D4F' : '#0F2A4D'} />
        </View>
      </Pressable>
      <Pressable onPress={() => setLang(lang === 'bn' ? 'en' : 'bn')} accessibilityLabel={t('language')} style={{ height: 42, minWidth: 42, paddingHorizontal: 12, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 }}>
        <Ionicons name="language" size={18} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{t('langOther')}</Text>
      </Pressable>
    </LinearGradient>
  );
}
