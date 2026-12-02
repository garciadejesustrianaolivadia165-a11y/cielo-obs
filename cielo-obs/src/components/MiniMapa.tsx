// Mapa básico 100 % offline: silueta aproximada de República Dominicana dibujada con SVG
// y el punto GPS de la observación. No descarga mosaicos de internet.
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { colors, radius } from '../theme';
import { coord } from '../format';

// Contorno aproximado de RD (longitud, latitud)
const RD: [number, number][] = [
  [-71.73, 19.70], [-71.65, 19.85], [-71.2, 19.88], [-70.95, 19.9], [-70.69, 19.8], [-70.52, 19.76],
  [-70.08, 19.65], [-69.9, 19.63], [-69.85, 19.38], [-69.6, 19.3], [-69.15, 19.3], [-69.15, 19.18],
  [-69.38, 19.06], [-69.05, 18.98], [-68.6, 18.85], [-68.33, 18.61], [-68.37, 18.5], [-68.7, 18.2],
  [-68.85, 18.37], [-68.97, 18.42], [-69.3, 18.45], [-69.9, 18.47], [-70.33, 18.24], [-70.7, 18.35],
  [-71.1, 18.2], [-71.42, 17.6], [-71.74, 18.02], [-71.78, 18.4], [-71.9, 18.65], [-71.7, 19.0],
  [-71.65, 19.35],
];

const CIUDADES: { n: string; lon: number; lat: number }[] = [
  { n: 'Santo Domingo', lon: -69.93, lat: 18.48 },
  { n: 'Santiago', lon: -70.69, lat: 19.45 },
];

export default function MiniMapa({ lat, lng, alto = 200 }: { lat: number; lng: number; alto?: number }) {
  const W = 320;
  const H = alto;
  // Caja que incluye RD y el punto (por si se observó fuera del país)
  let minLon = Math.min(-72.1, lng - 0.3), maxLon = Math.max(-68.2, lng + 0.3);
  let minLat = Math.min(17.4, lat - 0.3), maxLat = Math.max(20.1, lat + 0.3);
  const k = Math.cos((19 * Math.PI) / 180); // corrección de escala en longitud
  const escala = Math.min(W / ((maxLon - minLon) * k), H / (maxLat - minLat));
  const offX = (W - (maxLon - minLon) * k * escala) / 2;
  const offY = (H - (maxLat - minLat) * escala) / 2;
  const px = (lon: number) => offX + (lon - minLon) * k * escala;
  const py = (la: number) => offY + (maxLat - la) * escala;

  const puntos = RD.map(([lo, la]) => `${px(lo).toFixed(1)},${py(la).toFixed(1)}`).join(' ');
  const x = px(lng), y = py(lat);

  return (
    <View>
      <View style={s.caja}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
          <Polygon points={puntos} fill={colors.skySoft} stroke={colors.sky} strokeWidth={1.5} />
          {CIUDADES.map((c) => (
            <React.Fragment key={c.n}>
              <Circle cx={px(c.lon)} cy={py(c.lat)} r={2.5} fill={colors.muted} />
              <SvgText x={px(c.lon) + 5} y={py(c.lat) + 4} fill={colors.muted} fontSize={10}>{c.n}</SvgText>
            </React.Fragment>
          ))}
          <Line x1={x} y1={0} x2={x} y2={H} stroke={colors.accent} strokeOpacity={0.25} />
          <Line x1={0} y1={y} x2={W} y2={y} stroke={colors.accent} strokeOpacity={0.25} />
          <Circle cx={x} cy={y} r={11} fill={colors.accent} fillOpacity={0.25} />
          <Circle cx={x} cy={y} r={5} fill={colors.accent} stroke={colors.bg} strokeWidth={1.5} />
        </Svg>
      </View>
      <Text style={s.coord}>{coord(lat, lng)}</Text>
      <Pressable onPress={() => Linking.openURL(`geo:${lat},${lng}?q=${lat},${lng}`).catch(() => {})}>
        <Text style={s.link}>Abrir en la app de mapas (requiere una app de mapas instalada)</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  caja: { backgroundColor: colors.bgAlt, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  coord: { color: colors.text, marginTop: 8, fontSize: 13, fontVariant: ['tabular-nums'] },
  link: { color: colors.sky, marginTop: 4, fontSize: 12 },
});
