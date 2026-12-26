import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Button, Card, ErrorText, Input } from '../src/ui';
import { choosePhoto, uploadPhoto } from '../src/upload';
import { colors } from '../src/theme';
import WEB_STRINGS from '../src/webStrings.json';

// The same Website page the panel has: pictures, texts, sections, contact, tips, info pages and every line of text.
const SECTIONS = [['hero', 'Hero (top banner)'], ['tiles', 'Food / Grocery / Medicine tiles'], ['offer', 'Offer strip'], ['restaurants', 'Nearby restaurants'], ['dishes', 'Popular dishes'], ['how', 'How to order'], ['cta', 'Add shop / Become rider cards']];
const PAGES = [['terms', 'Terms of Service'], ['privacy', 'Privacy Policy'], ['refund', 'Refund and cancellation'], ['delete', 'Delete account']];
const CONTACT = [['phone', 'Phone'], ['email', 'Email'], ['address', 'Address'], ['facebook', 'Facebook link'], ['instagram', 'Instagram link'], ['tiktok', 'TikTok link']];
const EMPTY_BI = { bn: '', en: '' };

function Block({ title, hint, children }) {
  return (
    <Card style={{ marginTop: 12 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>{title}</Text>
      {hint ? <Text style={{ color: colors.muted, fontSize: 12.5, marginTop: 2, marginBottom: 6 }}>{hint}</Text> : <View style={{ height: 8 }} />}
      {children}
    </Card>
  );
}

// Bangla and English, one under the other
function Bi({ label, value, onChange, area }) {
  const v = value || EMPTY_BI;
  const big = area ? { height: 130, textAlignVertical: 'top', paddingTop: 12 } : null;
  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={{ fontWeight: '700', color: colors.text, marginBottom: 6 }}>{label}</Text>
      <Input placeholder="বাংলা" value={v.bn || ''} onChangeText={(t) => onChange({ ...v, bn: t })} multiline={!!area} style={big} />
      <Input placeholder="English" value={v.en || ''} onChangeText={(t) => onChange({ ...v, en: t })} multiline={!!area} style={big} />
    </View>
  );
}

// One picture with Change and Remove
function Pic({ label, value, onChange, setBusy, ratio = 1.35 }) {
  const pick = async () => {
    try {
      const uri = await choosePhoto();
      if (!uri) return;
      setBusy(true);
      onChange(await uploadPhoto(uri, { width: 1400 }));
    } catch (e) { Alert.alert('Could not upload', e.message); } finally { setBusy(false); }
  };
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontWeight: '700', color: colors.text, marginBottom: 6 }}>{label}</Text>
      {value ? <Image source={{ uri: value }} resizeMode="cover" style={{ width: '100%', aspectRatio: ratio, borderRadius: 14, backgroundColor: colors.field }} /> : <View style={{ width: '100%', aspectRatio: ratio, borderRadius: 14, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.muted }}>Built-in drawing is shown</Text></View>}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <View style={{ flex: 1 }}><Button title={value ? 'Change photo' : 'Add photo'} variant="outline" small onPress={pick} /></View>
        {value ? <View style={{ flex: 1 }}><Button title="Remove" variant="danger" small onPress={() => onChange('')} /></View> : null}
      </View>
    </View>
  );
}

