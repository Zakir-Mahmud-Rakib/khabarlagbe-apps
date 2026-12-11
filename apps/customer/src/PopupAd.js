import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Image, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from './api';
import useBrowseLoc from './useBrowseLoc';
import { colors, gradient } from './theme';


// ---------- Animated popup templates (the admin only fills in photos, the discount and a few words) ----------
const D = 4600; // length of one run, in ms
const S = (sec) => (sec * 1000) / D;
const seg = (t, a, b, out = [0, 1], easing) => t.interpolate({ inputRange: [S(a), S(b)], outputRange: out, extrapolate: 'clamp', ...(easing ? { easing } : {}) });
const up = (t, a, d = 0.5) => ({ opacity: seg(t, a, a + d), transform: [{ translateY: seg(t, a, a + d, [14, 0]) }] });
const MAROON = '#B31942';
const ORANGE = '#F0801A';
const DARK = '#1F1A17';

function useRun(active) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    t.setValue(0);
    const a = Animated.timing(t, { toValue: 1, duration: D, easing: Easing.linear, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [active]);
  return t;
}
function useLoop(active, ms, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    v.setValue(0);
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [active]);
  return v;
}

function Cta({ pulse, bg, color, label = 'Order now', style }) {
  return (
    <Animated.View style={[{ height: 38, paddingHorizontal: 20, borderRadius: 999, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.07, 1] }) }] }, style]}>
      <Text style={{ color, fontWeight: '800', fontSize: 14 }}>{label}</Text>
      <Ionicons name="arrow-forward" size={16} color={color} style={{ marginLeft: 4 }} />
    </Animated.View>
  );
}
const Logo = ({ s, size, ring }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#1d2127', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: ring || 0, borderColor: '#fff' }}>
    {s.restaurantLogo ? <Image source={{ uri: s.restaurantLogo }} style={{ width: size, height: size }} /> : <Ionicons name="flame" size={size * 0.55} color="#EF9F27" />}
  </View>
);

function PlateAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3200);
  const ph = (s.photos || []).filter(Boolean).slice(0, 3);
  const items = ph.length ? ph : [null];
  const slots = items.length === 1 ? [[0.25, 0.27, 0.5]] : items.length === 2 ? [[0.07, 0.25, 0.4], [0.53, 0.3, 0.4]] : [[0.07, 0.22, 0.3], [0.6, 0.25, 0.28], [0.33, 0.47, 0.34]];
  const sq = 44;
  const cols = Math.ceil(w / sq), rows = Math.ceil(H / sq);
  const checks = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((r + c) % 2 === 0) checks.push(<View key={r + '-' + c} style={{ position: 'absolute', left: c * sq, top: r * sq, width: sq, height: sq, backgroundColor: '#F4E4D4' }} />);
  return (
    <View style={{ width: w, height: H, backgroundColor: '#FAF6F1', overflow: 'hidden' }}>
      {checks}
      <Animated.View style={[{ position: 'absolute', right: 12, top: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 999, padding: 3, paddingRight: 12, borderWidth: 0.5, borderColor: '#EFE7DF' }, up(t, 0.1)]}>
        <Logo s={s} size={24} />
        <Text numberOfLines={1} style={{ marginLeft: 6, fontSize: 12, fontWeight: '700', color: DARK, maxWidth: w * 0.42 }}>{s.restaurantName}</Text>
      </Animated.View>
      {items.map((u, i) => {
        const z = w * slots[i][2];
        const st = 0.4 + i * 0.5;
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: w * slots[i][0], top: H * slots[i][1], width: z, height: z, borderRadius: z / 2, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E6D6C6', alignItems: 'center', justifyContent: 'center', opacity: seg(t, st, st + 0.15), transform: [{ translateY: seg(t, st, st + 0.95, [-H, 0], Easing.bounce) }, { rotate: seg(t, st, st + 0.95, ['-40deg', '0deg']) }] }}>
            <View style={{ width: z * 0.76, height: z * 0.76, borderRadius: z * 0.38, overflow: 'hidden', backgroundColor: '#1d2127', alignItems: 'center', justifyContent: 'center' }}>
              {u ? <Image source={{ uri: u }} style={{ width: z * 0.76, height: z * 0.76 }} /> : s.restaurantLogo ? <Image source={{ uri: s.restaurantLogo }} style={{ width: z * 0.76, height: z * 0.76 }} /> : <Ionicons name="restaurant" size={z * 0.3} color="#EF9F27" />}
            </View>
          </Animated.View>
        );
      })}
      {s.discountPct > 0 ? (
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, opacity: seg(t, 2.4, 2.8), transform: [{ translateX: seg(t, 2.4, 3.1, [-110, 0], Easing.out(Easing.back(1.3))) }, { translateY: seg(t, 2.4, 3.1, [-110, 0], Easing.out(Easing.back(1.3))) }] }}>
          <View style={{ position: 'absolute', left: -38, top: 26, width: 150, backgroundColor: MAROON, paddingVertical: 5, alignItems: 'center', transform: [{ rotate: '-45deg' }] }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{s.discountPct}% OFF</Text>
          </View>
        </Animated.View>
      ) : null}
      {s.tagline ? <Animated.Text numberOfLines={1} style={[{ position: 'absolute', left: 16, right: 130, bottom: 22, fontSize: 12, color: '#6B625B', fontWeight: '600' }, up(t, 2.8)]}>{s.tagline}</Animated.Text> : null}
      <Animated.View style={[{ position: 'absolute', right: 12, bottom: 12 }, up(t, 3)]}>
        <Cta pulse={pulse} bg={MAROON} color="#fff" />
      </Animated.View>
    </View>
  );
}

function RiderAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3200);
  const road = useLoop(active, 500);
  const b = [[0.06, 44, 58], [0.2, 36, 80], [0.34, 52, 46], [0.6, 40, 72], [0.76, 50, 54]];
  return (
    <View style={{ width: w, height: H, backgroundColor: '#FFF0E1', overflow: 'hidden' }}>
      <Animated.View style={{ position: 'absolute', right: 40, top: 20, width: 64, height: 64, borderRadius: 32, backgroundColor: ORANGE, opacity: seg(t, 0.1, 0.6), transform: [{ translateY: seg(t, 0.1, 1.3, [80, 0], Easing.out(Easing.cubic)) }] }} />
      {b.map((x, i) => <View key={i} style={{ position: 'absolute', left: w * x[0], bottom: 70, width: x[1], height: x[2] * 1.3, backgroundColor: i % 2 ? '#E2C7AC' : '#EAD5C0' }} />)}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, backgroundColor: DARK, overflow: 'hidden' }}>
        <Animated.View style={{ position: 'absolute', top: 30, left: 0, flexDirection: 'row', transform: [{ translateX: road.interpolate({ inputRange: [0, 1], outputRange: [0, -28] }) }] }}>
          {Array.from({ length: Math.ceil(w / 28) + 2 }).map((_, i) => <View key={i} style={{ width: 14, height: 4, marginRight: 14, backgroundColor: '#fff' }} />)}
        </Animated.View>
      </View>
      <Animated.View style={{ position: 'absolute', left: w * 0.33, bottom: 46, opacity: seg(t, 0.4, 0.6), transform: [{ translateX: seg(t, 0.4, 1.8, [-w, 0], Easing.out(Easing.cubic)) }] }}>
        <MaterialCommunityIcons name="moped" size={92} color={MAROON} />
        <View style={{ position: 'absolute', left: 4, top: -4, width: 32, height: 32, borderRadius: 7, backgroundColor: ORANGE, borderWidth: 2, borderColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {s.restaurantLogo ? <Image source={{ uri: s.restaurantLogo }} style={{ width: 32, height: 32 }} /> : <Ionicons name="flame" size={16} color="#fff" />}
        </View>
      </Animated.View>
      {[[0.2, 98, 60], [0.24, 84, 44]].map((l, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: w * l[0], bottom: l[1], width: l[2], height: 3, backgroundColor: i ? ORANGE : MAROON, opacity: seg(t, 0.9 + i * 0.2, 1.7 + i * 0.2, [1, 0]), transform: [{ scaleX: seg(t, 0.9 + i * 0.2, 1.7 + i * 0.2) }] }} />
      ))}
      <Animated.View style={[{ position: 'absolute', left: 16, top: 16, right: 16 }, up(t, 1.9)]}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '800', color: DARK }}>{s.restaurantName}</Text>
        <Text style={{ fontSize: 12, color: '#6B625B', marginTop: 1 }}>{s.tagline || 'on its way to you'}</Text>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 16, top: 64 }, up(t, 2.2)]}>
        {s.discountPct > 0 ? (
          <Text style={{ fontSize: 40, fontWeight: '800', color: MAROON, lineHeight: 44 }}>{s.discountPct}%<Text style={{ fontSize: 18, color: '#BF5600' }}> OFF today</Text></Text>
        ) : (
          <Text style={{ fontSize: 28, fontWeight: '800', color: MAROON, lineHeight: 32 }}>Hot and fresh</Text>
        )}
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', right: 12, bottom: 16 }, up(t, 2.8)]}>
        <Cta pulse={pulse} bg={ORANGE} color="#fff" />
      </Animated.View>
    </View>
  );
}

