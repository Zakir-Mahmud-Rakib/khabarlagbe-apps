import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useCart } from '../../src/store';
import CartBar from '../../src/CartBar';
import { Button } from '../../src/ui';
import { colors, radius, shadow, taka } from '../../src/theme';
import { isGrocery, isFractional, stepOf, minQty, maxQty, outOfStock, unitText, qtyText } from '../../src/units';
import { useKind, shopKind } from '../../src/kind';

function FoodSheet({ food, onClose, onAdd }) {
  const [picked, setPicked] = useState({}); // groupTitle -> [option names]
  const [qty, setQty] = useState(food ? minQty(food) : 1);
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
        {isGrocery(food) ? <Text style={{ color: colors.muted, marginTop: 4 }}>{food.brand ? `${food.brand} · ` : ''}{taka(food.discountPrice ?? food.price)} / {unitText(food)}{food.stock != null && food.stock > 0 && food.stock <= 10 ? ` · only ${food.stock} left` : ''}</Text> : null}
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
            <Pressable onPress={() => setQty((q) => Math.max(minQty(food), q - stepOf(food)))} style={{ padding: 12 }}>
              <Ionicons name="remove" size={20} color={colors.text} />
            </Pressable>
            <Text style={{ fontWeight: '800', minWidth: isGrocery(food) ? 64 : 24, textAlign: 'center' }}>{qtyText(food, qty)}</Text>
            <Pressable onPress={() => setQty((q) => Math.min(maxQty(food), q + stepOf(food)))} style={{ padding: 12 }}>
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

const GAP = 12;

// "+" button: solid on image cards, outlined on list rows
function PlusBtn({ onPress, solid, size = 40 }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={[
        { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? '#fff' : '#fff', borderWidth: solid ? 0 : 1.5, borderColor: colors.border },
        solid ? shadow : null,
      ]}
    >
      <Ionicons name="add" size={size * 0.55} color={colors.primary} />
    </Pressable>
  );
}

function Price({ f, size = 16 }) {
  const has = f.discountPrice != null && f.discountPrice < f.price;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
      <Text style={{ fontWeight: '800', fontSize: size, color: colors.primary }}>{taka(f.discountPrice ?? f.price)}</Text>
      {isGrocery(f) ? <Text style={{ color: colors.muted, fontSize: size - 3, marginLeft: 3 }}>/ {unitText(f)}</Text> : null}
      {has ? <Text style={{ marginLeft: 8, color: colors.muted, textDecorationLine: 'line-through' }}>{taka(f.price)}</Text> : null}
      {outOfStock(f) ? <Text style={{ marginLeft: 8, color: colors.danger, fontWeight: '800', fontSize: 12 }}>Out of stock</Text> : null}
    </View>
  );
}

