import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Image, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from './api';
import useBrowseLoc from './useBrowseLoc';
import { useMode } from './store';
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

const timeLeft = (endAt) => {
  if (!endAt) return '';
  const ms = new Date(endAt).getTime() - Date.now();
  if (!(ms > 0)) return '';
  const m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d >= 1 ? `${d}d ${h}h` : h >= 1 ? `${h}h ${m % 60}m` : `${m}m`;
};
function useBob(active, ms, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    v.setValue(0);
    const k = (to) => Animated.timing(v, { toValue: to, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), k(1), k(0)]));
    a.start();
    return () => a.stop();
  }, [active]);
  return v;
}
function Bob({ active, amp = 6, ms = 1800, delay = 0, rot = 0, style, children }) {
  const v = useBob(active, ms, delay);
  return (
    <Animated.View style={[style, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -amp] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${rot}deg`] }) }] }]}>
      {children}
    </Animated.View>
  );
}
function Meta({ s, color, style }) {
  const c = (s.cuisines || []).slice(0, 2).join(' · ');
  if (!(s.rating > 0) && !c) return null;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      {s.rating > 0 ? <Ionicons name="star" size={13} color="#F5B301" /> : null}
      {s.rating > 0 ? <Text style={{ color, fontSize: 12, fontFamily: 'Fredoka_700Bold', marginLeft: 3 }}>{Number(s.rating).toFixed(1)}{s.ratingCount > 0 ? ` (${s.ratingCount})` : ''}</Text> : null}
      {c ? <Text style={{ color, opacity: 0.85, fontSize: 12, marginLeft: s.rating > 0 ? 8 : 0 }}>{c}</Text> : null}
    </View>
  );
}
function Ends({ s, bg, color, style }) {
  const l = timeLeft(s.endAt);
  if (!l) return null;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, height: 26, alignSelf: 'flex-start' }, style]}>
      <Ionicons name="time-outline" size={14} color={color} />
      <Text style={{ color, fontSize: 11, fontFamily: 'Fredoka_700Bold', marginLeft: 4 }}>Ends in {l}</Text>
    </View>
  );
}
function Cta({ pulse, bg, color, label = 'Order now', style }) {
  return (
    <Animated.View style={[{ height: 40, paddingHorizontal: 22, borderRadius: 999, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.04, 1] }) }] }, style]}>
      <Text style={{ color, fontFamily: 'Fredoka_700Bold', fontSize: 15 }}>{label}</Text>
      <Ionicons name="arrow-forward" size={17} color={color} style={{ marginLeft: 6 }} />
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
  const wig = useBob(active, 700, 3000);
  const ph = (s.photos || []).filter(Boolean).slice(0, 3);
  const items = ph.length ? ph : [null];
  const TT = 86;
  const T = Math.min(w * 0.7, H - TT - 116);
  const L = (w - T) / 2;
  const slots = items.length === 1 ? [[0.17, 0.17, 0.66]] : items.length === 2 ? [[0, 0.16, 0.52], [0.48, 0.3, 0.52]] : [[0, 0.08, 0.5], [0.5, 0.12, 0.48], [0.25, 0.5, 0.5]];
  const sq = 44;
  const cols = Math.ceil(w / sq), rows = Math.ceil(H / sq);
  const checks = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((r + c) % 2 === 0) checks.push(<View key={r + '-' + c} style={{ position: 'absolute', left: c * sq, top: r * sq, width: sq, height: sq, backgroundColor: '#F4E4D4' }} />);
  return (
    <View style={{ width: w, height: H, backgroundColor: '#FAF6F1', overflow: 'hidden' }}>
      {checks}
      <Animated.View style={[{ position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 999, padding: 3, paddingRight: 12, borderWidth: 0.5, borderColor: '#EFE7DF' }, up(t, 0.1)]}>
        <Logo s={s} size={26} />
        <Text numberOfLines={1} style={{ marginLeft: 6, fontSize: 13, fontFamily: 'Fredoka_700Bold', color: DARK, maxWidth: w * 0.4 }}>{s.restaurantName}</Text>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', right: 12, top: 14 }, up(t, 0.2)]}><Ends s={s} bg={DARK} color="#fff" /></Animated.View>
      <Animated.Text style={[{ position: 'absolute', left: 0, right: 0, top: 54, textAlign: 'center', fontSize: 12, fontFamily: 'Fredoka_700Bold', letterSpacing: 4, color: MAROON }, up(t, 0.3)]}>TODAY'S SPECIAL</Animated.Text>
      <Animated.View style={{ position: 'absolute', left: L, top: TT, width: T, height: T, borderRadius: T / 2, backgroundColor: '#FFF4E6', borderWidth: 6, borderColor: '#fff', opacity: seg(t, 0.2, 0.4), transform: [{ scale: seg(t, 0.2, 1, [0, 1], Easing.out(Easing.back(1.2))) }] }} />
      {items.map((u, i) => {
        const z = T * slots[i][2];
        const st = 0.7 + i * 0.5;
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: L + T * slots[i][0], top: TT + T * slots[i][1], width: z, height: z, borderRadius: z / 2, backgroundColor: '#1d2127', borderWidth: 4, borderColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: seg(t, st, st + 0.15), transform: [{ translateY: seg(t, st, st + 0.95, [-H, 0], Easing.bounce) }, { rotate: seg(t, st, st + 0.95, ['-40deg', '0deg']) }] }}>
            {u ? <Image source={{ uri: u }} style={{ width: z, height: z }} /> : s.restaurantLogo ? <Image source={{ uri: s.restaurantLogo }} style={{ width: z, height: z }} /> : <Ionicons name="restaurant" size={z * 0.4} color="#EF9F27" />}
          </Animated.View>
        );
      })}
      <Bob active={active} amp={8} ms={1500} rot={10} style={{ position: 'absolute', left: 12, top: TT + 40 }}><Ionicons name="leaf" size={26} color="#7AA33A" /></Bob>
      <Bob active={active} amp={7} ms={1900} delay={300} rot={-12} style={{ position: 'absolute', right: 14, top: TT + T - 34 }}><Ionicons name="flame" size={28} color={ORANGE} /></Bob>
      <Bob active={active} amp={6} ms={1700} delay={600} style={{ position: 'absolute', left: 20, top: TT + T - 24 }}><Ionicons name="star" size={20} color="#F5B301" /></Bob>
      {s.discountPct > 0 ? (
        <Animated.View style={{ position: 'absolute', right: 10, top: TT - 14, opacity: seg(t, 2.4, 2.6), transform: [{ scale: seg(t, 2.4, 3, [0, 1], Easing.out(Easing.back(2.2))) }] }}>
          <Animated.View style={{ width: 86, height: 86, borderRadius: 43, backgroundColor: MAROON, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: wig.interpolate({ inputRange: [0, 1], outputRange: ['-9deg', '9deg'] }) }] }}>
            <Text style={{ color: '#fff', fontSize: 11, fontFamily: 'Fredoka_700Bold', letterSpacing: 1 }}>UP TO</Text>
            <Text style={{ color: '#fff', fontSize: 28, fontFamily: 'Fredoka_700Bold', lineHeight: 30 }}>{s.discountPct}%</Text>
            <Text style={{ color: '#FAC775', fontSize: 14, fontFamily: 'Fredoka_700Bold' }}>OFF</Text>
          </Animated.View>
        </Animated.View>
      ) : null}
      <Animated.Text numberOfLines={1} style={[{ position: 'absolute', left: 16, right: 16, bottom: 84, textAlign: 'center', fontSize: 15, fontFamily: 'Fredoka_700Bold', color: DARK }, up(t, 2.8)]}>{s.tagline || `Fresh from ${s.restaurantName}`}</Animated.Text>
      <Animated.View style={[{ position: 'absolute', left: 16, right: 16, bottom: 62, alignItems: 'center' }, up(t, 3)]}><Meta s={s} color="#6B625B" /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 16, right: 16, bottom: 14 }, up(t, 3.2)]}>
        <Cta pulse={pulse} bg={MAROON} color="#fff" />
      </Animated.View>
    </View>
  );
}

function RiderAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3200);
  const road = useLoop(active, 500);
  const drift = useBob(active, 4200);
  const ROAD = 96;
  const k = H / 425;
  const b = [[0.04, 46, 96], [0.18, 40, 138], [0.34, 56, 80], [0.56, 44, 120], [0.72, 54, 92], [0.88, 36, 110]];
  const clouds = [[0.08, 60, 78], [0.5, 96, 58], [0.62, 168, 70]];
  const nameW = w - 16 - 46 - 8 - 84;
  return (
    <View style={{ width: w, height: H, backgroundColor: '#FFF0E1', overflow: 'hidden' }}>
      <Animated.View style={{ position: 'absolute', right: 20, top: 14, width: 56, height: 56, borderRadius: 28, backgroundColor: ORANGE, opacity: seg(t, 0.1, 0.6), transform: [{ translateY: seg(t, 0.1, 1.3, [80, 0], Easing.out(Easing.cubic)) }] }} />
      {clouds.map((c, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: w * c[0], top: c[1] + 40, width: c[2], height: 22, borderRadius: 11, backgroundColor: '#fff', opacity: 0.85, transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [0, i % 2 ? -26 : 26] }) }] }} />
      ))}
      {b.map((x, i) => {
        const bh = x[2] * k;
        const rowsN = Math.max(1, Math.floor((bh - 10) / 22));
        return (
          <View key={i} style={{ position: 'absolute', left: w * x[0], bottom: ROAD, width: x[1], height: bh, backgroundColor: i % 2 ? '#E2C7AC' : '#EAD5C0', paddingTop: 8, paddingHorizontal: 7 }}>
            {Array.from({ length: rowsN }).map((_, j) => (
              <View key={j} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ width: 8, height: 10, backgroundColor: (i + j) % 3 === 0 ? '#FFD58A' : '#F6E6D2' }} />
                <View style={{ width: 8, height: 10, backgroundColor: (i + j) % 2 === 0 ? '#FFD58A' : '#F6E6D2' }} />
              </View>
            ))}
          </View>
        );
      })}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ROAD, backgroundColor: DARK, overflow: 'hidden' }}>
        <Animated.View style={{ position: 'absolute', top: 34, left: 0, flexDirection: 'row', transform: [{ translateX: road.interpolate({ inputRange: [0, 1], outputRange: [0, -28] }) }] }}>
          {Array.from({ length: Math.ceil(w / 28) + 2 }).map((_, i) => <View key={i} style={{ width: 14, height: 4, marginRight: 14, backgroundColor: '#fff' }} />)}
        </Animated.View>
      </View>
      <Animated.View style={[{ position: 'absolute', left: 16, top: 14, flexDirection: 'row', alignItems: 'center' }, up(t, 0.1)]}>
        <Logo s={s} size={46} ring={2} />
        <View style={{ marginLeft: 8 }}>
          <Text numberOfLines={1} style={{ fontSize: 17, fontFamily: 'Fredoka_700Bold', color: DARK, maxWidth: nameW }}>{s.restaurantName}</Text>
          <Meta s={s} color="#6B625B" style={{ marginTop: 2 }} />
        </View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 16, top: 78, flexDirection: 'row', alignItems: 'flex-end' }, up(t, 2.1)]}>
        {s.discountPct > 0 ? (
          <>
            <Text style={{ fontSize: 68, fontFamily: 'Fredoka_700Bold', color: MAROON, lineHeight: 70 }}>{s.discountPct}%</Text>
            <View style={{ marginLeft: 8, paddingBottom: 6 }}>
              <Text style={{ fontSize: 26, fontFamily: 'Fredoka_700Bold', color: '#BF5600', lineHeight: 28 }}>OFF</Text>
              <Text style={{ fontSize: 12, color: '#6B625B', fontFamily: 'Poppins_600SemiBold' }}>today only</Text>
            </View>
          </>
        ) : <Text style={{ fontSize: 42, fontFamily: 'Fredoka_700Bold', color: MAROON, lineHeight: 46 }}>Hot and fresh</Text>}
      </Animated.View>
      <Animated.Text numberOfLines={2} style={[{ position: 'absolute', left: 16, right: 16, top: 150 * Math.min(1, k + 0.1), fontSize: 14, color: '#6B625B', fontFamily: 'Poppins_600SemiBold' }, up(t, 2.4)]}>{s.tagline || 'Delivered hot, right to your door'}</Animated.Text>
      <Animated.View style={{ position: 'absolute', left: w * 0.22, bottom: ROAD - 20, opacity: seg(t, 0.4, 0.6), transform: [{ translateX: seg(t, 0.4, 1.8, [-w, 0], Easing.out(Easing.cubic)) }] }}>
        <MaterialCommunityIcons name="moped" size={156} color={MAROON} />
        <Bob active={active} amp={4} ms={900} style={{ position: 'absolute', left: 2, top: -26 }}>
          <View style={{ width: 68, height: 68, borderRadius: 16, backgroundColor: ORANGE, borderWidth: 3, borderColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6, elevation: 4 }}>
            {s.restaurantLogo ? <Image source={{ uri: s.restaurantLogo }} style={{ width: 68, height: 68 }} /> : <Ionicons name="flame" size={32} color="#fff" />}
          </View>
        </Bob>
      </Animated.View>
      {[[0.1, 120, 70], [0.14, 100, 50]].map((l, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: w * l[0], bottom: l[1] - 24, width: l[2], height: 3, backgroundColor: i ? ORANGE : MAROON, opacity: seg(t, 0.9 + i * 0.2, 1.7 + i * 0.2, [1, 0]), transform: [{ scaleX: seg(t, 0.9 + i * 0.2, 1.7 + i * 0.2) }] }} />
      ))}
      <Animated.View style={[{ position: 'absolute', left: 14, bottom: 14 + 12 }, up(t, 2.9)]}><Ends s={s} bg="#fff" color={MAROON} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', right: 12, bottom: 28 }, up(t, 3)]}>
        <Cta pulse={pulse} bg={ORANGE} color="#fff" />
      </Animated.View>
    </View>
  );
}

const SPARKS = [[-96, -64, '#FAC775'], [104, -70, '#fff'], [-120, 50, ORANGE], [124, 56, '#FAC775'], [0, -92, '#fff'], [70, 80, ORANGE]];
const COINS = [[0.1, 0], [0.26, 700], [0.42, 300], [0.58, 1100], [0.74, 500], [0.9, 900]];
function SpinAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3600);
  const spin = useLoop(active, 14000);
  const blink = useLoop(active, 900);
  const fall = useLoop(active, 2600);
  const pct = String(Math.max(1, Math.min(100, Math.round(s.discountPct || 0))));
  const reels = [...pct.split(''), '%'];
  const RW = Math.min(60, (w - 170) / reels.length);
  const RH = 86;
  const fill = (fin) => (fin === '%' ? ['*', '#', '$', '&'] : ['7', '4', '9', '1'].map((x) => (x === fin ? '8' : x))).concat(fin);
  const R = w * 1.5;
  return (
    <View style={{ width: w, height: H, backgroundColor: MAROON, overflow: 'hidden', alignItems: 'center' }}>
      <Animated.View style={{ position: 'absolute', left: (w - R) / 2, top: 118 + (RH + 28) / 2 - R / 2, width: R, height: R, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        {[0, 60, 120].map((d) => <View key={d} style={{ position: 'absolute', left: 0, top: R / 2 - 11, width: R, height: 22, backgroundColor: 'rgba(255,255,255,0.09)', transform: [{ rotate: `${d}deg` }] }} />)}
      </Animated.View>
      <Animated.View style={[{ alignItems: 'center', marginTop: 18 }, up(t, 0.1)]}>
        <Text style={{ color: '#FAC775', fontFamily: 'Fredoka_700Bold', fontSize: 15, letterSpacing: 3 }}>SPIN AND SAVE</Text>
        <Text numberOfLines={1} style={{ color: '#fff', fontSize: 15, fontFamily: 'Poppins_600SemiBold', marginTop: 4, maxWidth: w - 40 }}>{s.restaurantName}</Text>
        <Meta s={s} color="#fff" style={{ marginTop: 4 }} />
      </Animated.View>
      <View style={{ position: 'absolute', top: 118, alignItems: 'center' }}>
        <View style={{ backgroundColor: DARK, borderWidth: 4, borderColor: '#FAC775', borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ position: 'absolute', top: -8, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between' }}>
            {Array.from({ length: 9 }).map((_, i) => <Animated.View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FAC775', opacity: blink.interpolate({ inputRange: [0, 0.5, 1], outputRange: i % 2 ? [0.25, 1, 0.25] : [1, 0.25, 1] }) }} />)}
          </View>
          {reels.map((fin, i) => {
            const list = fill(fin);
            return (
              <View key={i} style={{ width: RW, height: RH, overflow: 'hidden', borderRadius: 11, backgroundColor: '#FAF6F1', marginRight: 8 }}>
                <Animated.View style={{ transform: [{ translateY: seg(t, 0.3, 2 + i * 0.6, [0, -(list.length - 1) * RH], Easing.out(Easing.cubic)) }] }}>
                  {list.map((c, kk) => <View key={kk} style={{ height: RH, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: RW * 0.8, fontFamily: 'Fredoka_700Bold', color: fin === '%' ? ORANGE : MAROON }}>{c}</Text></View>)}
                </Animated.View>
              </View>
            );
          })}
          <Animated.View style={{ backgroundColor: '#FAC775', borderRadius: 11, paddingHorizontal: 9, paddingVertical: 10, opacity: seg(t, 3.3, 3.6), transform: [{ scale: seg(t, 3.3, 3.9, [0.2, 1], Easing.out(Easing.back(2))) }] }}>
            <Text style={{ fontSize: 22, fontFamily: 'Fredoka_700Bold', color: DARK }}>OFF</Text>
          </Animated.View>
          {SPARKS.map((p, i) => (
            <Animated.View key={i} style={{ position: 'absolute', left: '50%', top: '50%', width: 9, height: 9, borderRadius: 5, backgroundColor: p[2], opacity: seg(t, 3.3, 4.3, [1, 0]), transform: [{ translateX: seg(t, 3.3, 4.3, [0, p[0]]) }, { translateY: seg(t, 3.3, 4.3, [0, p[1]]) }] }} />
          ))}
        </View>
      </View>
      {COINS.map((c, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: w * c[0], top: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: '#FAC775', borderWidth: 2, borderColor: '#F0801A', opacity: seg(t, 3.3, 3.5), transform: [{ translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-20 - c[1] / 20, H + 10] }) }] }} />
      ))}
      <Animated.View style={[{ position: 'absolute', top: 118 + RH + 28 + 22, flexDirection: 'row', alignItems: 'center' }, up(t, 3.6)]}>
        <Ionicons name="checkmark-circle" size={20} color="#7BE0A3" />
        <Text style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 16, marginLeft: 6 }}>Offer unlocked</Text>
      </Animated.View>
      <Animated.Text numberOfLines={1} style={[{ position: 'absolute', top: 118 + RH + 28 + 52, color: 'rgba(255,255,255,0.85)', fontSize: 13, maxWidth: w - 40 }, up(t, 3.7)]}>{s.tagline || ' '}</Animated.Text>
      <Animated.View style={[{ position: 'absolute', bottom: 64 }, up(t, 3.8)]}><Ends s={s} bg="rgba(255,255,255,0.18)" color="#fff" style={{ alignSelf: 'center' }} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 16, right: 16, bottom: 14 }, up(t, 3.9, 0.45)]}>
        <Cta pulse={pulse} bg="#fff" color={MAROON} label="Claim offer" />
      </Animated.View>
    </View>
  );
}

function TagAd({ s, w, H, active }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3300);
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
  const top = 58;
  const z = Math.max(110, Math.min(w * 0.52, H - top - 214));
  const name = (s.itemName || s.title || '').slice(0, 24);
  const photo = (s.photos || [])[0];
  const ring = (v) => ({ position: 'absolute', left: 22, top, width: z, height: z, borderRadius: z / 2, borderWidth: 1.5, borderColor: ORANGE, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.55] }) }] });
  const chips = ['Fresh', 'Hot', "Chef's pick"];
  return (
    <View style={{ width: w, height: H, backgroundColor: DARK, overflow: 'hidden' }}>
      <Text style={{ position: 'absolute', left: -6, top: H * 0.32, fontSize: 170, fontFamily: 'Fredoka_700Bold', color: 'rgba(255,255,255,0.05)' }}>NEW</Text>
      <Animated.View style={[{ position: 'absolute', left: 14, top: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 999, padding: 3, paddingRight: 12 }, up(t, 0.1)]}>
        <Logo s={s} size={24} />
        <Text numberOfLines={1} style={{ marginLeft: 6, fontSize: 12, fontFamily: 'Fredoka_700Bold', color: '#fff', maxWidth: w * 0.36 }}>{s.restaurantName}</Text>
      </Animated.View>
      <View style={{ position: 'absolute', left: 22 - z * 0.17, top: top - z * 0.17, width: z * 1.34, height: z * 1.34, borderRadius: z * 0.67, backgroundColor: 'rgba(240,128,26,0.16)' }} />
      <Animated.View style={ring(r1)} />
      <Animated.View style={ring(r2)} />
      <Animated.View style={{ position: 'absolute', left: 22, top, width: z, height: z, borderRadius: z / 2, borderWidth: 4, borderColor: '#fff', overflow: 'hidden', backgroundColor: '#F5C4B3', alignItems: 'center', justifyContent: 'center', opacity: seg(t, 0.3, 0.5), transform: [{ scale: seg(t, 0.3, 1.3, [0, 1], Easing.out(Easing.back(1.4))) }, { rotate: seg(t, 0.3, 1.3, ['-120deg', '0deg']) }] }}>
        {photo ? <Image source={{ uri: photo }} style={{ width: z, height: z }} /> : <Ionicons name="restaurant" size={z * 0.4} color="#712B13" />}
      </Animated.View>
      <Bob active={active} amp={8} ms={1600} rot={14} style={{ position: 'absolute', left: 14, top: top + z - 10 }}><Ionicons name="sparkles" size={22} color="#FAC775" /></Bob>
      <Bob active={active} amp={7} ms={1300} delay={400} rot={-10} style={{ position: 'absolute', left: z + 14, top: top + 18 }}><Ionicons name="sparkles" size={16} color="#fff" /></Bob>
      <Animated.View style={{ position: 'absolute', right: 30, top: 0, alignItems: 'center', height: 140, opacity: seg(t, 0.8, 1), transform: [{ translateY: -70 }, { rotate: sw.interpolate({ inputRange: [-1, 1], outputRange: ['-30deg', '30deg'] }) }, { translateY: 70 }] }}>
        <View style={{ width: 2, height: 54, backgroundColor: '#9a8f86' }} />
        <View style={{ backgroundColor: ORANGE, borderRadius: 14, borderWidth: 2, borderColor: '#FAF6F1', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, alignItems: 'center' }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: DARK, marginBottom: 4 }} />
          <Text style={{ color: '#fff', fontSize: 11, fontFamily: 'Fredoka_700Bold', letterSpacing: 1.5 }}>NEW</Text>
          <Text style={{ color: '#fff', fontSize: 28, fontFamily: 'Fredoka_700Bold', lineHeight: 32 }}>৳{s.price}</Text>
        </View>
      </Animated.View>
      <View style={{ position: 'absolute', left: 22, right: 16, bottom: 118, flexDirection: 'row', flexWrap: 'wrap' }}>
        {name.split('').map((c, i) => (
          <Animated.Text key={i} style={[{ color: '#fff', fontSize: 30, fontFamily: 'Fredoka_700Bold', lineHeight: 34 }, up(t, 1.5 + i * 0.06, 0.4)]}>{c === ' ' ? ' ' : c}</Animated.Text>
        ))}
      </View>
      <View style={{ position: 'absolute', left: 22, bottom: 90, flexDirection: 'row' }}>
        {chips.map((c, i) => (
          <Animated.View key={c} style={[{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 999, paddingHorizontal: 11, height: 24, justifyContent: 'center', marginRight: 6 }, up(t, 2.5 + i * 0.15, 0.4)]}>
            <Text style={{ color: '#FAC775', fontSize: 11, fontFamily: 'Fredoka_700Bold' }}>{c}</Text>
          </Animated.View>
        ))}
      </View>
      <Animated.View style={[{ position: 'absolute', left: 22, bottom: 64 }, up(t, 2.9)]}><Meta s={s} color="#fff" /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 16, right: 16, bottom: 14 }, up(t, 3.1)]}>
        <Cta pulse={pulse} bg={ORANGE} color="#fff" />
      </Animated.View>
    </View>
  );
}

// ---------- More templates (offers, combos, festivals and so on). Same idea: the admin fills a few fields. ----------
const F1 = 'Fredoka_700Bold';
const F2 = 'Poppins_600SemiBold';
const F3 = 'Poppins_500Medium';
const tk = (n) => `৳${Number(n) || 0}`;

function Shell({ s, w, H, active, bg, dark, cta = ORANGE, ctaColor = '#fff', ctaLabel = 'Order now', children }) {
  const t = useRun(active);
  const pulse = useLoop(active, 1600, 3300);
  return (
    <View style={{ width: w, height: H, backgroundColor: bg, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 14, top: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: dark ? 'rgba(255,255,255,0.14)' : '#fff', borderRadius: 999, padding: 3, paddingRight: 12 }, up(t, 0.1)]}>
        <Logo s={s} size={26} />
        <Text numberOfLines={1} style={{ marginLeft: 6, fontSize: 12, fontFamily: F2, color: dark ? '#fff' : DARK, maxWidth: w * 0.36 }}>{s.restaurantName}</Text>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', right: 14, top: 14 }, up(t, 0.2)]}>
        <Ends s={s} bg={dark ? 'rgba(255,255,255,0.14)' : DARK} color={dark ? '#FAC775' : '#fff'} />
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 52, bottom: 70, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
        {children(t)}
      </View>
      <Animated.View style={[{ position: 'absolute', left: 16, right: 16, bottom: 14 }, up(t, 3)]}>
        <Cta pulse={pulse} bg={cta} color={ctaColor} label={ctaLabel} style={{ height: 44 }} />
      </Animated.View>
    </View>
  );
}
const A = ({ t, at, style, children }) => <Animated.View style={[style, up(t, at)]}>{children}</Animated.View>;
const Disc = ({ photo, size, bg, icon = 'restaurant', color = '#fff' }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, borderWidth: 3, borderColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
    {photo ? <Image source={{ uri: photo }} style={{ width: size, height: size }} /> : <Ionicons name={icon} size={size * 0.46} color={color} />}
  </View>
);
const Stars = ({ n = 5, size = 18 }) => <View style={{ flexDirection: 'row' }}>{Array.from({ length: n }).map((_, i) => <Ionicons key={i} name="star" size={size} color="#F5B301" />)}</View>;

function useCountdown(endAt, active) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  const ms = Math.max(0, new Date(endAt).getTime() - now);
  const p = (x) => String(x).padStart(2, '0');
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4), sec = Math.floor((ms % 6e4) / 1e3);
  return d > 0 ? [[p(d), 'days'], [p(h), 'hours'], [p(m), 'min']] : [[p(h), 'hours'], [p(m), 'min'], [p(sec), 'sec']];
}

function FlashAd({ s, w, H, active }) {
  const cd = useCountdown(s.endAt, active);
  const photo = (s.photos || [])[0];
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#B31942" dark ctaLabel="Grab it">
      {(t) => (
        <>
          <Bob active={active} amp={5} ms={900} rot={8}><Ionicons name="flash" size={46} color="#FAC775" /></Bob>
          <A t={t} at={0.3}><Text style={{ fontFamily: F1, fontSize: 38, color: '#fff', letterSpacing: 1 }}>FLASH SALE</Text></A>
          <A t={t} at={0.6} style={{ flexDirection: 'row', marginTop: 12 }}>
            {cd.map((c, i) => (
              <View key={i} style={{ width: 62, backgroundColor: DARK, borderRadius: 14, paddingVertical: 8, alignItems: 'center', marginHorizontal: 4 }}>
                <Text style={{ fontFamily: F1, fontSize: 28, color: i === 2 ? ORANGE : '#fff', lineHeight: 32 }}>{c[0]}</Text>
                <Text style={{ fontFamily: F3, fontSize: 11, color: '#FAC775' }}>{c[1]}</Text>
              </View>
            ))}
          </A>
          <A t={t} at={1.1} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
            {photo ? <View style={{ marginRight: 12 }}><Disc photo={photo} size={64} bg="#8E1236" /></View> : null}
            <View style={{ alignItems: photo ? 'flex-start' : 'center' }}>
              <Text numberOfLines={1} style={{ fontFamily: F1, fontSize: 20, color: '#fff', maxWidth: w * 0.55 }}>{s.itemName || s.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                {s.oldPrice > s.price ? <Text style={{ fontFamily: F3, fontSize: 16, color: '#F5C4B3', textDecorationLine: 'line-through', marginRight: 8, marginBottom: 4 }}>{tk(s.oldPrice)}</Text> : null}
                <Text style={{ fontFamily: F1, fontSize: 36, color: '#FAC775', lineHeight: 40 }}>{tk(s.price)}</Text>
              </View>
            </View>
          </A>
        </>
      )}
    </Shell>
  );
}

function CouponAd({ s, w, H, active }) {
  const amt = s.price > 0 ? tk(s.price) : `${s.discountPct}%`;
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#FFF0E1" cta={MAROON} ctaLabel="Order now">
      {(t) => (
        <>
          <A t={t} at={0.3}><Text style={{ fontFamily: F1, fontSize: 20, color: '#6B625B' }}>{s.headline || 'Your next order'}</Text></A>
          <A t={t} at={0.6}><Text style={{ fontFamily: F1, fontSize: 70, color: MAROON, lineHeight: 76 }}>{amt}</Text></A>
          <A t={t} at={0.9}><Text style={{ fontFamily: F1, fontSize: 28, color: '#BF5600', lineHeight: 30 }}>OFF</Text></A>
          <A t={t} at={1.3} style={{ marginTop: 16, alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: ORANGE, paddingVertical: 12, alignItems: 'center' }}>
            <Text style={{ fontFamily: F3, fontSize: 12, color: '#6B625B' }}>Use code</Text>
            <Text style={{ fontFamily: F1, fontSize: 30, color: DARK, letterSpacing: 3 }}>{s.code}</Text>
          </A>
          {s.minOrder > 0 ? <A t={t} at={1.7}><Text style={{ fontFamily: F3, fontSize: 12, color: '#6B625B', marginTop: 10 }}>Minimum order {tk(s.minOrder)}</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function ComboAd({ s, w, H, active }) {
  const icons = ['pizza', 'fast-food', 'cafe'];
  const n = Math.min(3, Math.max(2, (s.photos || []).length, (s.items || []).length));
  const save = s.oldPrice > s.price ? s.oldPrice - s.price : 0;
  const size = Math.min(76, (w - 32 - 40) / n);
  return (
    <Shell s={s} w={w} H={H} active={active} bg={DARK} dark ctaLabel="Order combo">
      {(t) => (
        <>
          <A t={t} at={0.3}><Text numberOfLines={1} style={{ fontFamily: F1, fontSize: 30, color: '#fff' }}>{s.headline || s.title}</Text></A>
          <A t={t} at={0.7} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            {Array.from({ length: n }).map((_, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
                {i > 0 ? <Ionicons name="add" size={20} color="#FAC775" style={{ marginHorizontal: 4 }} /> : null}
                <Bob active={active} amp={5} ms={1100} delay={i * 250}><Disc photo={(s.photos || [])[i]} size={size} bg={['#B5532B', '#8E3B1F', '#C9822F'][i]} icon={icons[i]} color="#FFE1CC" /></Bob>
              </View>
            ))}
          </A>
          {(s.items || []).length ? <A t={t} at={1.1}><Text numberOfLines={2} style={{ fontFamily: F3, fontSize: 12, color: '#E9DCCF', marginTop: 10, textAlign: 'center' }}>{s.items.join(' · ')}</Text></A> : null}
          <A t={t} at={1.5} style={{ marginTop: 14, alignSelf: 'stretch', backgroundColor: '#2C2622', borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              {s.oldPrice > s.price ? <Text style={{ fontFamily: F3, fontSize: 13, color: '#F5C4B3', textDecorationLine: 'line-through' }}>{tk(s.oldPrice)}</Text> : null}
              <Text style={{ fontFamily: F1, fontSize: 38, color: '#FAC775', lineHeight: 42 }}>{tk(s.price)}</Text>
            </View>
            {save > 0 ? (
              <View style={{ backgroundColor: '#2DB36B', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' }}>
                <Text style={{ fontFamily: F1, fontSize: 13, color: '#fff' }}>Save</Text>
                <Text style={{ fontFamily: F1, fontSize: 20, color: '#fff', lineHeight: 22 }}>{tk(save)}</Text>
              </View>
            ) : null}
          </A>
        </>
      )}
    </Shell>
  );
}

function FreeDeliveryAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#E6F6EC" cta="#0F6E56" ctaLabel="Order now">
      {(t) => (
        <>
          <A t={t} at={0.3}><Text style={{ fontFamily: F1, fontSize: 64, color: '#0F6E56', lineHeight: 68 }}>FREE</Text></A>
          <A t={t} at={0.6}><Text style={{ fontFamily: F1, fontSize: 38, color: DARK, lineHeight: 42 }}>delivery</Text></A>
          <A t={t} at={0.9}><Text style={{ fontFamily: F3, fontSize: 14, color: '#085041', marginTop: 4, textAlign: 'center' }}>{s.tagline || (s.minOrder > 0 ? `On orders above ${tk(s.minOrder)}` : 'On your order today')}</Text></A>
          <Bob active={active} amp={6} ms={900} style={{ marginTop: 14 }}><MaterialCommunityIcons name="moped" size={110} color="#0F6E56" /></Bob>
        </>
      )}
    </Shell>
  );
}

function BogoAd({ s, w, H, active }) {
  const ph = s.photos || [];
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#FAC775" cta={MAROON} ctaLabel="Order now">
      {(t) => (
        <>
          <A t={t} at={0.3}><Text style={{ fontFamily: F1, fontSize: 54, color: MAROON, lineHeight: 56 }}>BUY 1</Text></A>
          <A t={t} at={0.6}><Text style={{ fontFamily: F1, fontSize: 54, color: DARK, lineHeight: 56 }}>GET 1</Text></A>
          <A t={t} at={0.9} style={{ backgroundColor: MAROON, borderRadius: 12, paddingHorizontal: 26, paddingVertical: 4, marginTop: 6 }}><Text style={{ fontFamily: F1, fontSize: 30, color: '#fff' }}>FREE</Text></A>
          <A t={t} at={1.3} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
            <Bob active={active} amp={5} ms={1000}><Disc photo={ph[0]} size={80} bg="#B5532B" icon="pizza" color="#FFE1CC" /></Bob>
            <Ionicons name="add" size={26} color={DARK} style={{ marginHorizontal: 6 }} />
            <Bob active={active} amp={5} ms={1000} delay={300}><Disc photo={ph[1] || ph[0]} size={80} bg="#8E3B1F" icon="pizza" color="#FFE1CC" /></Bob>
          </A>
          <A t={t} at={1.7}><Text numberOfLines={2} style={{ fontFamily: F2, fontSize: 14, color: DARK, marginTop: 10, textAlign: 'center' }}>{s.itemName}{s.itemName && s.tagline ? ' · ' : ''}{s.tagline}</Text></A>
        </>
      )}
    </Shell>
  );
}

function FestivalAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#0F3D2E" dark cta="#FAC775" ctaColor="#0F3D2E">
      {(t) => (
        <>
          <View style={{ height: 84, alignItems: 'center', justifyContent: 'center' }}>
            <Bob active={active} amp={6} ms={1500}><Ionicons name="moon" size={72} color="#FAC775" /></Bob>
            <Bob active={active} amp={5} ms={1100} rot={12} style={{ position: 'absolute', left: -48, top: 8 }}><Ionicons name="sparkles" size={20} color="#FAC775" /></Bob>
            <Bob active={active} amp={5} ms={1300} delay={300} rot={-12} style={{ position: 'absolute', right: -52, top: 20 }}><Ionicons name="sparkles" size={16} color="#fff" /></Bob>
          </View>
          <A t={t} at={0.4}><Text style={{ fontFamily: F1, fontSize: 38, color: '#fff', textAlign: 'center', lineHeight: 42, marginTop: 10 }}>{s.headline}</Text></A>
          {s.tagline ? <A t={t} at={0.8}><Text style={{ fontFamily: F3, fontSize: 14, color: '#C6EBD3', marginTop: 6, textAlign: 'center' }}>{s.tagline}</Text></A> : null}
          {s.discountPct > 0 ? <A t={t} at={1.2}><Text style={{ fontFamily: F1, fontSize: 48, color: '#FAC775', marginTop: 12 }}>{s.discountPct}% OFF</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function HappyHourAd({ s, w, H, active }) {
  const spin = useLoop(active, 9000);
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#2A1F4D" dark cta="#7F77DD" ctaLabel="See deals">
      {(t) => (
        <>
          <A t={t} at={0.3}><Text style={{ fontFamily: F2, fontSize: 12, letterSpacing: 3, color: '#CECBF6' }}>HAPPY HOUR</Text></A>
          <A t={t} at={0.6} style={{ marginTop: 10 }}>
            <View style={{ width: 118, height: 118, borderRadius: 59, borderWidth: 6, borderColor: '#FAC775', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="time-outline" size={60} color="#FAC775" />
              <Animated.View style={{ position: 'absolute', width: 118, height: 118, alignItems: 'center', transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ORANGE, marginTop: -8 }} />
              </Animated.View>
            </View>
          </A>
          <A t={t} at={1}><Text style={{ fontFamily: F1, fontSize: 32, color: '#fff', marginTop: 14 }}>{s.timeText}</Text></A>
          <A t={t} at={1.3}><Text style={{ fontFamily: F1, fontSize: 48, color: '#FAC775', lineHeight: 54 }}>{s.discountPct}% OFF</Text></A>
          {s.tagline ? <A t={t} at={1.6}><Text style={{ fontFamily: F3, fontSize: 13, color: '#CECBF6', textAlign: 'center' }}>{s.tagline}</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function OpeningAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#FFF0E1" cta={ORANGE}>
      {(t) => (
        <>
          <A t={t} at={0.3}><Text style={{ fontFamily: F2, fontSize: 12, letterSpacing: 3, color: MAROON }}>GRAND OPENING</Text></A>
          <Bob active={active} amp={6} ms={1400} style={{ marginTop: 12 }}><Logo s={s} size={100} ring={4} /></Bob>
          <A t={t} at={0.9}><Text numberOfLines={2} style={{ fontFamily: F1, fontSize: 28, color: DARK, textAlign: 'center', marginTop: 12, lineHeight: 32 }}>{s.restaurantName}</Text></A>
          <A t={t} at={1.2} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
            <Ionicons name="location" size={15} color={MAROON} />
            <Text style={{ fontFamily: F3, fontSize: 13, color: '#6B625B', marginLeft: 4 }}>{s.headline || 'Now open near you'}</Text>
          </A>
          <A t={t} at={1.6}><Text style={{ fontFamily: F1, fontSize: 52, color: MAROON, marginTop: 8, lineHeight: 58 }}>{s.discountPct}% OFF</Text></A>
          {s.tagline ? <A t={t} at={1.9}><Text numberOfLines={2} style={{ fontFamily: F3, fontSize: 13, color: '#6B625B', textAlign: 'center' }}>{s.tagline}</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function WeekendAd({ s, w, H, active }) {
  const days = (s.items || []).length ? s.items : ['FRI', 'SAT'];
  return (
    <Shell s={s} w={w} H={H} active={active} bg={DARK} dark>
      {(t) => (
        <>
          <A t={t} at={0.3}><Text numberOfLines={1} style={{ fontFamily: F1, fontSize: 36, color: '#fff' }}>{s.headline || 'Weekend feast'}</Text></A>
          <A t={t} at={0.6} style={{ flexDirection: 'row', marginTop: 10 }}>
            {days.map((d, i) => <View key={i} style={{ backgroundColor: '#FAC775', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 6, marginHorizontal: 4 }}><Text style={{ fontFamily: F2, fontSize: 15, color: DARK }}>{d}</Text></View>)}
          </A>
          <A t={t} at={1.1} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20, alignSelf: 'stretch', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F1, fontSize: 60, color: '#FAC775', lineHeight: 64 }}>{tk(s.price)}</Text>
              {s.tagline ? <Text numberOfLines={3} style={{ fontFamily: F3, fontSize: 13, color: '#E9DCCF' }}>{s.tagline}</Text> : null}
            </View>
            <Bob active={active} amp={6} ms={1300}><Disc photo={(s.photos || [])[0]} size={96} bg="#B5532B" icon="restaurant" color="#FFE1CC" /></Bob>
          </A>
        </>
      )}
    </Shell>
  );
}

function GiftAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#FBEAF0" cta={MAROON} ctaLabel="Claim it">
      {(t) => (
        <>
          <Bob active={active} amp={8} ms={1000} rot={6}><Ionicons name="gift" size={88} color={MAROON} /></Bob>
          <A t={t} at={0.5}><Text style={{ fontFamily: F1, fontSize: 50, color: MAROON, lineHeight: 54 }}>FREE</Text></A>
          <A t={t} at={0.9}><Text numberOfLines={2} style={{ fontFamily: F1, fontSize: 32, color: DARK, textAlign: 'center', lineHeight: 36 }}>{s.itemName}</Text></A>
          {s.tagline ? <A t={t} at={1.3}><Text style={{ fontFamily: F3, fontSize: 14, color: '#72243E', marginTop: 6, textAlign: 'center' }}>{s.tagline}</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function LunchAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#E1F5EE" cta="#0F6E56">
      {(t) => (
        <>
          <A t={t} at={0.3}><Text style={{ fontFamily: F2, fontSize: 12, letterSpacing: 3, color: '#0F6E56' }}>LUNCH BOX</Text></A>
          <A t={t} at={0.6}><Text style={{ fontFamily: F1, fontSize: 78, color: '#085041', lineHeight: 84 }}>{tk(s.price)}</Text></A>
          {s.timeText ? <A t={t} at={1} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, height: 28 }}><Ionicons name="time-outline" size={15} color="#0F6E56" /><Text style={{ fontFamily: F2, fontSize: 12, color: '#0F6E56', marginLeft: 5 }}>{s.timeText}</Text></A> : null}
          <A t={t} at={1.3} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, alignSelf: 'stretch', justifyContent: 'center' }}>
            <Bob active={active} amp={5} ms={1200}><Disc photo={(s.photos || [])[0]} size={88} bg="#5DCAA5" icon="restaurant" color="#04342C" /></Bob>
            {s.tagline ? <Text numberOfLines={4} style={{ flex: 1, fontFamily: F3, fontSize: 14, color: '#085041', marginLeft: 12 }}>{s.tagline}</Text> : null}
          </A>
        </>
      )}
    </Shell>
  );
}

function TopRatedAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg={DARK} dark>
      {(t) => (
        <>
          <Bob active={active} amp={6} ms={1200} rot={5}><Ionicons name="trophy" size={84} color="#FAC775" /></Bob>
          <A t={t} at={0.5}><Text style={{ fontFamily: F1, fontSize: 30, color: '#fff', marginTop: 6 }}>Top rated</Text></A>
          <A t={t} at={0.9}><Text numberOfLines={2} style={{ fontFamily: F1, fontSize: 28, color: '#FAC775', textAlign: 'center', lineHeight: 32 }}>{s.restaurantName}</Text></A>
          <A t={t} at={1.3} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Text style={{ fontFamily: F1, fontSize: 46, color: '#fff', marginRight: 10 }}>{s.rating > 0 ? Number(s.rating).toFixed(1) : '5.0'}</Text>
            <Stars />
          </A>
          {s.ratingCount > 0 ? <A t={t} at={1.5}><Text style={{ fontFamily: F3, fontSize: 12, color: '#E9DCCF' }}>{s.ratingCount} {s.ratingCount === 1 ? 'rating' : 'ratings'}</Text></A> : null}
          {s.tagline ? <A t={t} at={1.7}><Text style={{ fontFamily: F3, fontSize: 13, color: '#E9DCCF', marginTop: 6, textAlign: 'center' }}>{s.tagline}</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function CashbackAd({ s, w, H, active }) {
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#E6F1FB" cta="#185FA5">
      {(t) => (
        <>
          <Bob active={active} amp={6} ms={1200} rot={6}><Ionicons name="wallet" size={80} color="#185FA5" /></Bob>
          <A t={t} at={0.5}><Text style={{ fontFamily: F2, fontSize: 12, letterSpacing: 3, color: '#0C447C', marginTop: 8 }}>PAY ONLINE</Text></A>
          <A t={t} at={0.8}><Text style={{ fontFamily: F1, fontSize: 68, color: '#042C53', lineHeight: 74 }}>{tk(s.price)}</Text></A>
          <A t={t} at={1.1}><Text style={{ fontFamily: F1, fontSize: 30, color: '#185FA5', lineHeight: 34 }}>cashback</Text></A>
          {s.tagline ? <A t={t} at={1.5}><Text style={{ fontFamily: F3, fontSize: 13, color: '#0C447C', marginTop: 8, textAlign: 'center' }}>{s.tagline}</Text></A> : null}
        </>
      )}
    </Shell>
  );
}

function NightAd({ s, w, H, active }) {
  const stars = [[0.12, 0.1, 14, 0], [0.82, 0.16, 12, 500], [0.3, 0.3, 12, 1000], [0.7, 0.42, 14, 300], [0.1, 0.55, 12, 800]];
  return (
    <Shell s={s} w={w} H={H} active={active} bg="#0C1B33" dark>
      {(t) => (
        <>
          {stars.map((x, i) => <Bob key={i} active={active} amp={4} ms={1400} delay={x[3]} style={{ position: 'absolute', left: w * x[0], top: (H - 122) * x[1] }}><Ionicons name="star" size={x[2]} color={i % 2 ? '#FAC775' : '#fff'} /></Bob>)}
          <Bob active={active} amp={6} ms={1600}><Ionicons name="moon" size={76} color="#FAC775" /></Bob>
          <A t={t} at={0.5}><Text style={{ fontFamily: F1, fontSize: 38, color: '#fff', textAlign: 'center', lineHeight: 42, marginTop: 10 }}>{s.headline || 'Midnight cravings?'}</Text></A>
          <A t={t} at={0.9}><Text style={{ fontFamily: F3, fontSize: 15, color: '#B5D4F4', marginTop: 6 }}>{s.timeText || 'Open till 3 AM'}</Text></A>
          {s.tagline ? <A t={t} at={1.3}><Text style={{ fontFamily: F3, fontSize: 13, color: '#B5D4F4', marginTop: 4, textAlign: 'center' }}>{s.tagline}</Text></A> : null}
        </>
      )}
    </Shell>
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
const TPL = { plate: PlateAd, rider: RiderAd, spin: SpinAd, tag: TagAd, flash: FlashAd, coupon: CouponAd, combo: ComboAd, freedelivery: FreeDeliveryAd, bogo: BogoAd, festival: FestivalAd, happyhour: HappyHourAd, opening: OpeningAd, weekend: WeekendAd, gift: GiftAd, lunch: LunchAd, toprated: TopRatedAd, cashback: CashbackAd, night: NightAd };

// Shown once per section (food, grocery, medicine, ride) each time the app is opened from closed.
// The set resets on a cold start, not on resume.
const shown = new Set();
const KIND_OF = { food: 'restaurant', grocery: 'grocery', medicine: 'pharmacy', ride: 'restaurant' };

export default function PopupAd() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { loc } = useBrowseLoc();
  const mode = useMode((st) => st.mode);
  const [slides, setSlides] = useState(null);
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const w = Math.min(width - 56, 340);
  const [fontsOk, fontsErr] = useFonts({
    Fredoka_700Bold: require('../assets/fonts/Fredoka_700Bold.ttf'),
    Fredoka_600SemiBold: require('../assets/fonts/Fredoka_600SemiBold.ttf'),
    Poppins_600SemiBold: require('../assets/fonts/Poppins_600SemiBold.ttf'),
    Poppins_500Medium: require('../assets/fonts/Poppins_500Medium.ttf'),
  });

  useEffect(() => {
    if (!loc || shown.has(mode)) return;
    shown.add(mode);
    let dead = false;
    let finished = false;
    (async () => {
      try {
        const d = await api.get(`/home?lat=${loc.lat}&lng=${loc.lng}&radiusKm=50&kind=${KIND_OF[mode]}&popupMode=${mode}`);
        const logos = (d.restaurants || []).filter((r) => r.logo).slice(0, 6);
        const off = Math.max(0, ...(d.foods || []).map((f) => f.percentOff || (f.discountPrice && f.price ? Math.round((1 - f.discountPrice / f.price) * 100) : 0)));
        const list = [];
        if (mode !== 'ride' && (logos.length || off)) list.push({ kind: 'brand', logos, off });
        (d.popups || []).slice(0, 5).forEach((b) => list.push({ kind: 'banner', ...b }));
        if (!list.length) { finished = true; return; }
        await Promise.all(
          list.flatMap((s) => (s.kind === 'banner' ? [s.image, s.restaurantLogo, ...(s.photos || [])] : s.logos.map((r) => r.logo))).filter(Boolean).map((u) => Image.prefetch(u).catch(() => {}))
        );
        if (!dead) { finished = true; setSlides(list); }
      } catch {}
    })();
    return () => { dead = true; if (!finished) shown.delete(mode); };
  }, [loc?.lat, loc?.lng, mode]);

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

  if (!slides || !(fontsOk || fontsErr)) return null;
  const close = () => setSlides(null);
  const go = (fn) => { close(); setTimeout(fn, 150); };

  const H = (w * 5) / 4;
  const Brand = ({ s }) => (
    <Pressable onPress={() => go(() => router.push('/offers'))} style={{ width: w, height: H, justifyContent: 'center' }}>
      <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 28, padding: 12 }}>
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
              <Text style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 11, textAlign: 'center', letterSpacing: 1 }}>UP TO</Text>
              <Text style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 34, lineHeight: 38, textAlign: 'center' }}>{s.off}% OFF</Text>
            </View>
          ) : (
            <Text style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 26, textAlign: 'center' }}>Hungry? We deliver.</Text>
          )}
          <Text style={{ color: '#fff', opacity: 0.9, marginTop: 14, fontFamily: 'Poppins_600SemiBold', letterSpacing: 1, fontSize: 12 }}>ONLY ON</Text>
          <Text style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 24 }}>Khabar Lagbe</Text>
          <View style={{ marginTop: 14, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 28, height: 46, justifyContent: 'center' }}>
            <Text style={{ color: colors.primary, fontFamily: 'Fredoka_700Bold', fontSize: 15 }}>Order now</Text>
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
        {s.title ? <Text numberOfLines={2} style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 22, lineHeight: 28, textAlign: 'center' }}>{s.title}</Text> : null}
        {s.restaurantId ? (
          <View style={{ marginTop: 12, backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 28, height: 44, justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontFamily: 'Fredoka_700Bold', fontSize: 15 }}>Order now</Text>
          </View>
        ) : null}
      </LinearGradient>
      <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(28,28,30,0.7)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
        <Text style={{ color: '#fff', fontSize: 11, fontFamily: 'Poppins_600SemiBold' }}>Ad</Text>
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
