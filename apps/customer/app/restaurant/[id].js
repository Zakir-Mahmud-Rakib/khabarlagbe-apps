import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useCart } from '../../src/store';
import CartBar from '../../src/CartBar';
import { Button } from '../../src/ui';
import { colors, radius, shadow, taka } from '../../src/theme';

function FoodSheet({ food, onClose, onAdd }) {
  const [picked, setPicked] = useState({}); // groupTitle -> [option names]
  const [qty, setQty] = useState(1);
  if (!food) return null;

  const toggle = (g, o) =>
    setPicked((p) => {
      const cur = p[g.title] || [];
      if (cur.includes(o.name)) return { ...p, [g.title]: cur.filter((x) => x !== o.name) };
      return { ...p, [g.title]: g.multiple ? [...cur, o.name] : [o.name] };
    });

  const options = food.addonGroups.flatMap((g) =>
    (picked[g.title] || []).map((n) => {
      const o = g.options.find((x) => x.name === n);
      return { group: g.title, name: o.name, price: o.price };
    })
  );
  const missing = food.addonGroups.find((g) => g.required && !(picked[g.title] || []).length);
  const unit = (food.discountPrice ?? food.price) + options.reduce((s, o) => s + o.price, 0);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} />
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', padding: 20 }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>{food.name}</Text>
        {food.description ? <Text style={{ color: colors.muted, marginTop: 4 }}>{food.description}</Text> : null}
        <ScrollView style={{ marginTop: 12 }}>
          {food.addonGroups.map((g) => (
            <View key={g.title} style={{ marginBottom: 14 }}>
              <Text style={{ fontWeight: '800', marginBottom: 6, color: colors.text }}>
                {g.title} {g.required ? <Text style={{ color: colors.danger }}>*</Text> : <Text style={{ color: colors.muted, fontWeight: '400' }}>(optional)</Text>}
              </Text>
              {g.options.map((o) => {
                const on = (picked[g.title] || []).includes(o.name);
                return (
                  <Pressable key={o.name} onPress={() => toggle(g, o)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
                    <Ionicons
                      name={on ? (g.multiple ? 'checkbox' : 'radio-button-on') : g.multiple ? 'square-outline' : 'radio-button-off'}
                      size={22}
                      color={on ? colors.primary : colors.muted}
                    />
                    <Text style={{ flex: 1, marginLeft: 10, color: colors.text }}>{o.name}</Text>
                    {o.price ? <Text style={{ color: colors.muted }}>+{taka(o.price)}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F4', borderRadius: 14, marginRight: 12 }}>
            <Pressable onPress={() => setQty((q) => Math.max(1, q - 1))} style={{ padding: 12 }}>
              <Ionicons name="remove" size={20} color={colors.text} />
            </Pressable>
            <Text style={{ fontWeight: '800', minWidth: 24, textAlign: 'center' }}>{qty}</Text>
            <Pressable onPress={() => setQty((q) => q + 1)} style={{ padding: 12 }}>
              <Ionicons name="add" size={20} color={colors.text} />
            </Pressable>
          </View>
          <Button
            style={{ flex: 1 }}
            title={`Add · ${taka(unit * qty)}`}
            disabled={!!missing}
            onPress={() => onAdd(food, options, qty)}
          />
        </View>
        {missing ? <Text style={{ color: colors.danger, marginTop: 8, textAlign: 'center' }}>Choose {missing.title} to continue</Text> : null}
      </View>
    </Modal>
  );
}

export default function RestaurantScreen() {
  const { id, food: focusFood } = useLocalSearchParams();
  const scrollRef = useRef(null);
  const pos = useRef({ sections: {}, foods: {} }); // layout offsets, to scroll to a tapped dish
  const router = useRouter();
  const add = useCart((s) => s.add);
  const clear = useCart((s) => s.clear);
  const conflicts = useCart((s) => s.conflicts);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(null);

  useEffect(() => {
    api
      .get(`/restaurants/${id}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!data || !focusFood) return;
    const t = setTimeout(() => {
      const f = pos.current.foods[focusFood];
      if (!f) return;
      const y = (pos.current.sections[f.cat] || 0) + f.y;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 140), animated: true });
    }, 350);
    return () => clearTimeout(t);
  }, [data, focusFood]);

  if (error) return <Text style={{ padding: 40, textAlign: 'center', color: colors.danger }}>{error}</Text>;
  if (!data) return <ActivityIndicator color={colors.primary} style={{ marginTop: 100 }} />;

  const { restaurant: r, menu } = data;

  const doAdd = (food, options = [], qty = 1) => {
    const go = () => {
      add(r, food, options, qty);
      setSheet(null);
    };
    if (conflicts(r._id)) {
      Alert.alert('Start a new cart?', 'Your cart has items from another restaurant. Clear it and add this item?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear & add',
          style: 'destructive',
          onPress: () => {
            clear();
            go();
          },
        },
      ]);
    } else go();
  };

  const onPlus = (food) => {
    if (!r.isOpen) return Alert.alert('Closed', 'This restaurant is closed right now.');
    if (food.addonGroups?.length) setSheet(food);
    else doAdd(food);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 110 }}>
        {r.cover ? (
          <Image source={{ uri: r.cover }} style={{ height: 190, width: '100%' }} />
        ) : (
          <View style={{ height: 150, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="restaurant" size={48} color={colors.primary} />
          </View>
        )}
        <Pressable
          onPress={() => router.back()}
          style={[{ position: 'absolute', top: 52, left: 16, backgroundColor: '#fff', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, shadow]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <View style={[{ marginHorizontal: 16, marginTop: -32, marginBottom: 8, padding: 16, backgroundColor: '#fff', borderRadius: radius.lg }, shadow]}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{r.name}</Text>
          {r.description ? <Text style={{ color: colors.muted, marginTop: 4 }}>{r.description}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
            <Ionicons name="star" size={15} color="#F5A623" />
            <Text style={{ marginLeft: 4, fontWeight: '700' }}>{r.ratingCount ? r.rating.toFixed(1) : 'New'}</Text>
            <Ionicons name="time-outline" size={15} color={colors.muted} style={{ marginLeft: 14 }} />
            <Text style={{ marginLeft: 4, color: colors.muted }}>{r.avgPrepMinutes} min prep</Text>
            {r.minOrder ? <Text style={{ marginLeft: 14, color: colors.muted }}>Min {taka(r.minOrder)}</Text> : null}
          </View>
          {!r.isOpen && (
            <View style={{ backgroundColor: '#FDECEC', padding: 10, borderRadius: radius.sm, marginTop: 12 }}>
              <Text style={{ color: colors.danger, fontWeight: '700' }}>Closed right now</Text>
            </View>
          )}
        </View>

        {Object.keys(menu).length === 0 && <Text style={{ textAlign: 'center', color: colors.muted, marginTop: 20 }}>Menu coming soon</Text>}
        {Object.entries(menu).map(([cat, foods]) => (
          <View key={cat} style={{ paddingHorizontal: 16, marginBottom: 8 }} onLayout={(e) => (pos.current.sections[cat] = e.nativeEvent.layout.y)}>
            <Text style={{ fontSize: 18, fontWeight: '800', marginVertical: 10, color: colors.text }}>{cat}</Text>
            {foods.map((f) => (
              <View
                key={f._id}
                onLayout={(e) => (pos.current.foods[f._id] = { cat, y: e.nativeEvent.layout.y })}
                style={[{ flexDirection: 'row', alignItems: 'center', padding: 10, marginBottom: 12, borderRadius: radius.md, backgroundColor: focusFood === f._id ? colors.primarySoft : '#fff' }, shadow]}
              >
                <View style={{ flex: 1, paddingHorizontal: 4, paddingRight: 12 }}>
                  <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text }}>{f.name}</Text>
                  {f.description ? (
                    <Text style={{ color: colors.muted, marginTop: 2 }} numberOfLines={2}>
                      {f.description}
                    </Text>
                  ) : null}
                  <View style={{ flexDirection: 'row', marginTop: 6, alignItems: 'center' }}>
                    <Text style={{ fontWeight: '800', fontSize: 16, color: colors.primary }}>{taka(f.discountPrice ?? f.price)}</Text>
                    {f.discountPrice != null && f.discountPrice < f.price ? (
                      <Text style={{ marginLeft: 8, color: colors.muted, textDecorationLine: 'line-through' }}>{taka(f.price)}</Text>
                    ) : null}
                  </View>
                </View>
                {f.image ? <Image source={{ uri: f.image }} style={{ width: 88, height: 88, borderRadius: 18 }} /> : null}
                <Pressable
                  onPress={() => onPlus(f)}
                  style={{ alignSelf: 'center', marginLeft: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: '#A05010', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}
                >
                  <Ionicons name="add" size={22} color="#fff" />
                </Pressable>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
      <CartBar />
      <FoodSheet key={sheet?._id || 'none'} food={sheet} onClose={() => setSheet(null)} onAdd={doAdd} />
    </View>
  );
}
