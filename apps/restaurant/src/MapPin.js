import { useRef } from 'react';
import { View } from 'react-native';
import OsmMap from './OsmMap';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// Foodi-style picker: drag the map, the pin stays in the centre. onChange fires when the map stops moving.
export default function MapPin({ value, onChange, height = 220 }) {
  const first = useRef(value);
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#eee' }}>
      <OsmMap center={first.current} zoom={17} pick onMoveEnd={onChange} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="location-sharp" size={40} color={colors.danger} style={{ marginBottom: 36 }} />
      </View>
    </View>
  );
}
