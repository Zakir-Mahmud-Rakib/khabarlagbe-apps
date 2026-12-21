import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import OrdersList from '../src/OrdersList';
import { colors } from '../src/theme';
import { useKind } from '../src/kind';

// Profile > Order history: food, grocery and medicine orders all together.
export default function OrderHistory() {
  useKind();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <OrdersList all />
      <Pressable onPress={() => router.back()} style={{ position: 'absolute', top: 52, right: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}>
        <Ionicons name="close" size={22} color={colors.text} />
      </Pressable>
    </View>
  );
}
