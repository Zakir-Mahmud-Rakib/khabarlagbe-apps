import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import useBrowseLoc from '../../src/useBrowseLoc';
import LocationSheet from '../../src/LocationSheet';
import { useAuth, useMode, useEnabled, enabledList } from '../../src/store';
import * as SecureStore from 'expo-secure-store';
import RideIcon, { DEFAULT_TYPES, seatLabel } from '../../src/RideIcon';
import { getSocket } from '../../src/socket';
import Banners from '../../src/Banners';
import { Sponsored } from '../../src/ui';
import { Chip } from '../../src/AddressForm';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradient, modes, radius, shadow, taka } from '../../src/theme';
import { useT, useLang } from '../../src/i18n';
import { isGrocery, unitText } from '../../src/units';
import MedicineHome from '../../src/MedicineHome';
import { useKind } from '../../src/kind';

const TILES = [['#FFE3C7', '#F0801A'], ['#FFF0E1', '#BF5600'], ['#E4F1E1', '#2DB36B'], ['#FBE0E6', '#B31942'], ['#E3EEF2', '#3A5FA8']];
const ICONS = [['burger', 'fast-food'], ['biryani', 'restaurant'], ['rice', 'restaurant'], ['bangla', 'restaurant'], ['pizza', 'pizza'], ['chicken', 'nutrition'], ['fish', 'fish'], ['dessert', 'ice-cream'], ['cake', 'ice-cream'], ['drink', 'cafe'], ['juice', 'cafe'], ['coffee', 'cafe'], ['tea', 'cafe'], ['salad', 'leaf'], ['health', 'leaf']];
const GROCERY_ICONS = [['rice', 'nutrition'], ['chal', 'nutrition'], ['veg', 'leaf'], ['sobji', 'leaf'], ['milk', 'water'], ['egg', 'egg'], ['dim', 'egg'], ['fish', 'fish'], ['meat', 'restaurant'], ['mach', 'fish'], ['oil', 'water'], ['spice', 'flame'], ['snack', 'ice-cream'], ['grocer', 'basket'], ['fruit', 'nutrition']];
const iconFor = (n) => (ICONS.concat(GROCERY_ICONS).find(([k]) => n.toLowerCase().includes(k)) || [0, 'restaurant'])[1];

function CategoryTile({ name, meta, i, on, onPress, accent, bn }) {
  const t = useT();
  const [bg, fg] = TILES[i % TILES.length];
  const label = !name ? t('All') : bn && meta?.nameBn ? meta.nameBn : name;
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', width: '25%', marginBottom: 14 }}>
      <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: meta?.icon ? colors.primarySoft : bg, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 2 : 0, borderColor: accent }}>
        {meta?.icon ? <Text style={{ fontSize: 28 }}>{meta.icon}</Text> : <Ionicons name={name ? iconFor(name) : 'apps'} size={28} color={fg} />}
      </View>
      <Text style={{ marginTop: 6, fontSize: 12, fontWeight: on ? '800' : '700', color: on ? accent : colors.text, textAlign: 'center' }} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

