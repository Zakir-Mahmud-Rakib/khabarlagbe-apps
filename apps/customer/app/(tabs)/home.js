import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import useBrowseLoc from '../../src/useBrowseLoc';
import LocationSheet from '../../src/LocationSheet';
import { useAuth } from '../../src/store';
import { getSocket } from '../../src/socket';
import Banners from '../../src/Banners';
import { Sponsored } from '../../src/ui';
import { Chip } from '../../src/AddressForm';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradient, radius, shadow, taka } from '../../src/theme';
import { useT } from '../../src/i18n';
import { isGrocery, unitText } from '../../src/units';

const TILES = [['#FFE3C7', '#F0801A'], ['#FFF0E1', '#BF5600'], ['#E4F1E1', '#2DB36B'], ['#FBE0E6', '#B31942'], ['#E3EEF2', '#3A5FA8']];
const ICONS = [['burger', 'fast-food'], ['biryani', 'restaurant'], ['rice', 'restaurant'], ['bangla', 'restaurant'], ['pizza', 'pizza'], ['chicken', 'nutrition'], ['fish', 'fish'], ['dessert', 'ice-cream'], ['cake', 'ice-cream'], ['drink', 'cafe'], ['juice', 'cafe'], ['coffee', 'cafe'], ['tea', 'cafe'], ['salad', 'leaf'], ['health', 'leaf']];
const iconFor = (n) => (ICONS.find(([k]) => n.toLowerCase().includes(k)) || [0, 'restaurant'])[1];

function CategoryTile({ name, i, on, onPress }) {
  const t = useT();
  const [bg, fg] = TILES[i % TILES.length];
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', marginRight: 16, width: 64 }}>
      <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 2 : 0, borderColor: colors.primary }}>
        <Ionicons name={name ? iconFor(name) : 'apps'} size={28} color={fg} />
      </View>
      <Text style={{ marginTop: 6, fontSize: 12, fontWeight: on ? '800' : '700', color: on ? colors.primary : colors.text }} numberOfLines={1}>{name || t('All')}</Text>
    </Pressable>
  );
}

// Shown in the ad slot while no paid banners are running.
function HeroCard({ name, onPress }) {
  const t = useT();
  return (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginHorizontal: 16, borderRadius: radius.md, padding: 20, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.14)' }} />
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={{ color: '#FFD9A8', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>{t('NEAR YOU')}</Text>
        <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 4, lineHeight: 26 }}>{name ? t('Hungry, {name}?', { name }) : t('What are you craving today?')}</Text>
        <Pressable onPress={onPress} style={{ alignSelf: 'flex-start', marginTop: 12, height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: '#fff', justifyContent: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>{t('Order now')}</Text>
        </Pressable>
      </View>
      <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 62, height: 62, borderRadius: 16 }} />
      </View>
    </LinearGradient>
  );
}

