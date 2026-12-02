import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { colors, radius } from '../theme';
import { mmss } from '../format';

/** Reproductor sencillo para notas de voz guardadas localmente. */
export default function Reproductor({ uri }: { uri: string }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
  }, []);

  // Al terminar, vuelve al inicio para poder reproducir de nuevo
  useEffect(() => {
    if (status.didJustFinish) player.seekTo(0).catch(() => {});
  }, [status.didJustFinish, player]);

  const total = status.duration || 0;
  const actual = status.currentTime || 0;
  const pct = total > 0 ? Math.min(1, actual / total) : 0;

  const alternar = () => {
    if (status.playing) player.pause();
    else player.play();
  };

  return (
    <View style={s.cont}>
      <Pressable onPress={alternar} style={s.play} accessibilityLabel={status.playing ? 'Pausar' : 'Reproducir'}>
        <Ionicons name={status.playing ? 'pause' : 'play'} size={22} color={colors.bg} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <View style={s.barra}><View style={[s.progreso, { width: `${pct * 100}%` }]} /></View>
        <Text style={s.tiempo}>{mmss(actual)} / {mmss(total)}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  cont: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.bgAlt, borderRadius: radius.md, padding: 10 },
  play: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  barra: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  progreso: { height: 6, backgroundColor: colors.accent },
  tiempo: { color: colors.muted, fontSize: 12, marginTop: 6, fontVariant: ['tabular-nums'] },
});
