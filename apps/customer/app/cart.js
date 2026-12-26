import { FlatList, Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, useCart } from '../src/store';
import { Button } from '../src/ui';
import { colors, taka } from '../src/theme';
import { isGrocery, stepOf, minQty, maxQty, qtyText, unitText } from '../src/units';
import { useKind, shopKind } from '../src/kind';

export default function Cart() {
  const router = useRouter();
  const { items, restaurant, setQty, clear } = useCart();
  useKind(shopKind(restaurant?.kind));
  const token = useAuth((s) => s.token);
  const subtotal = items.reduce((s, x) => s + x.unitPrice * x.quantity, 0);
  const minOrder = restaurant?.minOrder || 0;
  const belowMin = minOrder > 0 && subtotal < minOrder;

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18, paddingTop: 52 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>Your cart</Text>
          {restaurant ? <Text style={{ color: colors.muted }}>{restaurant.name}</Text> : null}
        </View>
        {items.length ? (
          <Pressable onPress={clear}>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Clear</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.back()} style={{ marginLeft: 16 }}>
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(x) => x.key}
        contentContainerStyle={{ paddingHorizontal: 18 }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 80 }}>
            <Ionicons name="bag-outline" size={56} color={colors.muted} />
            <Text style={{ color: colors.muted, marginTop: 10 }}>Your cart is empty</Text>
          <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>Add items from a store to get started</Text><Pressable onPress={() => router.back()} style={{ marginTop: 18, backgroundColor: colors.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 14 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Browse restaurants</Text></Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            {item.image ? <Image source={{ uri: item.image }} style={{ width: 56, height: 56, borderRadius: 12, marginRight: 12 }} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{item.name}</Text>
              {item.options.length ? (
                <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={2}>
                  {item.options.map((o) => o.name).join(', ')}
                </Text>
              ) : null}
              {isGrocery(item) ? <Text style={{ color: colors.muted, fontSize: 12 }}>{taka(item.unitPrice)} / {unitText(item)}</Text> : null}
              <Text style={{ fontWeight: '800', marginTop: 4, color: colors.text }}>{taka(item.unitPrice * item.quantity)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F4', borderRadius: 12 }}>
              <Pressable onPress={() => setQty(item.key, item.quantity - stepOf(item) < minQty(item) ? 0 : item.quantity - stepOf(item))} style={{ padding: 9 }}>
                <Ionicons name={item.quantity - stepOf(item) < minQty(item) ? 'trash-outline' : 'remove'} size={18} color={item.quantity - stepOf(item) < minQty(item) ? colors.danger : colors.text} />
              </Pressable>
              <Text style={{ fontWeight: '800', minWidth: 20, textAlign: 'center' }}>{qtyText(item, item.quantity)}</Text>
              <Pressable onPress={() => setQty(item.key, Math.min(maxQty(item), item.quantity + stepOf(item)))} style={{ padding: 9 }}>
                <Ionicons name="add" size={18} color={colors.text} />
              </Pressable>
            </View>
          </View>
        )}
      />

      {items.length ? (
        <View style={{ padding: 18, borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ color: colors.muted, fontSize: 15 }}>Subtotal</Text>
            <Text style={{ fontWeight: '800', fontSize: 16 }}>{taka(subtotal)}</Text>
          </View>
          {belowMin ? <Text style={{ color: colors.danger, marginBottom: 10, fontWeight: '600' }}>Minimum order is {taka(minOrder)}. Add {taka(minOrder - subtotal)} more to continue.</Text> : null}
          <Button
            title="Checkout"
            disabled={belowMin}
            onPress={() => {
              router.back();
              setTimeout(() => (token ? router.push('/checkout') : router.push({ pathname: '/login', params: { next: '/checkout' } })), 50);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
