import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import useBrowseLoc from '../../src/useBrowseLoc';
import CartBar from '../../src/CartBar';
import { colors, radius, shadow, taka } from '../../src/theme';

export default function Offers() {
  const router = useRouter();
  const [foods, setFoods] = useState(null);
  const [error, setError] = useState('');

  const { loc } = useBrowseLoc();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!loc) return;
    setError('');
    api
      .get(`/offers?lat=${loc.lat}&lng=${loc.lng}&radiusKm=50`)
      .then((d) => setFoods(d.foods))
      .catch((e) => {
        setError(e.message);
        setFoods([]);
      });
  }, [loc?.lat, loc?.lng, tick]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 60, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>Offers</Text>
        <Text style={{ color: colors.muted }}>Discounted dishes near you</Text>
      </View>
      {foods === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={foods}
          numColumns={2}
          keyExtractor={(f) => f._id}
          contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 100 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Text style={{ textAlign: 'center', color: error ? colors.danger : colors.muted }}>{error || 'No offers right now. Check back soon!'}</Text>
              {error ? (
                <Pressable onPress={() => { setFoods(null); setTick((t) => t + 1); }} style={{ marginTop: 14, height: 44, paddingHorizontal: 22, borderRadius: radius.md, backgroundColor: colors.primary, justifyContent: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text>
                </Pressable>
              ) : null}
            </View>
          }
          renderItem={({ item: f }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: f.restaurant._id, food: f._id } })}
              style={[{ flex: 1, margin: 6, backgroundColor: '#fff', borderRadius: radius.md, overflow: 'hidden' }, shadow]}
            >
              {f.image ? (
                <Image source={{ uri: f.image }} style={{ height: 110, width: '100%' }} />
              ) : (
                <View style={{ height: 110, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="fast-food" size={32} color={colors.primary} />
                </View>
              )}
              <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: colors.primary, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{f.percentOff}% OFF</Text>
              </View>
              <View style={{ padding: 10 }}>
                <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{f.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{f.restaurant.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{taka(f.discountPrice)}</Text>
                  <Text style={{ marginLeft: 6, color: colors.muted, textDecorationLine: 'line-through', fontSize: 12 }}>{taka(f.price)}</Text>
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
      <CartBar />
    </View>
  );
}