const SPARKS = [[-90, -58, '#FAC775'], [96, -64, '#fff'], [-110, 44, ORANGE], [112, 50, '#FAC775'], [0, -84, '#fff'], [60, 70, ORANGE]];
function SpinAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3600);
  const pct = String(Math.max(1, Math.min(100, Math.round(s.discountPct || 0))));
  const reels = [...pct.split(''), '%'];
  const RW = Math.min(62, (w - 150) / reels.length);
  const RH = 78;
  const fill = (fin, k) => (fin === '%' ? ['*', '#', '$', '&'] : ['7', '4', '9', '1'].map((x, i) => (x === fin ? '8' : x))).concat(fin);
  return (
    <View style={{ width: w, height: H, backgroundColor: MAROON, overflow: 'hidden', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 18 }}>
      <Animated.View style={[{ alignItems: 'center' }, up(t, 0.1)]}>
        <Text style={{ color: '#FAC775', fontWeight: '800', fontSize: 13, letterSpacing: 2 }}>SPIN AND SAVE</Text>
        <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 3, maxWidth: w - 40 }}>{s.restaurantName}</Text>
      </Animated.View>
      <View style={{ backgroundColor: DARK, borderWidth: 3, borderColor: '#FAC775', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center' }}>
        {reels.map((fin, i) => {
          const list = fill(fin, i);
          return (
            <View key={i} style={{ width: RW, height: RH, overflow: 'hidden', borderRadius: 10, backgroundColor: '#FAF6F1', marginRight: i < reels.length - 1 ? 8 : 0 }}>
              <Animated.View style={{ transform: [{ translateY: seg(t, 0.3, 2 + i * 0.6, [0, -(list.length - 1) * RH], Easing.out(Easing.cubic)) }] }}>
                {list.map((c, k) => <View key={k} style={{ height: RH, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: RW * 0.78, fontWeight: '800', color: fin === '%' ? ORANGE : MAROON }}>{c}</Text></View>)}
              </Animated.View>
            </View>
          );
        })}
        <Animated.View style={{ marginLeft: 8, backgroundColor: '#FAC775', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 8, opacity: seg(t, 3.3, 3.6), transform: [{ scale: seg(t, 3.3, 3.9, [0.2, 1], Easing.out(Easing.back(2))) }] }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: DARK }}>OFF</Text>
        </Animated.View>
        {SPARKS.map((p, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: '50%', top: '50%', width: 8, height: 8, borderRadius: 4, backgroundColor: p[2], opacity: seg(t, 3.3, 4.3, [1, 0]), transform: [{ translateX: seg(t, 3.3, 4.3, [0, p[0]]) }, { translateY: seg(t, 3.3, 4.3, [0, p[1]]) }] }} />
        ))}
      </View>
      <Animated.Text numberOfLines={1} style={[{ color: 'rgba(255,255,255,0.85)', fontSize: 12, maxWidth: w - 40 }, up(t, 3.5)]}>{s.tagline || ' '}</Animated.Text>
      <Animated.View style={up(t, 3.6)}>
        <Cta pulse={pulse} bg="#fff" color={MAROON} label="Claim offer" />
      </Animated.View>
    </View>
  );
}

function TagAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3200);
  const r1 = useLoop(active, 2400, 600);
  const r2 = useLoop(active, 2400, 1800);
  const sw = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    sw.setValue(0);
    const k = (v) => Animated.timing(sw, { toValue: v, duration: 460, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.sequence([Animated.delay(1200), Animated.loop(Animated.sequence([k(1), k(-0.8), k(0.55), k(-0.3), k(0.15), k(0), Animated.delay(1400)]))]);
    a.start();
    return () => a.stop();
  }, [active]);
  const z = Math.min(150, w * 0.44);
  const name = (s.itemName || s.title || '').slice(0, 24);
  const photo = (s.photos || [])[0];
  const ring = (v) => ({ position: 'absolute', left: 22, top: H * 0.2, width: z, height: z, borderRadius: z / 2, borderWidth: 1.5, borderColor: ORANGE, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.5] }) }] });
  return (
    <View style={{ width: w, height: H, backgroundColor: DARK, overflow: 'hidden' }}>
      <Animated.View style={ring(r1)} />
      <Animated.View style={ring(r2)} />
      <Animated.View style={{ position: 'absolute', left: 22, top: H * 0.2, width: z, height: z, borderRadius: z / 2, borderWidth: 4, borderColor: '#fff', overflow: 'hidden', backgroundColor: '#F5C4B3', alignItems: 'center', justifyContent: 'center', opacity: seg(t, 0.3, 0.5), transform: [{ scale: seg(t, 0.3, 1.3, [0, 1], Easing.out(Easing.back(1.4))) }, { rotate: seg(t, 0.3, 1.3, ['-120deg', '0deg']) }] }}>
        {photo ? <Image source={{ uri: photo }} style={{ width: z, height: z }} /> : <Ionicons name="restaurant" size={z * 0.4} color="#712B13" />}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', right: 30, top: 0, alignItems: 'center', height: 130, opacity: seg(t, 0.8, 1), transform: [{ translateY: -65 }, { rotate: sw.interpolate({ inputRange: [-1, 1], outputRange: ['-30deg', '30deg'] }) }, { translateY: 65 }] }}>
        <View style={{ width: 2, height: 46, backgroundColor: '#9a8f86' }} />
        <View style={{ backgroundColor: ORANGE, borderRadius: 14, borderWidth: 2, borderColor: '#FAF6F1', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, alignItems: 'center' }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: DARK, marginBottom: 4 }} />
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>NEW</Text>
          <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', lineHeight: 30 }}>৳{s.price}</Text>
        </View>
      </Animated.View>
      <View style={{ position: 'absolute', left: 22, right: 16, bottom: 62, flexDirection: 'row', flexWrap: 'wrap' }}>
        {name.split('').map((c, i) => (
          <Animated.Text key={i} style={[{ color: '#fff', fontSize: 28, fontWeight: '800', lineHeight: 32 }, up(t, 1.5 + i * 0.06, 0.4)]}>{c === ' ' ? ' ' : c}</Animated.Text>
        ))}
      </View>
      <Animated.Text numberOfLines={1} style={[{ position: 'absolute', left: 22, bottom: 40, fontSize: 12, color: 'rgba(255,255,255,0.65)' }, up(t, 2.5)]}>{s.restaurantName}</Animated.Text>
      <Animated.View style={[{ position: 'absolute', right: 12, bottom: 12 }, up(t, 2.8)]}>
        <Cta pulse={pulse} bg={ORANGE} color="#fff" />
      </Animated.View>
    </View>
  );
}

function TplSlide({ s, w, H, active, onGo, router }) {
  const A = TPL[s.template];
  return (
    <Pressable
      onPress={() => onGo(() => s.restaurantId && router.push({ pathname: '/restaurant/[id]', params: { id: s.restaurantId, ...(s.foodId ? { food: s.foodId } : {}) } }))}
      style={{ width: w, height: H, borderRadius: 28, overflow: 'hidden' }}
    >
      <A s={s} w={w} H={H} active={active} />
    </Pressable>
  );
}
const TPL = { plate: PlateAd, rider: RiderAd, spin: SpinAd, tag: TagAd };

// Shown once each time the app is opened from closed (module flag resets on a cold start, not on resume).
let tried = false;