// Shown in the ad slot while no paid banners are running.
function HeroCard({ name, onPress, grocery }) {
  const t = useT();
  return (
    <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginHorizontal: 16, borderRadius: radius.md, padding: 20, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.14)' }} />
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>{t('NEAR YOU')}</Text>
        <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 4, lineHeight: 26 }}>{grocery ? t('What do you need today?') : name ? t('Hungry, {name}?', { name }) : t('What are you craving today?')}</Text>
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
          {!r.isOpen && <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12 }}>{t('CLOSED')} <Text style={{ color: '#8A5A00' }}>· {t('Order for later')}</Text></Text>}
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
  useKind();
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
  const [sub, setSub] = useState('');
  const [catMeta, setCatMeta] = useState([]);
  const [allCats, setAllCats] = useState(false);
  const [subSheet, setSubSheet] = useState(null);
  const [sort, setSort] = useState('nearest');
  const [openNow, setOpenNow] = useState(false);
  const mode = useMode((s) => s.mode); // 'food' | 'grocery' | 'ride'
  const setMode = useMode((s) => s.setMode);
  const enabled = useEnabled((s) => s.enabled);
  const loadEnabled = useEnabled((s) => s.load);
  const avail = enabledList(enabled);
  useFocusEffect(useCallback(() => { loadEnabled(); }, []));
  // The open section was switched off: move to the first one that is still on.
  useEffect(() => {
    if (!avail.includes(mode)) { setMode(avail[0]); setCuisine(''); setQ(''); setOpenNow(false); setSort('nearest'); setData(null); }
  }, [avail.join(','), mode]);
  const ride = mode === 'ride';
  const grocery = mode === 'grocery';
  const medicine = mode === 'medicine';
  const M = modes[mode];
  const lang = useLang((s) => s.lang);
  const [types, setTypes] = useState(DEFAULT_TYPES);
  const [recent, setRecent] = useState([]);
  // One filter chip at a time: open now / nearest / top rated / fastest.
  const chip = openNow ? 'open' : sort;
  const pickChip = (k) => { if (k === 'open') { setOpenNow(true); setSort('nearest'); } else { setOpenNow(false); setSort(k); } };
  const timer = useRef();

  useFocusEffect(useCallback(() => {
    if (!ride) return;
    (async () => {
      try { const v = await SecureStore.getItemAsync('ride_recent'); setRecent(v ? JSON.parse(v) : []); } catch {}
      if (token) { try { const c = await api.get('/rides/config'); if (c.vehicleTypes?.length) setTypes(c.vehicleTypes); } catch {} }
    })();
  }, [ride, token]));

  const load = useCallback(async () => {
    if (!loc || ride || medicine) return;
    setError('');
    try {
      const params = new URLSearchParams({ lat: loc.lat, lng: loc.lng, radiusKm: 50 });
      if (q.trim()) params.set('q', q.trim());
      if (cuisine) params.set('cuisine', cuisine);
      if (cuisine && sub && grocery) params.set('sub', sub);
      if (sort !== 'nearest') params.set('sort', sort);
      if (openNow) params.set('openNow', '1');
      if (grocery) params.set('kind', 'grocery');
      setData(await api.get('/home?' + params));
    } catch (e) {
      setError(e.message);
      setData((p) => p || { banners: [], restaurants: [], foods: [] });
    }
  }, [loc?.lat, loc?.lng, q, cuisine, sub, sort, openNow, mode]);

  // admin-managed category list: icons, Bangla names, order, sub-categories
  useEffect(() => {
    if (ride || medicine) return;
    api.get(`/categories?scope=${grocery ? 'product' : 'shop'}&kind=${grocery ? 'grocery' : 'restaurant'}`).then((d) => setCatMeta(d.categories || [])).catch(() => {});
    setAllCats(false);
  }, [mode]);
  const metaOf = (n) => catMeta.find((c) => c.name.toLowerCase() === String(n).toLowerCase());
  const pickCat = (name) => {
    if (cuisine === name) { setCuisine(''); setSub(''); return; }
    const m = metaOf(name);
    setSub('');
    if (grocery && m?.subs?.length) setSubSheet(m);
    setCuisine(name);
  };

  const openRide = (vt) => router.push(vt ? { pathname: '/ride', params: { vt: String(vt) } } : '/ride');

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(load, q ? 400 : 0); // debounce search
    return () => clearTimeout(timer.current);
  }, [load]);

  const openRestaurant = (id, food) => router.push({ pathname: '/restaurant/[id]', params: { id, ...(food ? { food } : {}) } });

  const TopBar = (
      <LinearGradient colors={M.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: 52, paddingHorizontal: 16, paddingBottom: 4, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginBottom: 4 }}>{ride ? t('Your location') : t('Deliver to')}</Text>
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
          <Ionicons name={unread > 0 ? 'notifications' : 'notifications-outline'} size={25} color={M.accent} />
          {unread > 0 && (
            <View style={{ position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#fff' }}>
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          )}
        </Pressable>
        </View>
        {avail.length > 1 ? <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 18, padding: 4, marginBottom: 12 }}>
          {[['food', 'Food', 'fast-food'], ['grocery', 'Grocery', 'basket'], ['ride', 'Ride', 'car-sport'], ['medicine', 'Medicine', 'medkit']].filter(([k]) => avail.includes(k)).map(([k, label, ic]) => (
            <Pressable key={k} onPress={() => { if (k === mode) return; setMode(k); setCuisine(''); setSub(''); setQ(''); setOpenNow(false); setSort('nearest'); setData(null); }} style={{ flex: 1, height: 38, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: mode === k ? '#fff' : 'transparent' }}>
              <Ionicons name={ic} size={16} color={mode === k ? M.accent : '#fff'} />
              <Text style={{ marginLeft: 6, fontWeight: '800', color: mode === k ? M.accent : '#fff' }}>{t(label)}</Text>
            </Pressable>
          ))}
        </View> : null}
        {medicine ? <View style={{ height: 4 }} /> : <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 16, height: 52, shadowColor: M.accent, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2, marginBottom: 16 }}>
          <Ionicons name={ride ? 'navigate' : 'search'} size={18} color={ride ? M.accent : colors.muted} />
          {ride ? (
            <Pressable onPress={() => openRide()} style={{ flex: 1, marginLeft: 8, height: 52, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.muted }}>{t('Where to?')}</Text>
            </Pressable>
          ) : null}
          {ride ? null : <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={grocery ? t('Search groceries or stores') : t('Search dishes, restaurants or cuisines')}
            placeholderTextColor={colors.muted}
            style={{ flex: 1, marginLeft: 8, fontSize: 15, color: colors.text }}
            returnKeyType="search"
          />}
          {q && !ride ? (
            <Pressable onPress={() => setQ('')}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>}
      </LinearGradient>
  );

  const Header = (
    <View style={{ paddingTop: 16 }}>
      {data?.farAway ? (
        <View style={{ marginHorizontal: 16, marginBottom: 10, backgroundColor: colors.primarySoft, padding: 12, borderRadius: radius.sm }}>
          <Text style={{ color: '#8A4A00', fontWeight: '600' }}>{grocery ? t('No grocery stores within 50 km of your location yet. Showing stores from other areas, nearest first.') : t('No restaurants within 50 km of your location yet. Showing restaurants from other areas, nearest first.')}</Text>
        </View>
      ) : null}
      {data && (data.banners.length ? <Banners banners={data.banners} /> : !q && !cuisine ? <HeroCard grocery={grocery} name={user?.name?.trim().split(' ')[0]} onPress={() => router.push('/offers')} /> : null)}

      {data && (data.cuisines?.length > 0 || cuisine) ? (() => {
        const list = [...data.cuisines].sort((x, y) => {
          const ix = catMeta.findIndex((c) => c.name.toLowerCase() === x.name.toLowerCase());
          const iy = catMeta.findIndex((c) => c.name.toLowerCase() === y.name.toLowerCase());
          return (ix < 0 ? 999 : ix) - (iy < 0 ? 999 : iy);
        });
        const shownList = allCats ? list : list.slice(0, 8);
        return (
          <View style={{ marginTop: 20, paddingHorizontal: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 4, marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{grocery ? t('Categories') : t('What are you craving?')}</Text>
              {cuisine ? (
                <Pressable onPress={() => { setCuisine(''); setSub(''); }}><Text style={{ color: M.accent, fontWeight: '800' }}>{t('Clear')} ✕</Text></Pressable>
              ) : list.length > 8 ? (
                <Pressable onPress={() => setAllCats(!allCats)}><Text style={{ color: M.accent, fontWeight: '800' }}>{allCats ? t('Show less') : t('See all')} ›</Text></Pressable>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {(cuisine && !list.find((c) => c.name === cuisine) ? [{ name: cuisine }, ...shownList] : shownList).map((item, index) => (
                <CategoryTile key={item.name} accent={M.accent} name={item.name} meta={metaOf(item.name)} bn={lang === 'bn'} i={index} on={cuisine === item.name} onPress={() => pickCat(item.name)} />
              ))}
            </View>
            {grocery && cuisine && sub ? <Text style={{ marginHorizontal: 4, color: colors.muted, fontWeight: '700' }}>{cuisine} › {sub}</Text> : null}
          </View>
        );
      })() : null}

      {data?.foods.length > 0 && (
        <View style={{ marginTop: 18, paddingTop: 14, paddingBottom: 12, backgroundColor: grocery ? M.soft : '#FFE9D2', borderRadius: 28 }}>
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
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 8 }}>{cuisine ? (grocery ? t('{c} shops', { c: cuisine }) : t('{c} restaurants', { c: cuisine })) : grocery ? t('Grocery stores') : t('Restaurants')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {[['open', 'Open now'], ['nearest', 'Nearest'], ['rating', 'Top rated'], ['fastest', 'Fastest']].map(([k, lb]) => (
              <Chip key={k} tint={M.accent} title={t(lb)} on={chip === k} onPress={() => pickChip(k)} />
            ))}
          </View>
        </View>
      )}
    </View>
  );

  const nameOf = (v) => (lang === 'bn' && v.nameBn ? v.nameBn : v.name);
  const RideHome = (
    <ScrollView contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={false}>
      <View style={[{ margin: 16, backgroundColor: '#fff', borderRadius: radius.lg, padding: 16 }, shadow]}>
        <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{t('Drivers set the fare')}</Text>
        {[['create', 'Enter your destination'], ['pricetags', 'See each driver’s fare'], ['checkmark-circle', 'Accept and ride']].map(([ic, tx], i) => (
          <View key={tx} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={ic} size={19} color={M.accent} />
            </View>
            <Text style={{ marginLeft: 12, flex: 1, fontSize: 14, fontWeight: '600', color: colors.text }}>{i + 1}. {t(tx)}</Text>
          </View>
        ))}
      </View>
      <Text style={{ marginHorizontal: 16, fontSize: 18, fontWeight: '800', color: colors.text }}>{t('Choose a vehicle')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, marginTop: 10 }}>
        {types.map((v) => (
          <Pressable key={v._id} onPress={() => openRide(v._id)} style={{ width: '25%', alignItems: 'center', paddingVertical: 8 }}>
            <View style={{ width: 62, height: 62, borderRadius: 20, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
              <RideIcon name={v.icon} size={32} color={M.accent} />
            </View>
            <Text style={{ marginTop: 6, fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center' }} numberOfLines={1}>{nameOf(v)}</Text>
            {v.showSeats === false ? null : <Text style={{ fontSize: 11, color: colors.muted }}>{seatLabel(v, t)}</Text>}
          </Pressable>
        ))}
      </View>
      <Text style={{ marginHorizontal: 16, marginTop: 14, fontSize: 18, fontWeight: '800', color: colors.text }}>{t('Recent places')}</Text>
      {recent.length === 0 ? (
        <Text style={{ marginHorizontal: 16, marginTop: 8, color: colors.muted }}>{t('Places you travel to will show up here.')}</Text>
      ) : recent.slice(0, 4).map((a, i) => (
        <Pressable key={i} onPress={() => router.push({ pathname: '/ride', params: { to: a } })} style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 10, backgroundColor: '#fff', borderRadius: radius.md, padding: 14 }}>
          <Ionicons name="time-outline" size={20} color={M.accent} />
          <Text style={{ marginLeft: 12, flex: 1, fontWeight: '600', color: colors.text }} numberOfLines={1}>{a}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ))}
    </ScrollView>
  );

  if (medicine) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        {TopBar}
        <MedicineHome />
        <LocationSheet visible={sheet} onClose={() => setSheet(false)} loc={loc} useGpsNow={useGpsNow} />
      </View>
    );
  }

  if (ride) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        {TopBar}
        {RideHome}
        <LocationSheet visible={sheet} onClose={() => setSheet(false)} loc={loc} useGpsNow={useGpsNow} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {TopBar}
      {data === null ? (
        <>
          {Header}
          <ActivityIndicator color={M.accent} style={{ marginTop: 40 }} />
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
              tintColor={M.accent}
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
              <View style={{ alignItems: 'center', marginTop: 36, paddingHorizontal: 32 }}>
                <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={grocery ? 'basket-outline' : 'restaurant-outline'} size={38} color={M.accent} />
                </View>
                <Text style={{ textAlign: 'center', fontWeight: '800', fontSize: 16, color: error ? colors.danger : colors.text, marginTop: 14 }}>
                  {error || (q || cuisine || openNow ? t('Nothing matches your search or filters') : grocery ? t('No grocery stores found near you yet') : t('No restaurants found near you yet'))}
                </Text>
                {!error && (q || cuisine || openNow) ? (
                  <Pressable onPress={() => { setQ(''); setCuisine(''); pickChip('nearest'); }} style={{ marginTop: 14, paddingHorizontal: 20, height: 40, borderRadius: 20, backgroundColor: M.accent, justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontWeight: '800' }}>{t('Clear filters')}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null
          }
        />
      )}
      <Modal visible={!!subSheet} transparent animationType="slide" onRequestClose={() => setSubSheet(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }} onPress={() => setSubSheet(null)}>
          <Pressable style={{ backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 28 }} onPress={() => {}}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 24 }}>{subSheet?.icon || '🛒'}</Text></View>
              <View>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{lang === 'bn' && subSheet?.nameBn ? subSheet.nameBn : subSheet?.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{t('{n} sub-categories', { n: subSheet?.subs?.length || 0 })}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[{ name: '', nameBn: '' }, ...(subSheet?.subs || [])].map((x) => (
                <Pressable key={x.name || 'all'} onPress={() => { setSub(x.name); setSubSheet(null); }} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 99, borderWidth: 1, borderColor: M.accent, backgroundColor: sub === x.name ? M.accent : '#fff' }}>
                  <Text style={{ fontWeight: '700', color: sub === x.name ? '#fff' : M.accent }}>{x.name ? (lang === 'bn' && x.nameBn ? x.nameBn : x.name) : t('All')}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      <LocationSheet visible={sheet} onClose={() => setSheet(false)} loc={loc} useGpsNow={useGpsNow} />
    </View>
  );
}
