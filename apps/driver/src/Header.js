import { Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './store';
import { useDrive } from './ride';
import { useLang, useT } from './i18n';
import { colors } from './theme';

// Top bar on every tab: photo, name with vehicle, language chip. The GO button lives on Home.
export default function Header() {
  const t = useT();
  const user = useAuth((s) => s.user);
  const { online, profile } = useDrive();
  const { lang, setLang } = useLang();
  const vt = profile?.driver?.vehicleType;
  const vname = vt?.nameBn && lang === 'bn' ? vt.nameBn : vt?.name;
  return (
    <View style={{ backgroundColor: colors.primary, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center' }}>
      <Pressable onPress={() => router.push('/profile')} accessibilityLabel={t('account')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#F7F4ED', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {user?.avatar ? <Image source={{ uri: user.avatar }} style={{ width: 44, height: 44 }} /> : <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 18 }}>{(user?.name || 'D').trim().charAt(0).toUpperCase()}</Text>}
      </Pressable>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }} numberOfLines={1}>{user?.name}</Text>
        <Text style={{ color: online ? '#9FE0B8' : '#B5D3DB', fontSize: 12, fontWeight: '700' }} numberOfLines={1}>{online ? t('online') : t('offline')}{vname ? ` · ${vname}` : ''}</Text>
      </View>
      <Pressable onPress={() => setLang(lang === 'bn' ? 'en' : 'bn')} accessibilityLabel={t('language')} style={{ height: 40, minWidth: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#1B4652', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 }}>
        <Ionicons name="language" size={18} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{t('langOther')}</Text>
      </Pressable>
    </View>
  );
}
