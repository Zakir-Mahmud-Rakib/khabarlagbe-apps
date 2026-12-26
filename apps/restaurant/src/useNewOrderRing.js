import { useEffect, useRef } from 'react';
import { getSocket } from './socket';
import { startRing, stopRing, play } from './sound';
import { useOrders } from './orders';
import { useAuth } from './store';

// Mounted once (tabs layout). A new order starts a bell that repeats until every waiting order is accepted or rejected.
export default function useNewOrderRing() {
  const token = useAuth((s) => s.token);
  const orders = useOrders((s) => s.orders);
  const silenced = useOrders((s) => s.silenced);
  const load = useOrders((s) => s.load);
  const setSilenced = useOrders((s) => s.setSilenced);
  const waiting = (orders || []).filter((o) => o.status === 'pending').length;

  // a bigger waiting count means a new order came, even if the socket missed it: the ring must be allowed again
  const prevWaiting = useRef(0);
  useEffect(() => {
    if (waiting > prevWaiting.current) setSilenced(false);
    prevWaiting.current = waiting;
  }, [waiting]);

  useEffect(() => {
    if (!token) return;
    load();
    const s = getSocket();
    const onNew = () => {
      setSilenced(false);
      load();
    };
    const onStatus = () => load();
    const onRx = () => { play('new_order'); }; // a new prescription request rings too, for pharmacies
    s?.on('rx:new', onRx);
    s?.on('order:new', onNew);
    s?.on('order:status', onStatus);
    s?.on('connect', load);
    const t = setInterval(load, 15000);
    return () => {
      s?.off('rx:new', onRx);
      s?.off('order:new', onNew);
      s?.off('order:status', onStatus);
      s?.off('connect', load);
      clearInterval(t);
    };
  }, [token]);

  useEffect(() => {
    if (waiting > 0 && !silenced) startRing('new_order');
    else stopRing('new_order');
    return () => {
      stopRing('new_order');
    };
  }, [waiting > 0, silenced]);

  return { waiting, play };
}
