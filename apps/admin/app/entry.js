import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import SubScreen from '../src/SubScreen';
import { Card } from '../src/ui';
import { colors } from '../src/theme';

const OPTIONS = [
  { kind: 'restaurant', icon: 'storefront', tint: colors.primary, bg: colors.primarySoft, title: 'Pay a restaurant', sub: 'Money we send to a restaurant' },
  { kind: 'collect', icon: 'cash', tint: '#0A6B37', bg: '#DDF3E6', title: 'Rider handed in cash', sub: 'Daily cash collection' },
  { kind: 'payout', icon: 'bicycle', tint: '#0F6E56', bg: '#E1F5EE', title: 'Pay a rider', sub: 'Monthly earnings payout' },
  { kind: 'expense', icon: 'arrow-up', tint: '#B3282D', bg: '#FCEBEB', title: 'Company expense', sub: 'Rent, salary, marketing, hosting' },
  { kind: 'income', icon: 'arrow-down', tint: '#0A6B37', bg: '#DDF3E6', title: 'Other income', sub: 'Money in that is not an order' },
];

export default function Entry() {
  const router = useRouter();
  return (
    <SubScreen title="New entry">
      <Card style={{ paddingVertical: 4 }}>
        {OPTIONS.map((o) => (
          <Pressable key={o.kind} onPress={() => router.replace({ pathname: '/entry-form', params: { kind: o.kind } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: o.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={o.icon} size={24} color={o.tint} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{o.title}</Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>{o.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </Card>
    </SubScreen>
  );
}
