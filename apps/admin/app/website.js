import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Switch, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Button, Card, ErrorText, Input } from '../src/ui';
import { choosePhoto, uploadPhoto } from '../src/upload';
import { colors } from '../src/theme';

// Photos that slide on the website home page and show in the About us gallery.
export default function WebsitePhotos() {
  const [slides, setSlides] = useState(null);
  const [open, setOpen] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { api.get('/admin/web/content').then((d) => setSlides((d.content.slides || []).map((s) => ({ ...s, title: s.title || { bn: '', en: '' } })))).catch((e) => setError(e.message)); }, []);
  const set = (i, v) => { setSaved(false); setSlides((p) => p.map((x, j) => (j === i ? { ...x, ...v } : x))); };
  const move = (i, d) => setSlides((p) => { const a = [...p]; const j = i + d; if (j < 0 || j >= a.length) return p; [a[i], a[j]] = [a[j], a[i]]; setSaved(false); return a; });
  const pick = async (i) => {
    try {
      const uri = await choosePhoto();
      if (!uri) return;
      setBusy(true);
      const url = await uploadPhoto(uri, { width: 1600 });
      if (i === -1) { setSlides((p) => [...p, { image: url, title: { bn: '', en: '' }, link: '', on: true }]); setOpen(slides.length); } else set(i, { image: url });
      setSaved(false);
    } catch (e) { Alert.alert('Could not upload', e.message); } finally { setBusy(false); }
  };
  const del = (i) => Alert.alert('Delete this photo?', '', [{ text: 'No', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { setSlides((p) => p.filter((_, j) => j !== i)); setSaved(false); setOpen(-1); } }]);
  const save = async () => {
    setBusy(true); setError(''); setSaved(false);
    try { const d = await api.put('/admin/web/content', { slides }); setSlides(d.content.slides.map((s) => ({ ...s, title: s.title || { bn: '', en: '' } }))); setSaved(true); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <SubScreen title="Website photos">
      <Text style={{ color: colors.muted, fontSize: 13 }}>Slider photos on the website home page and the About us gallery. Wide photos look best.</Text>
      <View style={{ marginTop: 12 }}><Button title="+ Add photo" onPress={() => pick(-1)} loading={busy} small /></View>
      <ErrorText>{error}</ErrorText>
      {slides === null && !error ? <Text style={{ color: colors.muted, marginTop: 12 }}>Loading…</Text> : null}
      {slides && slides.length === 0 ? <Text style={{ color: colors.muted, marginTop: 12 }}>No photos yet</Text> : null}
      {slides?.map((s, i) => (
        <Card key={i} style={{ marginTop: 12 }}>
          <Pressable onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Image source={{ uri: s.image }} style={{ width: 84, height: 62, borderRadius: 12, backgroundColor: colors.field }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{s.title.bn || s.title.en || `Photo ${i + 1}`}</Text>
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13, marginTop: 4 }}>{open === i ? 'Close' : 'Edit'}</Text>
            </View>
            <Switch value={s.on !== false} onValueChange={(v) => set(i, { on: v })} trackColor={{ true: colors.primary }} />
          </Pressable>
          {open === i ? (
            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Input label="Title (Bangla)" value={s.title.bn} onChangeText={(v) => set(i, { title: { ...s.title, bn: v } })} />
              <Input label="Title (English)" value={s.title.en} onChangeText={(v) => set(i, { title: { ...s.title, en: v } })} />
              <Input label="Link when tapped (optional)" value={s.link || ''} onChangeText={(v) => set(i, { link: v })} autoCapitalize="none" placeholder="/offers" />
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <View style={{ flexGrow: 1 }}><Button title="Change photo" variant="outline" small onPress={() => pick(i)} /></View>
                <View style={{ flexGrow: 1 }}><Button title="Up" variant="outline" small onPress={() => move(i, -1)} /></View>
                <View style={{ flexGrow: 1 }}><Button title="Down" variant="outline" small onPress={() => move(i, 1)} /></View>
                <View style={{ flexGrow: 1 }}><Button title="Delete" variant="danger" small onPress={() => del(i)} /></View>
              </View>
            </View>
          ) : null}
        </Card>
      ))}
      {slides ? <View style={{ marginTop: 16 }}><Button title="Save" onPress={save} loading={busy} /></View> : null}
      {saved ? <Text style={{ color: colors.success, fontWeight: '800', marginTop: 8 }}>Saved. The website shows it within a minute.</Text> : null}
    </SubScreen>
  );
}
