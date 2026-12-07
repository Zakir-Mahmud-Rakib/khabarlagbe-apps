import { useEffect, useState } from 'react';
import { useLoc } from './store';
import { addressFor, getLocation } from './location';

// Location used to list restaurants: the place the customer picked, otherwise GPS (or Dhaka if GPS is off).
export default function useBrowseLoc() {
  const manual = useLoc((s) => s.loc);
  const [gps, setGps] = useState(null);

  const readGps = async () => {
    const l = await getLocation();
    const label = l.denied ? 'Dhaka (location off)' : (await addressFor(l)) || 'Current location';
    const v = { lat: l.lat, lng: l.lng, label, denied: !!l.denied };
    setGps(v);
    return v;
  };

  useEffect(() => {
    if (manual || gps) return;
    readGps();
  }, [manual]);

  return { loc: manual || gps, useGpsNow: readGps };
}
