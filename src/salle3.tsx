import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, Image, Dimensions, Animated, Easing, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { TRACKS, fmt } from './theme';
import { ListeSons } from './liste';
import Lumieres2, { Fond, Dessus } from './lumieres2';
import { Effets } from './effets';
import { deck2Load, deck2Play, deck2Pause, deck2Vol, deck2Ready, deck2Rate } from './deck2';
import { Bouton, SEMI } from './boutons';
import { setVol, setTempo, setVoix } from './studio';
import { padPlay } from './pads';
import { useDirect } from './direct';
import { Foule } from './foule';
import { EcranCoeur } from './ecran';
import { EnDirect } from './endirect';
import { Projecteurs } from './projecteurs';
import { boucleDemarre, boucleVerrouille, boucleLibere } from './boucle';

type R = { name: string; pub: boolean; code?: string; mine?: boolean; n: number; live?: any };
type P = { pick?: (i: number, auto?: boolean) => void; room: R; cur: number; playing: boolean; time: number; toggle: () => void; next: () => void; prev: () => void; back: () => void };

const W = Dimensions.get('window').width;
const H = (W * 1672) / 941;
const AMB = '#FF9A1F';
const TXT = '#FFE9D0';
const DIM = '#E8B98A';
const CARD = 'rgba(40,16,4,0.78)';
const LINE = '#C0651A';
const DS = Math.min(120, (W - 60) * 0.33);
const SW = W - 40;
const PADS = ['Kick', 'Snare', 'Hat', 'Clap', 'Basse', 'Cloche', 'Sirène', 'Voix'];
const PW = (W - 32 - 24) / 4;
const buzz = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (e) {} };

