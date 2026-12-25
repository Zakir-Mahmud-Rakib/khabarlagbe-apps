import { useEffect, useState } from 'react';
import { api } from './api';
import OsmMap from './OsmMap';

// Road route between two fixed points ({lat,lng}) -> [[lat,lng],...] or null. One server call per pair
// (the server caches it too), so opening a tracking screen costs a single Routes lookup.
export default function useRoute(a, b) {
  const [pts, setPts] = useState(null);
  const k = a && b ? `${a.lat},${a.lng},${b.lat},${b.lng}` : '';
  useEffect(() => {
    if (!k) return setPts(null);
    let dead = false;
    api
      .get(`/geo/route?fromLat=${a.lat}&fromLng=${a.lng}&toLat=${b.lat}&toLng=${b.lng}`)
      .then((r) => !dead && setPts(r && r.road ? r.points : null))
      .catch(() => {});
    return () => { dead = true; };
  }, [k]);
  return pts;
}

// OsmMap that also draws the road between `from` and `to` when the server can work it out.
export function RoutedMap({ from, to, ...rest }) {
  const route = useRoute(from, to);
  return <OsmMap {...rest} route={route} />;
}