function Slides({ slides, onChange, setBusy }) {
  const [open, setOpen] = useState(-1);
  const set = (i, v) => onChange(slides.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const move = (i, d) => { const a = [...slides]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const add = async () => {
    try {
      const uri = await choosePhoto();
      if (!uri) return;
      setBusy(true);
      const url = await uploadPhoto(uri, { width: 1600 });
      onChange([...slides, { image: url, title: { ...EMPTY_BI }, tag: { ...EMPTY_BI }, sub: { ...EMPTY_BI }, btn: { ...EMPTY_BI }, link: '', cat: 'all', on: true }]);
      setOpen(slides.length);
    } catch (e) { Alert.alert('Could not upload', e.message); } finally { setBusy(false); }
  };
  const del = (i) => Alert.alert('Delete this photo?', '', [{ text: 'No', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { onChange(slides.filter((_, j) => j !== i)); setOpen(-1); } }]);
  return (
    <>
      <Button title="+ Add photo" onPress={add} small disabled={slides.length >= 24} />
      {slides.length === 0 ? <Text style={{ color: colors.muted, marginTop: 10 }}>No photos yet</Text> : null}
      {slides.map((s, i) => (
        <View key={i} style={{ marginTop: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 12 }}>
          <Pressable onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Image source={{ uri: s.image }} style={{ width: 84, height: 62, borderRadius: 12, backgroundColor: colors.field }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{s.title?.bn || s.title?.en || `Photo ${i + 1}`}</Text>
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13, marginTop: 4 }}>{open === i ? 'Close' : 'Edit'}</Text>
            </View>
            <Switch value={s.on !== false} onValueChange={(v) => set(i, { on: v })} trackColor={{ true: colors.primary }} />
          </Pressable>
          {open === i ? (
            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>Texts for the empty left side of the photo. All optional.</Text>
              <Bi label="Small tag (optional)" value={s.tag} onChange={(v) => set(i, { tag: v })} />
              <Bi label="Title (optional)" value={s.title} onChange={(v) => set(i, { title: v })} />
              <Bi label="Sub text (optional)" value={s.sub} onChange={(v) => set(i, { sub: v })} />
              <Bi label="Button text (optional, needs the link below)" value={s.btn} onChange={(v) => set(i, { btn: v })} />
              <Input label="Link when tapped (optional)" value={s.link || ''} onChangeText={(v) => set(i, { link: v })} autoCapitalize="none" placeholder="/offers or /grocery" />
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <View style={{ flexGrow: 1 }}><Button title="Change photo" variant="outline" small onPress={async () => { try { const uri = await choosePhoto(); if (!uri) return; setBusy(true); set(i, { image: await uploadPhoto(uri, { width: 1600 }) }); } catch (e) { Alert.alert('Could not upload', e.message); } finally { setBusy(false); } }} /></View>
                <View style={{ flexGrow: 1 }}><Button title="Up" variant="outline" small onPress={() => move(i, -1)} /></View>
                <View style={{ flexGrow: 1 }}><Button title="Down" variant="outline" small onPress={() => move(i, 1)} /></View>
                <View style={{ flexGrow: 1 }}><Button title="Delete" variant="danger" small onPress={() => del(i)} /></View>
              </View>
            </View>
          ) : null}
        </View>
      ))}
    </>
  );
}

// Every line of text on the website, with the Bangla it shows now
function AllTexts({ texts, setTexts }) {
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const over = Object.fromEntries(texts.map((t) => [t.k, t]));
  const ql = q.trim().toLowerCase();
  const rows = Object.entries(WEB_STRINGS).filter(([k, bn]) => !ql || k.toLowerCase().includes(ql) || String(bn).includes(q.trim()));
  const shown = (all || ql ? rows : rows.slice(0, 25)).slice(0, 80);
  const edit = (k, field, val) => {
    const cur = over[k] || { k, bn: '', en: '' };
    const next = { ...cur, [field]: val };
    const rest = texts.filter((t) => t.k !== k);
    setTexts((next.bn || '') === '' && (next.en || '') === '' ? rest : [...rest, next]);
  };
  return (
    <>
      <Input placeholder="Search a word in English or Bangla" value={q} onChangeText={setQ} />
      {shown.map(([k, bn]) => (
        <View key={k} style={{ marginBottom: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: over[k] ? colors.danger : colors.text }}>{k}</Text>
          <Input placeholder={bn} value={over[k]?.bn || ''} onChangeText={(v) => edit(k, 'bn', v)} style={{ marginTop: 6 }} />
          <Input placeholder={k} value={over[k]?.en || ''} onChangeText={(v) => edit(k, 'en', v)} />
        </View>
      ))}
      {shown.length === 0 ? <Text style={{ color: colors.muted }}>Nothing found</Text> : null}
      {!all && !ql && rows.length > 25 ? <Button small variant="outline" title={`Show more (${rows.length} lines in all; search to find one)`} onPress={() => setAll(true)} /> : null}
    </>
  );
}

export default function Website() {
  const [c, setC] = useState(null);
  const [areas, setAreas] = useState('');
  const [tips, setTips] = useState('');
  const [texts, setTexts] = useState([]);
  const [slides, setSlides] = useState([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const fill = (d) => {
    setC(d);
    setAreas((d.areas || []).join(', '));
    setTips((d.tips || []).join(', '));
    setSlides((d.slides || []).map((x) => ({ ...x, title: x.title || { ...EMPTY_BI } })));
    setTexts(Object.entries(d.texts || {}).map(([k, v]) => ({ k, bn: v.bn || '', en: v.en || '' })));
  };
  useEffect(() => { api.get('/admin/web/content').then((d) => fill(d.content)).catch((e) => setError(e.message)); }, []);
  const up = (k, v) => { setSaved(false); setC((p) => ({ ...p, [k]: v })); };
  const mark = (fn) => (v) => { setSaved(false); fn(v); };
  const save = async () => {
    setBusy(true); setError(''); setSaved(false);
    try {
      const body = {
        hero: c.hero, images: c.images, offer: c.offer, sections: c.sections, contact: c.contact, pages: c.pages, slides, about: c.about,
        areas: areas.split(',').map((x) => x.trim()).filter(Boolean),
        tips: tips.split(',').map((x) => Number(x.trim())).filter((n) => n > 0),
        texts: Object.fromEntries(texts.filter((t) => t.k.trim()).map((t) => [t.k.trim(), { bn: t.bn, en: t.en }])),
      };
      fill((await api.put('/admin/web/content', body)).content);
      setSaved(true);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const otherLabels = texts.filter((t) => !(t.k in WEB_STRINGS));
  const [newKey, setNewKey] = useState('');
  return (
    <SubScreen title="Website">
      <Text style={{ color: colors.muted, fontSize: 13 }}>Change what customers see on khabarlagbe.com. Changes show within a minute. Press Save at the bottom.</Text>
      <ErrorText>{error}</ErrorText>
      {!c && !error ? <Text style={{ color: colors.muted, marginTop: 12 }}>Loading…</Text> : null}
      {c ? (
        <>
          <Block title="Hero" hint="Leave a title empty to use the built-in text.">
            <Bi label="Title" value={c.hero?.title} onChange={(v) => up('hero', { ...c.hero, title: v })} />
            <Bi label="Subtitle" value={c.hero?.sub} onChange={(v) => up('hero', { ...c.hero, sub: v })} />
            <Pic label="Main picture on top of the home page. Size 1024 x 760" value={c.hero?.image || ''} onChange={(v) => up('hero', { ...c.hero, image: v })} setBusy={setBusy} ratio={1024 / 760} />
            <Text style={{ color: colors.muted, fontSize: 12.5, marginBottom: 10 }}>A picture for each headline word. An empty one uses the main picture.</Text>
            {[['food', 'Food'], ['grocery', 'Grocery'], ['medicine', 'Medicine'], ['ride', 'Ride']].map(([k, l]) => (
              <Pic key={k} label={`${l} picture. Size 1024 x 760`} value={c.hero?.byCat?.[k] || ''} onChange={(v) => up('hero', { ...c.hero, byCat: { ...(c.hero?.byCat || {}), [k]: v } })} setBusy={setBusy} ratio={1024 / 760} />
            ))}
            <Input label="Service areas (separate with commas)" value={areas} onChangeText={mark(setAreas)} placeholder="Dagonbhuiyan, Feni" />
          </Block>

          <Block title="Pictures on the home page" hint="Upload a picture, press Save. Remove it to get the built-in drawing back.">
            <Pic label="Food card. Size 1084 x 560" value={c.images?.food || ''} onChange={(v) => up('images', { ...c.images, food: v })} setBusy={setBusy} ratio={1084 / 560} />
            <Pic label="Grocery and medicine card. Size 1084 x 560" value={c.images?.grocery || ''} onChange={(v) => up('images', { ...c.images, grocery: v })} setBusy={setBusy} ratio={1084 / 560} />
            <Pic label="Ride card. Size 1084 x 560" value={c.images?.ride || ''} onChange={(v) => up('images', { ...c.images, ride: v })} setBusy={setBusy} ratio={1084 / 560} />
            <Pic label="About us story photo. Size 1032 x 774" value={c.images?.about || ''} onChange={(v) => up('images', { ...c.images, about: v })} setBusy={setBusy} ratio={1032 / 774} />
          </Block>

          <Block title="Slider photos" hint="These slide on top of the home page and show in the About us gallery. Best size 2576 x 1104.">
            <Slides slides={slides} onChange={mark(setSlides)} setBusy={setBusy} />
          </Block>

          <Block title="About us page">
            <Bi area label="Our story" value={c.about?.story} onChange={(v) => up('about', { ...c.about, story: v })} />
            <Text style={{ color: colors.muted, fontSize: 12 }}>Leave empty to use the built-in story.</Text>
          </Block>

          <Block title="Home page sections">
            {SECTIONS.map(([k, l]) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ flex: 1, color: colors.text }}>{l}</Text>
                <Switch value={c.sections?.[k] !== false} onValueChange={(v) => up('sections', { ...c.sections, [k]: v })} trackColor={{ true: colors.primary }} />
              </View>
            ))}
            <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginTop: 14 }}>Offer strip</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 8 }}>
              <Text style={{ flex: 1, color: colors.text }}>Show</Text>
              <Switch value={c.offer?.on !== false} onValueChange={(v) => up('offer', { ...c.offer, on: v })} trackColor={{ true: colors.primary }} />
            </View>
            <Bi label="Title" value={c.offer?.title} onChange={(v) => up('offer', { ...c.offer, title: v })} />
            <Bi label="Text" value={c.offer?.sub} onChange={(v) => up('offer', { ...c.offer, sub: v })} />
          </Block>

          <Block title="Contact and footer">
            {CONTACT.map(([k, l]) => <Input key={k} label={l} value={c.contact?.[k] || ''} onChangeText={(v) => up('contact', { ...c.contact, [k]: v })} autoCapitalize="none" />)}
          </Block>

          <Block title="Fees and tips">
            <Input label="Rider tip buttons (taka, separate with commas)" value={tips} onChangeText={mark(setTips)} placeholder="10, 20, 50" />
          </Block>

          <Block title="Info pages" hint="If a page is empty, the built-in text is shown. Leave a blank line between paragraphs. Terms, Privacy and Delete account are needed for the Play Store.">
            {PAGES.map(([k, l]) => <Bi key={k} area label={l} value={c.pages?.[k]} onChange={(v) => up('pages', { ...c.pages, [k]: v })} />)}
          </Block>

          <Block title="All website texts" hint={`Find any text of the website, change the Bangla or English, and press Save. Leave a box empty to keep the original. ${Object.keys(WEB_STRINGS).length} lines.`}>
            <AllTexts texts={texts} setTexts={mark(setTexts)} />
            <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginTop: 14 }}>Other label</Text>
            <Text style={{ color: colors.muted, fontSize: 12.5, marginBottom: 8 }}>A text that is not in the list: type the original English, then the Bangla and English you want.</Text>
            {otherLabels.map((t) => (
              <View key={t.k} style={{ marginBottom: 10 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{t.k}</Text>
                <Input placeholder="বাংলা" value={t.bn} onChangeText={(v) => mark(setTexts)(texts.map((x) => (x.k === t.k ? { ...x, bn: v } : x)))} />
                <Input placeholder="English" value={t.en} onChangeText={(v) => mark(setTexts)(texts.map((x) => (x.k === t.k ? { ...x, en: v } : x)))} />
                <Button small variant="outline" title="Remove" onPress={() => mark(setTexts)(texts.filter((x) => x.k !== t.k))} />
              </View>
            ))}
            <Input placeholder="Original English text" value={newKey} onChangeText={setNewKey} />
            <Button small variant="outline" title="Add other label" disabled={!newKey.trim()} onPress={() => { mark(setTexts)([...texts.filter((x) => x.k !== newKey.trim()), { k: newKey.trim(), bn: '', en: '' }]); setNewKey(''); }} />
          </Block>

          <View style={{ marginTop: 16 }}><Button title="Save" onPress={save} loading={busy} /></View>
          {saved ? <Text style={{ color: colors.success, fontWeight: '800', marginTop: 8 }}>Saved. The website shows it within a minute.</Text> : null}
          <View style={{ height: 40 }} />
        </>
      ) : null}
    </SubScreen>
  );
}
