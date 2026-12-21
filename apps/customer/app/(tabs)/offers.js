import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import useBrowseLoc from '../../src/useBrowseLoc';
import { colors, modes, radius, shadow, taka } from '../../src/theme';
import { useMode } from '../../src/store';
import { useT } from '../../src/i18n';
import { useKind } from '../../src/kind';

const CUTS = [[0, 'All'], [10, '10%+'], [25, '25%+'], [40, '40%+']];

export default function Offers() {
  useKind();
  const router = useRouter();
  const t = useT();
  const mode = useMode((s) => s.mode);
  const grocery = mode === 'grocery';
  const M = grocery ? modes.grocery : modes.food; // Food and Grocery each see only their own offers
  const BANNER = grocery ? ['#1E5A32', '#4F8F3A'] : M.grad;
  const [foods, setFoods] = useState(null);
  const [error, setError] = useState('');
  const [cut, setCut] = useState(0);

  const { loc } = useBrowseLoc();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!loc) return;
    setError('');
    setFoods(null);
    setCut(0);
    api
      .get(`/offers?lat=${loc.lat}&lng=${loc.lng}&radiusKm=50&kind=${grocery ? 'grocery' : 'food'}`)
      .then((d) => setFoods(d.foods))
      .catch((e) => {
        setError(e.message);
        setFoods([]);
      });
  }, [loc?.lat, loc?.lng, tick, grocery]);

  const top = useMemo(() => Math.max(0, ...(foods || []).map((f) => f.percentOff || 0)), [foods]);
  const list = useMemo(() => (foods || []).filter((f) => (f.percentOff || 0) >= cut), [foods, cut]);
  const open = (f) => router.push({ pathname: '/restaurant/[id]', params: { id: f.restaurant._id, food: f._id } });

  const Header = (
    <View>
      <LinearGradient colors={BANNER} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginHorizontal: 6, borderRadius: 24, padding: 20, overflow: 'hidden', marginBottom: 12 }}>
        <View style={{ position: 'absolute', right: -30, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.14)' }} />
        <Text style={{ color: '#fff', opacity: 0.9, fontWeight: '700' }}>{t('Deals near you')}</Text>
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 2 }}>{top ? t('Up to {n}% off', { n: top }) : t('Offers')}</Text>
        <Text style={{ color: '#fff', opacity: 0.9, marginTop: 4 }}>{grocery ? t('Discounted groceries from stores around you') : t('Discounted dishes from restaurants around you')}</Text>
      </LinearGradient>
      {top ? (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 6, marginBottom: 8 }}>
          {CUTS.filter(([c]) => c === 0 || c <= top).map(([c, label]) => {
            const on = cut === c;
            return (
              <Pressable key={c} onPress={() => setCut(c)} style={{ height: 36, paddingHorizontal: 16, borderRadius: 18, justifyContent: 'center', backgroundColor: on ? M.accent : '#fff', borderWidth: 1, borderColor: on ? M.accent : colors.border }}>
                <Text style={{ fontWeight: '700', fontSize: 13, color: on ? '#fff' : colors.text }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ paddingTop: 60, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{grocery ? t('Grocery offers') : t('Offers')}</Text>
      </View>
      {foods === null ? (
        <ActivityIndicator color={M.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          numColumns={2}
          keyExtractor={(f) => f._id}
          ListHeaderComponent={Header}
          contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 30 }}>
              <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={grocery ? 'basket-outline' : 'pricetags-outline'} size={38} color={M.accent} />
              </View>
              <Text style={{ textAlign: 'center', marginTop: 12, fontWeight: '700', color: error ? colors.danger : colors.text }}>{error || (grocery ? t('No grocery offers right now') : t('No offers right now. Check back soon!'))}</Text>
              {error ? (
                <Pressable onPress={() => { setFoods(null); setTick((t) => t + 1); }} style={{ marginTop: 14, height: 44, paddingHorizontal: 22, borderRadius: radius.md, backgroundColor: M.accent, justifyContent: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text>
                </Pressable>
              ) : null}
            </View>
          }
          renderItem={({ item: f }) => (
            <Pressable onPress={() => open(f)} style={[{ flex: 1, margin: 6, backgroundColor: '#fff', borderRadius: radius.md, overflow: 'hidden' }, shadow]}>
              {f.image ? (
                <Image source={{ uri: f.image }} style={{ height: 110, width: '100%' }} />
              ) : (
                <View style={{ height: 110, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={grocery ? 'basket' : 'fast-food'} size={32} color={M.accent} />
                </View>
              )}
              <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: colors.brand, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 }}>
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{f.percentOff}% {t('OFF')}</Text>
              </View>
              <View style={{ padding: 10 }}>
                <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{f.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{f.restaurant.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontWeight: '800', color: colors.text }}>{taka(f.discountPrice)}</Text>
                      <Text style={{ marginLeft: 6, color: colors.muted, textDecorationLine: 'line-through', fontSize: 12 }}>{taka(f.price)}</Text>
                    </View>
                    <Text style={{ color: colors.success, fontSize: 11, fontWeight: '700', marginTop: 1 }}>{t('You save')} {taka(f.price - f.discountPrice)}</Text>
                  </View>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: M.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="add" size={20} color="#fff" />
                  </View>
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
