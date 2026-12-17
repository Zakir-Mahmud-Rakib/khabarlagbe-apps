import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from './api';
import { colors } from './theme';

// Small sponsored strip under the order map. Hidden when no ad is running.
export function useTrackingAd() {
  const [ad, setAd] = useState(null);
  useEffect(() => { api.get('/tracking-ad').then((d) => setAd(d.ad)).catch(() => {}); }, []);
  return ad;
}

export default function TrackingAd({ ad }) {
  const router = useRouter();
  if (!ad) return null;
  const open = () => {
    if (ad.restaurantId) router.push({ pathname: '/restaurant/[id]', params: { id: ad.restaurantId, ...(ad.foodId ? { food: ad.foodId } : {}) } });
    else if (ad.link) Linking.openURL(ad.link).catch(() => {});
  };
  return (
    <Pressable onPress={open} style={{ marginHorizontal: 16, marginTop: 8, height: 64, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }}>
      {ad.image ? <Image source={{ uri: ad.image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ margin: 'auto', fontWeight: '800', color: colors.text }}>{ad.title}</Text>}
      <Text style={{ position: 'absolute', right: 6, top: 4, fontSize: 9, color: '#fff', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 5, borderRadius: 6 }}>Ad</Text>
    </Pressable>
  );
}