function RestaurantCard({ r, onPress }) {
  const t = useT();
  return (
    <Pressable onPress={onPress} style={[{ backgroundColor: '#fff', borderRadius: radius.lg, marginBottom: 16, overflow: 'hidden', marginHorizontal: 16 }, shadow]}>
      {r.cover ? (
        <Image source={{ uri: r.cover }} style={{ height: 140, width: '100%' }} />
      ) : (
        <View style={{ height: 110, backgroundColor: '#FFD9B0', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="restaurant" size={40} color={colors.primary} />
        </View>
      )}
      {r.sponsored && <Sponsored />}
      <View style={{ padding: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, flex: 1 }} numberOfLines={1}>
            {r.name}
          </Text>
          {!r.isOpen && <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12 }}>{t('CLOSED')}</Text>}
        </View>
        <Text style={{ color: colors.muted, marginTop: 3 }} numberOfLines={1}>
          {(r.cuisines || []).join(' · ') || r.address}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Ionicons name="star" size={14} color="#F5A623" />
          <Text style={{ marginLeft: 4, fontWeight: '700', color: colors.text }}>{r.ratingCount ? r.rating.toFixed(1) : t('New')}</Text>
          <Ionicons name="time-outline" size={14} color={colors.muted} style={{ marginLeft: 14 }} />
          <Text style={{ marginLeft: 4, color: colors.muted }}>{t('{n} min', { n: r.avgPrepMinutes })}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function DishCard({ f, onPress }) {
  return (
    <Pressable onPress={onPress} style={[{ width: 156, backgroundColor: '#fff', borderRadius: radius.md, marginRight: 12, overflow: 'hidden' }, shadow]}>
      {f.image ? (
        <Image source={{ uri: f.image }} style={{ height: 100, width: '100%' }} />
      ) : (
        <View style={{ height: 100, backgroundColor: '#FFE3C7', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="fast-food" size={40} color={colors.accent} />
        </View>
      )}
      {f.sponsored && <Sponsored />}
      <View style={{ padding: 10 }}>
        <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{f.name}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{f.restaurant.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <Text style={{ fontWeight: '800', color: colors.primary, fontSize: 15 }}>{taka(f.discountPrice ?? f.price)}{isGrocery(f) ? <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '600' }}> / {unitText(f)}</Text> : null}</Text>
          {f.discountPrice != null && f.discountPrice < f.price ? (
            <Text style={{ marginLeft: 6, color: colors.muted, textDecorationLine: 'line-through', fontSize: 12 }}>{taka(f.price)}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function Home() {
  const t = useT();
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const [unread, setUnread] = useState(0);
  const loadUnread = useCallback(async () => {
    if (!token) return setUnread(0);
    try {
      const d = await api.get('/notifications/unread');
      setUnread(d.unread || 0);
    } catch {}
  }, [token]);
  useFocusEffect(useCallback(() => { loadUnread(); }, [loadUnread]));
  useEffect(() => {
    const socket = token ? getSocket() : null;
    if (!socket) return;
    const on = () => setUnread((n) => n + 1);
    socket.on('notification:new', on);
    return () => socket.off('notification:new', on);
  }, [token]);
  const { loc, useGpsNow } = useBrowseLoc();
  const [sheet, setSheet] = useState(false);
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [cuisine, setCuisine] = useState('');
  const [sort, setSort] = useState('nearest');
  const [openNow, setOpenNow] = useState(false);
  const [mode, setMode] = useState('food'); // 'food' | 'grocery'
  const grocery = mode === 'grocery';
  const timer = useRef();

  const load = useCallback(async () => {
    if (!loc) return;
    setError('');
    try {
      const params = new URLSearchParams({ lat: loc.lat, lng: loc.lng, radiusKm: 50 });
      if (q.trim()) params.set('q', q.trim());
      if (cuisine) params.set('cuisine', cuisine);
      if (sort !== 'nearest') params.set('sort', sort);
      if (openNow) params.set('openNow', '1');
      if (grocery) params.set('kind', 'grocery');
      setData(await api.get('/home?' + params));
    } catch (e) {
      setError(e.message);
      setData((p) => p || { banners: [], restaurants: [], foods: [] });
    }
  }, [loc?.lat, loc?.lng, q, cuisine, sort, openNow, mode]);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(load, q ? 400 : 0); // debounce search
    return () => clearTimeout(timer.current);
  }, [load]);

  const openRestaurant = (id, food) => router.push({ pathname: '/restaurant/[id]', params: { id, ...(food ? { food } : {}) } });

  const TopBar = (
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: 52, paddingHorizontal: 16, paddingBottom: 4, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginBottom: 4 }}>{t('Deliver to')}</Text>
        <Pressable onPress={() => setSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <Ionicons name="location" size={18} color="#fff" />
          <Text style={{ fontWeight: '800', fontSize: 16, marginLeft: 4, flex: 1, color: '#fff' }} numberOfLines={1}>
            {loc?.label || t('Finding you…')}
          </Text>
          <Ionicons name="chevron-down" size={18} color="#fff" />
        </Pressable>
        </View>
        <Pressable
          onPress={() => router.push('/notifications')}
          accessibilityLabel={unread > 0 ? t('Notifications, {n} unread', { n: unread }) : t('Notifications')}
          style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}
        >
          <Ionicons name={unread > 0 ? 'notifications' : 'notifications-outline'} size={25} color={colors.accent} />
          {unread > 0 && (
            <View style={{ position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#D2531F' }}>
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          )}
        </Pressable>
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 18, padding: 4, marginBottom: 12 }}>
          {[['food', 'Food', 'fast-food'], ['grocery', 'Grocery', 'basket'], ['ride', 'Ride', 'car-sport']].map(([k, label, ic]) => (
            <Pressable key={k} onPress={() => { if (k === 'ride') return router.push('/ride'); setMode(k); setCuisine(''); setData(null); }} style={{ flex: 1, height: 38, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: mode === k ? '#fff' : 'transparent' }}>
              <Ionicons name={ic} size={16} color={mode === k ? colors.primary : '#fff'} />
              <Text style={{ marginLeft: 6, fontWeight: '800', color: mode === k ? colors.primary : '#fff' }}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 16, height: 52, shadowColor: '#A05010', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2, marginBottom: 16 }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={grocery ? t('Search groceries or stores') : t('Search dishes, restaurants or cuisines')}
            placeholderTextColor={colors.muted}
            style={{ flex: 1, marginLeft: 8, fontSize: 15, color: colors.text }}
            returnKeyType="search"
          />
          {q ? (
            <Pressable onPress={() => setQ('')}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>
  );

  const Header = (
    <View style={{ paddingTop: 16 }}>
      {data?.farAway ? (
        <View style={{ marginHorizontal: 16, marginBottom: 10, backgroundColor: colors.primarySoft, padding: 12, borderRadius: radius.sm }}>
          <Text style={{ color: '#8A4A00', fontWeight: '600' }}>{t('No restaurants within 50 km of your location yet. Showing restaurants from other areas, nearest first.')}</Text>
        </View>
      ) : null}
      {data && (data.banners.length ? <Banners banners={data.banners} /> : !q && !cuisine ? <HeroCard name={user?.name?.trim().split(' ')[0]} onPress={() => router.push('/offers')} /> : null)}

      {data && (data.cuisines?.length > 0 || cuisine) ? (
        <FlatList
          data={[{ name: '' }, ...data.cuisines]}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(c) => c.name || 'all'}
          style={{ marginTop: 20 }}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item, index }) => (
            <CategoryTile name={item.name} i={index} on={cuisine === item.name} onPress={() => setCuisine(cuisine === item.name ? '' : item.name)} />
          )}
        />
      ) : null}

      {data?.foods.length > 0 && (
        <View style={{ marginTop: 18, paddingTop: 14, paddingBottom: 12, backgroundColor: '#FFE9D2', borderRadius: 28 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginHorizontal: 16, marginBottom: 10 }}>{grocery ? (q || cuisine ? t('Products') : t('Popular products')) : q || cuisine ? t('Dishes') : t('Popular dishes')}</Text>
          <FlatList
            data={data.foods}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(f) => f._id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 6 }}
            renderItem={({ item }) => <DishCard f={item} onPress={() => openRestaurant(item.restaurant._id, item._id)} />}
          />
        </View>
      )}

      {(data?.restaurants.length > 0 || cuisine || openNow) && (
        <View style={{ marginHorizontal: 16, marginTop: 16, marginBottom: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 8 }}>{cuisine ? t('{c} restaurants', { c: cuisine }) : grocery ? t('Grocery stores') : t('Restaurants')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Chip title={t('Open now')} on={openNow} onPress={() => setOpenNow(!openNow)} />
            {[['nearest', 'Nearest'], ['rating', 'Top rated'], ['fastest', 'Fastest']].map(([k, lb]) => (
              <Chip key={k} title={t(lb)} on={sort === k} onPress={() => setSort(k)} />
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {TopBar}
      {data === null ? (
        <>
          {Header}
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        </>
      ) : (
        <FlatList
          data={data.restaurants}
          keyExtractor={(r) => r._id}
          ListHeaderComponent={Header}
          contentContainerStyle={{ paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.primary}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          renderItem={({ item }) => <RestaurantCard r={item} onPress={() => openRestaurant(item._id)} />}
          ListEmptyComponent={
            data.foods.length === 0 ? (
              <Text style={{ textAlign: 'center', color: error ? colors.danger : colors.muted, marginTop: 30 }}>
                {error || (q || cuisine || openNow ? t('Nothing matches your search or filters') : grocery ? t('No grocery stores found near you yet') : t('No restaurants found near you yet'))}
              </Text>
            ) : null
          }
        />
      )}
      <LocationSheet visible={sheet} onClose={() => setSheet(false)} loc={loc} useGpsNow={useGpsNow} />
    </View>
  );
}
