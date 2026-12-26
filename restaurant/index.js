import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { registerRootComponent } from 'expo';
import * as SecureStore from 'expo-secure-store';

// TEST START SCREEN: shows a plain screen first. Tap START to load the real app.
// If the plain screen shows, the phone side is fine. If the app closes after START, the problem is inside the app code.
const KEY = 'lastCrash';
try {
  const prev = global.ErrorUtils && global.ErrorUtils.getGlobalHandler && global.ErrorUtils.getGlobalHandler();
  global.ErrorUtils && global.ErrorUtils.setGlobalHandler((e, fatal) => {
    try { SecureStore.setItem(KEY, String((e && (e.stack || e.message)) || e).slice(0, 1800)); } catch {}
    if (prev) prev(e, fatal);
  });
} catch {}

let last = null;
try {
  last = SecureStore.getItem(KEY);
  if (last) SecureStore.deleteItemAsync(KEY).catch(() => {});
} catch {}

class Guard extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (this.state.err) return <Show title="App error" text={String(this.state.err.stack || this.state.err.message || this.state.err)} />;
    return this.props.children;
  }
}

const Show = ({ title, text }) => (
  <View style={{ flex: 1, backgroundColor: '#fff', padding: 24, paddingTop: 64 }}>
    <Text style={{ fontSize: 18, fontWeight: '800', color: '#1F1A17' }}>{title}</Text>
    <ScrollView style={{ marginTop: 16 }}>
      <Text selectable style={{ color: '#6B625B', fontSize: 12 }}>{text}</Text>
    </ScrollView>
  </View>
);

function Start() {
  const [App, setApp] = React.useState(null);
  const [err, setErr] = React.useState(null);
  if (App) return <Guard><App /></Guard>;
  if (err) return <Show title="Could not load" text={err} />;
  const go = () => {
    try {
      require('@expo/metro-runtime');
      setApp(() => require('expo-router/build/qualified-entry').App);
    } catch (e) {
      setErr(String((e && (e.stack || e.message)) || e).slice(0, 1800));
    }
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 24, paddingTop: 80 }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: '#1F1A17' }}>Shop test screen (build 118)</Text>
      <Text style={{ marginTop: 12, color: '#6B625B' }}>The phone side works. Tap START to open the real app.</Text>
      {last ? <Text selectable style={{ marginTop: 12, color: '#C93A3F', fontSize: 12 }}>{'Last error: ' + last}</Text> : null}
      <Pressable onPress={go} style={{ marginTop: 24, height: 56, borderRadius: 16, backgroundColor: '#BF5600', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>START</Text>
      </Pressable>
    </View>
  );
}

registerRootComponent(Start);
