import { MaterialCommunityIcons } from '@expo/vector-icons';

const NAMES = { cng: 'rickshaw', auto: 'rickshaw-electric', moto: 'motorbike', car: 'car', micro: 'van-passenger', van: 'bus-side', ambulance: 'ambulance', bike: 'bicycle' };

import { Image } from 'react-native';

const PICS = {
  cng: require('../assets/vehicles/cng.webp'),
  auto: require('../assets/vehicles/auto.webp'),
  moto: require('../assets/vehicles/moto.webp'),
  car: require('../assets/vehicles/car.webp'),
  micro: require('../assets/vehicles/micro.webp'),
  van: require('../assets/vehicles/van.webp'),
  ambulance: require('../assets/vehicles/ambulance.webp'),
};

// The vehicle picture. Types the admin adds with another icon name still get a line icon.
export default function RideIcon({ name, size = 28, color }) {
  if (PICS[name]) return <Image source={PICS[name]} style={{ width: Math.round(size * 2.3), height: Math.round(size * 1.6) }} resizeMode="contain" />;
  return <MaterialCommunityIcons name={NAMES[name] || 'car'} size={size} color={color} />;
}

// Shown when the app can not reach the server (and to guests): the same 7 types the server starts with.
export const DEFAULT_TYPES = [
  { _id: 'cng', name: 'CNG', nameBn: 'সিএনজি', icon: 'cng', seats: 5 },
  { _id: 'auto', name: 'Auto-rickshaw', nameBn: 'অটো রিক্সা', icon: 'auto', seats: 2 },
  { _id: 'moto', name: 'Motorbike', nameBn: 'মোটরবাইক', icon: 'moto', seats: 1 },
  { _id: 'car', name: 'Private car', nameBn: 'প্রাইভেট কার', icon: 'car', seats: 4 },
  { _id: 'micro', name: 'Microbus', nameBn: 'মাইক্রোবাস', icon: 'micro', seats: 7 },
  { _id: 'van', name: 'Hiace', nameBn: 'হায়েস', icon: 'van', seats: 10 },
  { _id: 'ambulance', name: 'Ambulance', nameBn: 'অ্যাম্বুলেন্স', icon: 'ambulance', seats: 2, showSeats: false },
];

// "4 seats", "12-14 seats", or nothing for an ambulance (nobody needs the count there).
export const seatLabel = (v, t) => (v.showSeats === false ? '' : `${v.seatsText || v.seats} ${t('seats')}`);
