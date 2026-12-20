import { Component, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../src/store';

// A mistake inside one screen used to close the whole app. Now it shows a message and a Try again button.
class Guard extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#FAF7F2' }}>
        <Text style={{ fontSize: 20, fontWeight: '800', marginBottom: 8 }}>Something went wrong</Text>
        <Text style={{ color: '#6B6A7A', textAlign: 'center', marginBottom: 16 }}>{String(this.state.err?.message || this.state.err).slice(0, 200)}</Text>
        <Pressable onPress={() => this.setState({ err: null })} style={{ backgroundColor: '#C05600', borderRadius: 16, paddingHorizontal: 28, paddingVertical: 14 }}>
          <Text style={{ color: '#fff', fontWeight: '800' }}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}

export default function Root() {
  const { token, ready, load } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === 'login';
    if (!token && !onLogin) router.replace('/login');
    else if (token && onLogin) router.replace('/');
  }, [token, ready, segments]);

  // Do not open any screen until the saved login has been read, or the first screen asks the server without a token.
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#FAF7F2' }} />;
  return (
    <Guard>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </Guard>
  );
}
