import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/ui';
import { colors, taka } from '../src/theme';

const NAMES = { cash: 'Cash', bkash: 'bKash', nagad: 'Nagad', bank: 'Bank', other: 'Other' };

export default function Recorded() {
  const p = useLocalSearchParams();
  const router = useRouter();
  const left = p.left === '' || p.left == null ? null : Number(p.left);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: '#DDF3E6', alignItems: 'center', justifyContent: 'center', borderWidth: 14, borderColor: 'rgba(31,138,76,0.10)' }}>
          <Ionicons name="checkmark" size={56} color="#0A6B37" />
        </View>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 32 }}>Recorded</Text>
        <Text style={{ fontSize: 16, color: colors.text, marginTop: 8, textAlign: 'center' }}>{p.line}</Text>
        <Text style={{ color: colors.muted, marginTop: 4 }}>{NAMES[p.method] || p.method} · saved in the ledger</Text>
        {left != null && (
          <View style={{ marginTop: 24, backgroundColor: '#fff', borderRadius: 20, paddingVertical: 16, paddingHorizontal: 24, alignItems: 'center' }}>
            <Text style={{ fontSize: 12, color: colors.muted }}>We still owe {p.who}</Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text }}>{taka(left)}</Text>
          </View>
        )}
      </View>
      <View style={{ padding: 16, gap: 12 }}>
        <Button title="Done" onPress={() => router.replace('/money')} />
        <Button title="Add another entry" variant="outline" onPress={() => router.replace('/entry')} />
      </View>
    </SafeAreaView>
  );
}
