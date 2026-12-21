import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import Guest from '../../src/Guest';
import RideIcon from '../../src/RideIcon';
import { colors, modes, radius, shadow, taka } from '../../src/theme';
import { useT } from '../../src/i18n';
import { useKind } from '../../src/kind';

const M = modes.ride;
const STATUS = { searching: 'Finding your driver…', accepted: 'Your driver is on the way', arrived: 'Your driver has arrived', ongoing: 'On your trip', completed: 'Completed', cancelled: 'Cancelled', expired: 'No driver found' };

export default function MyRides() {
  useKind('ride');
  const t = useT();
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const [rides, setRides] = useState(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    if (!token) return;
    api.get('/rides/mine').then((d) => setRides(d.rides)).catch((e) => { setError(e.message); setRides([]); });
  }, [token]));
  if (!token) return <Guest icon="car-outline" title={t('My rides')} text={t('Log in to book a ride.')} />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, marginLeft: 4 }}>{t('My rides')}</Text>
      </View>
      {rides === null ? <ActivityIndicator color={M.accent} style={{ marginTop: 40 }} /> : (
        <FlatList
          data={rides}
          keyExtractor={(r) => r._id}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          ListEmptyComponent={<Text style={{ textAlign: 'center', color: error ? colors.danger : colors.muted, marginTop: 40 }}>{error || t('No rides yet')}</Text>}
          renderItem={({ item: r }) => (
            <Pressable onPress={() => router.push(`/ride/${r._id}`)} style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }, shadow]}>
              <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
                <RideIcon name={r.vehicleType?.icon} size={26} color={M.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{r.drop?.address || '—'}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{t(STATUS[r.status] || r.status)} · {new Date(r.createdAt).toLocaleDateString()}</Text>
              </View>
              {r.finalFare ? <Text style={{ fontWeight: '800', color: colors.text }}>{taka(r.finalFare)}</Text> : null}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