export default function RestaurantScreen() {
  const { id, food: focusFood } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const scrollRef = useRef(null);
  const pos = useRef({ wrap: 0, sections: {}, foods: {} }); // layout offsets, to scroll to a tapped dish or tab
  const router = useRouter();
  const add = useCart((s) => s.add);
  const clear = useCart((s) => s.clear);
  const conflicts = useCart((s) => s.conflicts);
  const [data, setData] = useState(null);
  useKind(shopKind(data?.restaurant?.kind));
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('Popular');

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
      const y = pos.current.wrap + (pos.current.sections[f.cat] || 0) + f.y;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
    }, 350);
    return () => clearTimeout(t);
  }, [data, focusFood]);

  if (error) return <Text style={{ padding: 40, textAlign: 'center', color: colors.danger }}>{error}</Text>;
  if (!data) return <ActivityIndicator color={colors.primary} style={{ marginTop: 100 }} />;

  const { restaurant: r, menu } = data;
  const allFoods = Object.values(menu).flat();
  const popular = allFoods.filter((f) => f.isPopular);
  const cats = Object.keys(menu);
  const tabs = [...(popular.length ? ['Popular'] : []), ...cats];
  const q = query.trim().toLowerCase();
  const found = q ? allFoods.filter((f) => `${f.name} ${f.description || ''} ${f.category || ''}`.toLowerCase().includes(q)) : [];
  const cardW = (width - 32 - GAP) / 2;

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
    if (outOfStock(food)) return Alert.alert('Out of stock', `${food.name} is not available right now.`);
    if (food.addonGroups?.length || isFractional(food)) setSheet(food);
    else doAdd(food);
  };

  const goTab = (name) => {
    setActive(name);
    const y = pos.current.wrap + (pos.current.sections[name] || 0);
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 56), animated: true });
  };

  const onScroll = (e) => {
    const y = e.nativeEvent.contentOffset.y + 120;
    let cur = tabs[0];
    for (const t of tabs) if (pos.current.wrap + (pos.current.sections[t] ?? 1e9) <= y) cur = t;
    if (cur && cur !== active) setActive(cur);
  };

  // Tapping anywhere on a dish works like its + button (opens the sheet when it has options).
  const Row = ({ f, cat }) => (
    <Pressable
      onPress={() => onPlus(f)}
      onLayout={cat ? (e) => (pos.current.foods[f._id] = { cat, y: e.nativeEvent.layout.y }) : undefined}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: focusFood === f._id || pressed ? colors.primarySoft : 'transparent' })}
    >
      {f.image ? (
        <Image source={{ uri: f.image }} style={{ width: 96, height: 96, borderRadius: radius.sm + 4, backgroundColor: colors.primarySoft }} />
      ) : (
        <View style={{ width: 96, height: 96, borderRadius: radius.sm + 4, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="fast-food-outline" size={30} color={colors.primary} />
        </View>
      )}
      <View style={{ flex: 1, marginLeft: 14, minHeight: 96, justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }} numberOfLines={2}>{f.name}</Text>
          {f.description ? <Text style={{ color: colors.muted, marginTop: 2, fontSize: 13 }} numberOfLines={2}>{f.description}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Price f={f} />
          <PlusBtn onPress={() => onPlus(f)} />
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView ref={scrollRef} stickyHeaderIndices={[2]} scrollEventThrottle={100} onScroll={onScroll} contentContainerStyle={{ paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
        {r.cover ? (
          <Image source={{ uri: r.cover }} style={{ height: 200, width: '100%' }} />
        ) : (
          <View style={{ height: 150, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="restaurant" size={48} color={colors.primary} />
          </View>
        )}

        {/* info card */}
        <View style={[{ marginHorizontal: 16, marginTop: -36, marginBottom: 12, padding: 16, backgroundColor: '#fff', borderRadius: radius.lg }, shadow]}>
          <View style={{ flexDirection: 'row' }}>
            {r.logo ? (
              <Image source={{ uri: r.logo }} style={{ width: 68, height: 68, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' }} />
            ) : (
              <View style={{ width: 68, height: 68, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="restaurant" size={28} color={colors.primary} />
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <Text style={{ flex: 1, fontSize: 21, fontWeight: '800', color: colors.text }} numberOfLines={2}>{r.name}</Text>
                <View style={{ marginLeft: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: r.isOpen ? '#E6F7EE' : '#FDECEC' }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.4, color: r.isOpen ? colors.success : colors.danger }}>{r.isOpen ? 'OPEN' : 'CLOSED'}</Text>
                </View>
              </View>
              {r.address ? <Text style={{ color: colors.muted, marginTop: 2 }} numberOfLines={1}>{r.address}</Text> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                <Ionicons name="star" size={14} color={colors.accent} />
                <Text style={{ marginLeft: 4, fontWeight: '800', color: colors.text }}>{r.ratingCount ? r.rating.toFixed(1) : 'New'}</Text>
                <Text style={{ marginLeft: 12, color: colors.muted }}>{r.avgPrepMinutes} min</Text>
                {r.minOrder ? <Text style={{ marginLeft: 12, color: colors.muted }}>Min {taka(r.minOrder)}</Text> : null}
              </View>
            </View>
          </View>
          {r.description ? <Text style={{ color: colors.muted, marginTop: 12 }} numberOfLines={3}>{r.description}</Text> : null}
          {!r.isOpen && (
            <View style={{ backgroundColor: '#FFF3D6', borderWidth: 1, borderColor: '#F1DD9B', padding: 10, borderRadius: radius.sm, marginTop: 12 }}>
              <Text style={{ color: '#8A5A00', fontWeight: '800' }}>Closed right now</Text>
              <Text style={{ color: '#8A5A00', marginTop: 2, fontSize: 12 }}>You can still order for later. Add items, then pick a delivery time at checkout.</Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, height: 48, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.field, paddingHorizontal: 16 }}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={`Search in ${r.name}`}
              placeholderTextColor={colors.muted}
              style={{ flex: 1, marginLeft: 10, fontSize: 15, color: colors.text }}
              returnKeyType="search"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* sticky category tabs */}
        <View style={{ backgroundColor: colors.page, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          {q || !tabs.length ? (
            <View style={{ height: 8 }} />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
              {tabs.map((t) => {
                const on = active === t;
                return (
                  <Pressable key={t} onPress={() => goTab(t)} style={{ paddingVertical: 14, marginRight: 24, borderBottomWidth: 3, borderBottomColor: on ? colors.primary : 'transparent' }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: on ? colors.text : colors.muted }}>{t}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <View style={{ paddingHorizontal: 16 }} onLayout={(e) => (pos.current.wrap = e.nativeEvent.layout.y)}>
          {q ? (
            <View>
              <Text style={{ fontSize: 20, fontWeight: '800', marginTop: 16, marginBottom: 4, color: colors.text }}>
                {found.length} result{found.length === 1 ? '' : 's'}
              </Text>
              {found.length === 0 && <Text style={{ color: colors.muted, marginTop: 10 }}>Nothing matches "{query.trim()}". Try another word.</Text>}
              {found.map((f) => <Row key={f._id} f={f} />)}
            </View>
          ) : (
            <>
              {allFoods.length === 0 && <Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24 }}>Menu coming soon</Text>}

              {popular.length > 0 && (
                <View onLayout={(e) => (pos.current.sections.Popular = e.nativeEvent.layout.y)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 12 }}>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>Popular</Text>
                    <Ionicons name="star" size={18} color={colors.accent} style={{ marginLeft: 6 }} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {popular.map((f) => (
                      <Pressable key={f._id} onPress={() => onPlus(f)} style={{ width: cardW, marginBottom: 18 }}>
                        <View>
                          {f.image ? (
                            <Image source={{ uri: f.image }} style={{ width: cardW, height: cardW * 0.95, borderRadius: radius.md, backgroundColor: colors.primarySoft }} />
                          ) : (
                            <View style={{ width: cardW, height: cardW * 0.95, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                              <Ionicons name="fast-food-outline" size={36} color={colors.primary} />
                            </View>
                          )}
                          <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
                            <PlusBtn solid size={44} onPress={() => onPlus(f)} />
                          </View>
                        </View>
                        <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginTop: 8 }} numberOfLines={1}>{f.name}</Text>
                        <Price f={f} size={15} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              {cats.map((cat) => (
                <View key={cat} onLayout={(e) => (pos.current.sections[cat] = e.nativeEvent.layout.y)}>
                  <Text style={{ fontSize: 22, fontWeight: '800', marginTop: 20, marginBottom: 2, color: colors.text }}>{cat}</Text>
                  {menu[cat].map((f) => <Row key={f._id} f={f} cat={cat} />)}
                </View>
              ))}
            </>
          )}
        </View>
      </ScrollView>

      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Back"
        style={[{ position: 'absolute', top: 48, left: 16, backgroundColor: '#fff', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, shadow]}
      >
        <Ionicons name="chevron-back" size={22} color={colors.text} />
      </Pressable>
      <CartBar />
      <FoodSheet key={sheet?._id || 'none'} food={sheet} onClose={() => setSheet(null)} onAdd={doAdd} />
    </View>
  );
}