function Spin({ on, size }: { on: boolean; size: number }) {
  const r = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return undefined;
    const a = Animated.loop(Animated.timing(r, { toValue: 1,
      duration: 2400, easing: Easing.linear, useNativeDriver: true }));
    a.start(); return () => a.stop();
  }, [on]);
  const rot = r.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.Image source={require('../assets/salle/disque.png')}
        style={{ width: size * 0.9, height: size * 0.9, transform: [{ rotate: rot }] }} />
    </View>);
}
export function Salle3({ pick, room, cur, playing, time, toggle, next, prev, back }: P) {
  const dir = useDirect(room.live, !!room.mine);
  useKeepAwake();
  const [fx, setFx] = useState<string[]>([]);
  const [snd, setSnd] = useState<string[]>([]);
  const [loop, setLoop] = useState(1);
  const [ins, setIns] = useState<string | null>(null);
  const [voi, setVoi] = useState<string | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  const [rec, setRec] = useState(false);
  const [tab, setTab] = useState(0);
  const [pk, setPk] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [s2, setS2] = useState<number | null>(null);
  const [s2p, setS2p] = useState(false);
  const [ch1, setCh1] = useState(false);
  const r2 = useRef({ t: 1, v: 1 });
  const [secs, setSecs] = useState(0);
  const [fond, setFond] = useState(0.5);
  const fRef = useRef(0.5);
  useEffect(() => { try { setVol(Math.cos(fond * Math.PI / 2)); deck2Vol(Math.sin(fond * Math.PI / 2)); } catch (e) {} }, [fond, s2]);
  const st = useRef(0.5);
  const pr = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { st.current = fRef.current; },
    onPanResponderMove: (_e, g) => {
      const v = Math.max(0, Math.min(1, st.current + g.dx / (SW - 60)));
      fRef.current = v;
      setFond(v);
    },
  })).current;
  useEffect(() => {
    if (!rec) { setSecs(0); return undefined; }
    const i = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(i);
  }, [rec]);
  const t: any = TRACKS[cur];
  const title = t ? t.title || t.name || t.n || '' : '';
  const d = t && t.d ? t.d : 0;
  const tog = (arr: string[], set: (a: string[]) => void, k: string) => { buzz(); set(arr.includes(k) ? arr.filter((x) => x !== k) : [...arr, k]); };
  const chip = (k: string, arr: string[], set: (a: string[]) => void) => (
    <Pressable key={k} onPress={() => tog(arr, set, k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 14, borderWidth: 1, borderColor: arr.includes(k) ? AMB : LINE, backgroundColor: arr.includes(k) ? 'rgba(255,154,31,0.4)' : CARD }}>
      <Text style={{ color: TXT, fontWeight: '600', fontSize: 12 }}>{k}</Text>
    </Pressable>
  );
  const TH = (W * 669) / 700;
  const D = W * 0.34;
  const st2 = useRef(0.5);
  const pr2 = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { st2.current = fRef.current; },
    onPanResponderMove: (_e, g) => {
      const v = Math.max(0, Math.min(1, st2.current + g.dx / (W * 0.7)));
      fRef.current = v; setFond(v);
    },
  })).current;
  const at = (cx: number, cy: number, w: number, h: number) => ({
    position: 'absolute' as const,
    left: cx * W - w / 2, top: cy * TH - h / 2, width: w, height: h,
  });
  const bt = (cx: number, l: string, on: boolean, f: () => void) => (
    <Pressable key={l} onPress={() => { buzz(); f(); }}
      style={[at(cx, 0.526, W * 0.105, W * 0.105), {
        borderRadius: W * 0.0525, alignItems: 'center',
        justifyContent: 'center', borderWidth: 2,
        backgroundColor: 'rgba(30,12,4,0.88)',
        borderColor: on ? AMB : '#7A3A10' }]}>
      <Text style={{ color: on ? AMB : TXT, fontSize: 8,
        fontWeight: '800', textAlign: 'center' }}>{l}</Text>
    </Pressable>
  );
  const [mode, setMode] = useState(0);
  const px = (c: number) => 0.224 + c * 0.183;
  const py = (r: number) => 0.755 + r * 0.115;
    const HI = (W * 16) / 9;
  const HC = HI * 0.895;
  const SPLIT = 0.415;
  const DY = HI * 0.035;
  const Z = (cx: number, cy: number, w: number, h: number) => ({
    position: 'absolute' as const,
    left: cx * W - w / 2,
    top: cy * HI - h / 2 + (cy > SPLIT ? DY : 0),
    width: w,
    height: h,
  });
  const [tL, setTL] = useState(1);
  const [vL, setVL] = useState(0);
  const [tR, setTR] = useState(1);
  const [vR, setVR] = useState(0);
  const st3 = useRef(0.5);
  const pr3 = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { st3.current = fRef.current; },
    onPanResponderMove: (_e, g) => {
      const v = Math.max(0, Math.min(1, st3.current + g.dx / (W * 0.27)));
      fRef.current = v; setFond(v);
    },
  })).current;
  const clampT = (x: number) => Math.max(0.8, Math.min(1.25, Math.round(x * 100) / 100));
  const clampV = (n: number) => Math.max(-8, Math.min(8, n));
  const fv = (n: number) => Math.pow(2, n / 12);
  const lblV = (n: number) => (n === 0 ? '0' : (n > 0 ? '+' : '') + n);
  const chT = (d: number) => { buzz(); const x = clampT(tL + d); setTL(x); try { setTempo(x); } catch (e) {} };
  const chV = (d: number) => { buzz(); const n = clampV(vL + d); setVL(n); try { setVoix(fv(n)); } catch (e) {} };
  const chT2 = (d: number) => { buzz(); const x = clampT(tR + d); setTR(x); r2.current.t = x; try { deck2Rate(r2.current.t * r2.current.v, r2.current.v); } catch (e) {} };
  const chV2 = (d: number) => { buzz(); const n = clampV(vR + d); setVR(n); r2.current.v = fv(n); try { deck2Rate(r2.current.t * r2.current.v, r2.current.v); } catch (e) {} };
  const leftTap = () => { buzz(); if (!playing && !ch1) setPk(1); else toggle(); };
  const rightTap = () => {
    buzz();
    if (s2 === null) setPk(2);
    else if (s2p) { deck2Pause(); setS2p(false); }
    else { deck2Play(); setS2p(true); }
  };
  const small = (key: string, cx: number, cy: number, f: () => void) => (
    <Pressable key={key} onPress={f} hitSlop={6} style={Z(cx, cy, W * 0.09, W * 0.09)} />
  );
  const val = (key: string, cx: number, cy: number, txt: string) => (
    <View key={key} pointerEvents="none" style={[Z(cx, cy, W * 0.15, W * 0.058), { backgroundColor: '#1E0E05', borderRadius: 12, borderWidth: 1, borderColor: '#7A4A10', alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: '#FFD27A', fontWeight: '800', fontSize: 15 }}>{txt}</Text>
    </View>
  );
  const padX = [0.36, 0.454, 0.547, 0.636];
  return (
    <View style={{ flex: 1, backgroundColor: '#0B0503' }}>
      <View style={{ width: W, height: HC, overflow: 'hidden' }}>
        <><View style={{ position: 'absolute', left: 0, top: 0, width: W, height: HI * SPLIT + DY, overflow: 'hidden' }}><Image source={require('../assets/salle2/ecran-canva.jpg')} style={{ width: W, height: HI * (HI * SPLIT + DY) / (HI * SPLIT) }} resizeMode="stretch" /></View><View style={{ position: 'absolute', left: 0, top: HI * SPLIT + DY, width: W, height: HI * (1 - SPLIT), overflow: 'hidden' }}><Image source={require('../assets/salle2/ecran-canva.jpg')} style={{ position: 'absolute', left: 0, top: -HI * SPLIT, width: W, height: HI }} resizeMode="stretch" /></View></>
        <Lumieres2 W={W} H={HC} />
        <Dessus W={W} H={HC} TH={HI * 0.48} fx={fx} />
        <Pressable onPress={back} hitSlop={8} style={Z(0.085, 0.046, 56, 56)} />
        {room.mine ? (
          <Pressable onPress={() => { buzz(); dir.bascule(); }}
            style={[Z(0.84, 0.80, W * 0.28, 28), { borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,12,4,0.88)', borderColor: dir.mic ? '#FFB020' : '#7A3A10' }]}>
            <Text style={{ color: dir.mic ? '#FFB020' : '#FFE9D0', fontSize: 11, fontWeight: '800' }}>DIRECT</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => { buzz(); if (!ch1) { setPk(1); return; } if (s2 === null) { setPk(2); return; } if (playing && s2p) { toggle(); deck2Pause(); setS2p(false); } else { setFond(0.5); try { setVol(Math.cos(Math.PI / 4)); deck2Vol(Math.sin(Math.PI / 4)); } catch (e) {} if (!s2p) { setS2p(true); deck2Ready(() => { if (!playing) toggle(); }); } else if (!playing) toggle(); } }}
          style={[Z(0.5, 0.405, W * 0.34, 30), { borderRadius: 15, backgroundColor: '#2A1408', borderWidth: 2, borderColor: '#FFB020', alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={{ color: '#FFB020', fontWeight: '800', fontSize: 13 }}>{playing && s2p ? '■ STOP' : '2 DISQUES'}</Text>
        </Pressable>
        <Pressable onPress={leftTap} onLongPress={() => setPk(1)} style={Z(0.146, 0.486, W * 0.31, W * 0.31)} />
        <View pointerEvents="none" style={[Z(0.146, 0.486, W * 0.31, W * 0.31), { borderRadius: W, borderWidth: playing ? 3 : 0, borderColor: '#FFB020' }]} />
        <Pressable onPress={rightTap} onLongPress={() => setPk(2)} style={Z(0.847, 0.486, W * 0.31, W * 0.31)} />
        <View pointerEvents="none" style={[Z(0.847, 0.486, W * 0.31, W * 0.31), { borderRadius: W, borderWidth: s2p ? 3 : 0, borderColor: '#FFB020' }]} />
        {val('tl', 0.143, 0.614, tL.toFixed(2) + 'x')}
        {val('vl', 0.14, 0.666, lblV(vL))}
        {small('tl-', 0.042, 0.614, () => chT(-0.05))}
        {small('tl+', 0.244, 0.614, () => chT(0.05))}
        {small('vl-', 0.039, 0.666, () => chV(-1))}
        {small('vl+', 0.242, 0.666, () => chV(1))}
        {val('tr', 0.853, 0.614, tR.toFixed(2) + 'x')}
        {val('vr', 0.857, 0.666, lblV(vR))}
        {small('tr-', 0.753, 0.614, () => chT2(-0.05))}
        {small('tr+', 0.958, 0.614, () => chT2(0.05))}
        {small('vr-', 0.757, 0.666, () => chV2(-1))}
        {small('vr+', 0.96, 0.666, () => chV2(1))}
        <Pressable onPress={leftTap} style={Z(0.135, 0.717, W * 0.17, W * 0.17)} />
        <Pressable onPress={rightTap} style={Z(0.865, 0.717, W * 0.17, W * 0.17)} />
        <View {...pr3.panHandlers} style={Z(0.5, 0.556, W * 0.34, 50)}>
          <View style={{ position: 'absolute', left: (W * 0.34 - W * 0.27) / 2 + fond * (W * 0.27) - 11, top: 5, width: 22, height: 40, borderRadius: 6, backgroundColor: '#F2A93B', borderWidth: 1, borderColor: '#FFD27A', opacity: 0.9 }} />
        </View>
        <Pressable
          onPress={() => { buzz(); const n = loop === 0 ? 1 : loop === 1 ? 2 : loop === 2 ? 4 : 0; if (n === 0) { boucleLibere(); setLoop(0); } else { boucleDemarre(); setLoop(boucleVerrouille(n) ? n : 0); } }}
          style={[Z(0.5, 0.478, W * 0.16, W * 0.16), { borderRadius: W, borderWidth: loop > 0 ? 3 : 0, borderColor: '#FFB020' }]} />
        {loop > 0 ? (
          <Text pointerEvents="none" style={[Z(0.5, 0.435, W * 0.3, 18), { color: '#FFB020', fontWeight: '800', fontSize: 11, textAlign: 'center' }]}>{'BOUCLE ' + loop}</Text>
        ) : null}
        {mode === 0 ? PADS.slice(0, 8).map((k, i) => (
          <Pressable key={k} onPressIn={() => { buzz(); setLit(k); padPlay(k); }} onPressOut={() => setLit(null)}
            style={[Z(padX[i % 4], i < 4 ? 0.617 : 0.67, W * 0.095, W * 0.095), { borderRadius: 10, borderWidth: 2, borderColor: lit === k ? '#FFE9D0' : 'transparent', backgroundColor: lit === k ? 'rgba(255,200,80,0.35)' : 'transparent' }]} />
        )) : null}
        <Pressable onPress={() => { buzz(); setMode(mode ? 0 : 1); }}
          style={[Z(0.5, 0.80, W * 0.3, 28), { borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,12,4,0.88)', borderColor: '#FFB020' }]}>
          <Text style={{ color: '#FFB020', fontWeight: '800', fontSize: 11 }}>{mode ? 'EFFETS' : 'PADS'} ⇄</Text>
        </Pressable>
        {mode === 1 ? (
          <View style={[Z(0.5, 0.645, W * 0.44, W * 0.3), { backgroundColor: 'rgba(20,8,3,0.9)', borderRadius: 12, borderWidth: 1, borderColor: '#7A4A10', padding: 4 }]}>
            <Effets onDrop={() => setFx(['Flash'])} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
              {['Lasers', 'Flash', 'Braises', 'Bogolan'].map((k) => chip(k, fx, setFx))}
            </View>
          </View>
        ) : null}
        <Pressable onPress={() => { buzz(); setRec(!rec); }} style={Z(0.25, 0.855, W * 0.44, 46)} />
        <Pressable onPress={() => { buzz(); setRec(false); if (playing) toggle(); if (s2p) { deck2Pause(); setS2p(false); } }} style={Z(0.75, 0.855, W * 0.44, 46)} />
        {rec ? (
          <Text pointerEvents="none" style={[Z(0.25, 0.82, W * 0.4, 18), { color: '#E8421A', fontWeight: '800', fontSize: 12, textAlign: 'center' }]}>{'● ' + secs + ' s'}</Text>
        ) : null}
      </View>
    {pk !== null ? (<View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.6, overflow: 'hidden' }}><ListeSons open={true} onClose={() => { setPk(null); setQ(''); }} q={q} setQ={setQ} cur={pk === 2 && s2 !== null ? s2 : cur} playing={playing} onPick={(i: number) => {
  if (pk === 1 && pick) { pick(i, false); setCh1(true); } else { setS2(i); try { const u = TRACKS[i] && (TRACKS[i] as any).uri; if (u) { deck2Load(u); setS2p(false); } } catch (e) {} } setPk(null); setQ(''); }} /></View>) : null}
</View>
);
}
