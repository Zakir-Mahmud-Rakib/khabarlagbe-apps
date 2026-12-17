import { useRef, useState } from 'react';
import { ActivityIndicator, Animated, PanResponder, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// Slide to confirm, so a pocket tap can never mark an order picked up or delivered.
export default function SlideButton({ label, onComplete, loading }) {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  const max = Math.max(0, w - 60);
  const cb = useRef(onComplete);
  cb.current = onComplete;
  const maxRef = useRef(0);
  maxRef.current = max;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => x.setValue(Math.min(Math.max(0, g.dx), maxRef.current)),
      onPanResponderRelease: (_, g) => {
        if (g.dx > maxRef.current * 0.8) {
          Animated.timing(x, { toValue: maxRef.current, duration: 80, useNativeDriver: false }).start(() => {
            cb.current();
            setTimeout(() => x.setValue(0), 600);
          });
        } else Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
      },
    })
  ).current;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 60, borderRadius: 30, backgroundColor: colors.primary, justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16, textAlign: 'center', marginLeft: 48 }}>{label}</Text>
      <Animated.View {...pan.panHandlers} style={{ position: 'absolute', left: 6, width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', transform: [{ translateX: x }] }}>
        {loading ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="chevron-forward" size={26} color={colors.primary} />}
      </Animated.View>
    </View>
  );
}