export default function PopupAd() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { loc } = useBrowseLoc();
  const [slides, setSlides] = useState(null);
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const w = Math.min(width - 56, 340);

  useEffect(() => {
    if (tried || !loc) return;
    tried = true;
    let dead = false;
    (async () => {
      try {
        const d = await api.get(`/home?lat=${loc.lat}&lng=${loc.lng}&radiusKm=50`);
        const logos = (d.restaurants || []).filter((r) => r.logo).slice(0, 6);
        const off = Math.max(0, ...(d.foods || []).map((f) => f.percentOff || (f.discountPrice && f.price ? Math.round((1 - f.discountPrice / f.price) * 100) : 0)));
        const list = [];
        if (logos.length || off) list.push({ kind: 'brand', logos, off });
        (d.popups || []).slice(0, 5).forEach((b) => list.push({ kind: 'banner', ...b }));
        if (!list.length) return;
        await Promise.all(
          list.flatMap((s) => (s.kind === 'banner' ? [s.image, s.restaurantLogo, ...(s.photos || [])] : s.logos.map((r) => r.logo))).filter(Boolean).map((u) => Image.prefetch(u).catch(() => {}))
        );
        if (!dead) setSlides(list);
      } catch {}
    })();
    return () => { dead = true; };
  }, [loc?.lat, loc?.lng]);

  useEffect(() => {
    if (!slides || slides.length < 2) return;
    const t = setInterval(() => {
      setI((cur) => {
        const n = (cur + 1) % slides.length;
        ref.current?.scrollToOffset({ offset: n * w, animated: true });
        return n;
      });
    }, 5600);
    return () => clearInterval(t);
  }, [slides, w]);

  if (!slides) return null;
  const close = () => setSlides(null);
  const go = (fn) => { close(); setTimeout(fn, 150); };

  const H = (w * 5) / 4;
  const Brand = ({ s }) => (
    <Pressable onPress={() => go(() => router.push('/offers'))} style={{ width: w, height: H, justifyContent: 'center' }}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 12 }}>
        <View style={{ borderRadius: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.8)', paddingVertical: 20, paddingHorizontal: 14, alignItems: 'center' }}>
          <Text style={{ position: 'absolute', top: 8, left: 12, color: '#fff', fontSize: 16 }}>✦</Text>
          <Text style={{ position: 'absolute', top: 14, right: 16, color: '#fff', fontSize: 12 }}>✦</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 14 }}>
            {s.logos.map((r) => (
              <View key={r._id} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)' }}>
                <Image source={{ uri: r.logo }} style={{ width: 52, height: 52 }} />
              </View>
            ))}
          </View>
          {s.off ? (
            <View style={{ backgroundColor: colors.danger, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 8, transform: [{ rotate: '-2deg' }] }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11, textAlign: 'center', letterSpacing: 1 }}>UP TO</Text>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 34, lineHeight: 38, textAlign: 'center' }}>{s.off}% OFF</Text>
            </View>
          ) : (
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 26, textAlign: 'center' }}>Hungry? We deliver.</Text>
          )}
          <Text style={{ color: '#fff', opacity: 0.9, marginTop: 14, fontWeight: '700', letterSpacing: 1, fontSize: 12 }}>ONLY ON</Text>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 24 }}>Khabar Lagbe</Text>
          <View style={{ marginTop: 14, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 28, height: 46, justifyContent: 'center' }}>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 15 }}>Order now</Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );

  const Banner = ({ s }) => (
    <Pressable
      onPress={() => go(() => s.restaurantId && router.push({ pathname: '/restaurant/[id]', params: { id: s.restaurantId, ...(s.foodId ? { food: s.foodId } : {}) } }))}
      style={{ width: w, height: (w * 5) / 4, borderRadius: 28, overflow: 'hidden', backgroundColor: '#fff' }}
    >
      <Image source={{ uri: s.image }} style={{ width: w, height: (w * 5) / 4 }} resizeMode="cover" />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.78)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 56, paddingBottom: 18, paddingHorizontal: 18, alignItems: 'center' }}>
        {s.title ? <Text numberOfLines={2} style={{ color: '#fff', fontWeight: '800', fontSize: 22, lineHeight: 28, textAlign: 'center' }}>{s.title}</Text> : null}
        {s.restaurantId ? (
          <View style={{ marginTop: 12, backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 28, height: 44, justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Order now</Text>
          </View>
        ) : null}
      </LinearGradient>
      <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(28,28,30,0.7)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
        <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Ad</Text>
      </View>
    </Pressable>
  );

  return (
    <Modal transparent animationType="fade" visible onRequestClose={close} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(20,12,8,0.66)', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: w }}>
          <FlatList
            ref={ref}
            data={slides}
            horizontal
            pagingEnabled
            scrollEnabled={slides.length > 1}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, k) => String(k)}
            getItemLayout={(_, k) => ({ length: w, offset: w * k, index: k })}
            onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / w))}
            renderItem={({ item, index }) =>
              item.kind === 'brand' ? <Brand s={item} /> : item.template && item.template !== 'image' && TPL[item.template] ? (
                <TplSlide s={item} w={w} H={H} active={index === i} onGo={(fn) => go(fn)} router={router} />
              ) : <Banner s={item} />}
          />
        </View>
        {slides.length > 1 ? (
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            {slides.map((_, k) => (
              <View key={k} style={{ height: 7, width: k === i ? 20 : 7, borderRadius: 4, marginHorizontal: 3, backgroundColor: k === i ? '#fff' : 'rgba(255,255,255,0.5)' }} />
            ))}
          </View>
        ) : null}
        <Pressable onPress={close} accessibilityLabel="Close" style={{ marginTop: 22, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
      </View>
    </Modal>
  );
}
