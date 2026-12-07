import { useEffect, useRef, useState } from 'react';
import { FlatList, Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

// Rotating promo banners (ads the admin sells). Tap opens the restaurant / dish.
export default function Banners({ banners }) {
  const router = useRouter();
  const { width: screenW } = useWindowDimensions();
  const w = screenW - 32;
  const h = (w * 6) / 16; // upload banners at 1200 x 450
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const n = banners.length;

  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => {
      setI((cur) => {
        const next = (cur + 1) % n;
        ref.current?.scrollToOffset({ offset: next * w, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(t);
  }, [n, w]);

  if (!n) return null;

  const open = (b) => {
    if (!b.restaurantId) return;
    router.push({ pathname: '/restaurant/[id]', params: { id: b.restaurantId, ...(b.foodId ? { food: b.foodId } : {}) } });
  };

  return (
    <View style={{ marginHorizontal: 16, marginBottom: 6 }}>
      <FlatList
        ref={ref}
        data={banners}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(b) => b._id}
        getItemLayout={(_, k) => ({ length: w, offset: w * k, index: k })}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / w))}
        style={{ width: w, borderRadius: 18 }}
        renderItem={({ item }) => (
          <Pressable onPress={() => open(item)} style={{ width: w, height: h, borderRadius: 18, overflow: 'hidden', backgroundColor: '#eee' }}>
            <Image source={{ uri: item.image }} style={{ width: w, height: h }} resizeMode="cover" />
          </Pressable>
        )}
      />
      <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(28,28,30,0.7)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
        <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Ad</Text>
      </View>
      {n > 1 && (
        <View style={{ position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center' }}>
          {banners.map((b, k) => (
            <View
              key={b._id}
              style={{ height: 7, width: k === i ? 20 : 7, borderRadius: 4, marginHorizontal: 3, backgroundColor: k === i ? '#fff' : 'rgba(255,255,255,0.6)' }}
            />
          ))}
        </View>
      )}
    </View>
  );
}
