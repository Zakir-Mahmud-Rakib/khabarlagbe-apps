import { useEffect, useRef, useState } from 'react';
import { FlatList, Image, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from './api';
import useBrowseLoc from './useBrowseLoc';
import { colors, gradient } from './theme';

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
          list.flatMap((s) => (s.kind === 'banner' ? [s.image] : s.logos.map((r) => r.logo))).map((u) => Image.prefetch(u).catch(() => {}))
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
    }, 4000);
    return () => clearInterval(t);
  }, [slides, w]);

  if (!slides) return null;
  const close = () => setSlides(null);
  const go = (fn) => { close(); setTimeout(fn, 150); };

  const Brand = ({ s }) => (
    <Pressable onPress={() => go(() => router.push('/offers'))} style={{ width: w }}>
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
            renderItem={({ item }) => (item.kind === 'brand' ? <Brand s={item} /> : <Banner s={item} />)}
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
