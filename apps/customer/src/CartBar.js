import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from './store';
import { colors, shadow, taka } from './theme';

// Floating "View cart" bar shown while the cart has items.
export default function CartBar({ bottom = 12 }) {
  const router = useRouter();
  const count = useCart((s) => s.items.reduce((n, x) => n + x.quantity, 0));
  const total = useCart((s) => s.items.reduce((n, x) => n + x.unitPrice * x.quantity, 0));
  const closed = useCart((s) => s.restaurant && s.restaurant.isOpen === false);
  if (!count) return null;
  return (
    <Pressable
      onPress={() => router.push('/cart')}
      style={[
        {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom,
          height: 60,
          borderRadius: 20,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 18,
          paddingRight: 8,
        },
        shadow,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name="bag-handle" size={20} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '700', marginLeft: 8 }}>{count} item{count > 1 ? 's' : ''}</Text>
      </View>
      <View style={{ height: 44, paddingHorizontal: 16, borderRadius: 14, backgroundColor: '#fff', justifyContent: 'center' }}>
        <Text style={{ color: colors.primary, fontWeight: '800' }}>{closed ? 'Schedule order' : 'View cart'} · {taka(total)}</Text>
      </View>
    </Pressable>
  );
}
