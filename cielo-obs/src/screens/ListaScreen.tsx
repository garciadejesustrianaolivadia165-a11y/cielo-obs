import React, { useCallback, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { listarObservaciones } from '../db';
import type { Filtros, Observacion } from '../types';
import type { CieloStackParams } from '../navigation';
import { CATEGORIAS, iconoCategoria } from '../constants';
import { Campo, Chip } from '../components/ui';
import { colors, radius, spacing } from '../theme';
import { fechaCorta, fechaHora } from '../format';

type Props = NativeStackScreenProps<CieloStackParams, 'Lista'>;
type Rango = 'todas' | 'hoy' | '7' | '30' | 'personalizado';

function inicioDelDia(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function finDelDia(d: Date) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }

export default function ListaScreen({ navigation }: Props) {
  const [items, setItems] = useState<Observacion[]>([]);
  const [texto, setTexto] = useState('');
  const [lugar, setLugar] = useState('');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [rango, setRango] = useState<Rango>('todas');
  const [desde, setDesde] = useState<Date>(inicioDelDia(new Date(Date.now() - 7 * 864e5)));
  const [hasta, setHasta] = useState<Date>(finDelDia(new Date()));
  const [picker, setPicker] = useState<null | 'desde' | 'hasta'>(null);
  const [verFiltros, setVerFiltros] = useState(false);

  const cargar = useCallback(async () => {
    const f: Filtros = { texto, categoria, lugar, desde: null, hasta: null };
    const hoy = new Date();
    if (rango === 'hoy') { f.desde = inicioDelDia(hoy).toISOString(); f.hasta = finDelDia(hoy).toISOString(); }
    if (rango === '7') f.desde = inicioDelDia(new Date(Date.now() - 6 * 864e5)).toISOString();
    if (rango === '30') f.desde = inicioDelDia(new Date(Date.now() - 29 * 864e5)).toISOString();
    if (rango === 'personalizado') { f.desde = inicioDelDia(desde).toISOString(); f.hasta = finDelDia(hasta).toISOString(); }
    setItems(await listarObservaciones(f));
  }, [texto, categoria, lugar, rango, desde, hasta]);

  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const filtrosActivos = (categoria ? 1 : 0) + (rango !== 'todas' ? 1 : 0) + (lugar.trim() ? 1 : 0);

  const onFecha = (e: DateTimePickerEvent, d?: Date) => {
    const cual = picker;
    setPicker(null);
    if (e.type !== 'set' || !d) return;
    if (cual === 'desde') setDesde(inicioDelDia(d));
    if (cual === 'hasta') setHasta(finDelDia(d));
  };

  return (
    <View style={s.cont}>
      <FlatList
        data={items}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 110 }}
        ListHeaderComponent={
          <View>
            <View style={s.buscar}>
              <Ionicons name="search" size={18} color={colors.muted} style={{ marginLeft: 12 }} />
              <Campo
                value={texto}
                onChangeText={setTexto}
                placeholder="Buscar por título o descripción"
                style={s.buscarInput}
                returnKeyType="search"
              />
              <Pressable onPress={() => setVerFiltros((v) => !v)} style={s.filtroBtn} accessibilityLabel="Mostrar filtros">
                <Ionicons name="options" size={20} color={filtrosActivos ? colors.accent : colors.text} />
                {filtrosActivos > 0 && <Text style={s.badge}>{filtrosActivos}</Text>}
              </Pressable>
            </View>

            {verFiltros && (
              <View style={s.filtros}>
                <Text style={s.filtroTit}>Fecha</Text>
                <View style={s.wrap}>
                  {([['todas', 'Todas'], ['hoy', 'Hoy'], ['7', '7 días'], ['30', '30 días'], ['personalizado', 'Rango']] as [Rango, string][]).map(([k, l]) => (
                    <Chip key={k} label={l} activo={rango === k} onPress={() => setRango(k)} />
                  ))}
                </View>
                {rango === 'personalizado' && (
                  <View style={[s.wrap, { marginTop: -4 }]}>
                    <Chip icono="calendar" label={`Desde ${fechaCorta(desde.toISOString())}`} onPress={() => setPicker('desde')} />
                    <Chip icono="calendar" label={`Hasta ${fechaCorta(hasta.toISOString())}`} onPress={() => setPicker('hasta')} />
                  </View>
                )}
                <Text style={s.filtroTit}>Categoría</Text>
                <View style={s.wrap}>
                  <Chip label="Todas" activo={!categoria} onPress={() => setCategoria(null)} />
                  {CATEGORIAS.map((c) => (
                    <Chip key={c.nombre} label={c.nombre} icono={c.icono} activo={categoria === c.nombre}
                      onPress={() => setCategoria(categoria === c.nombre ? null : c.nombre)} />
                  ))}
                </View>
                <Text style={s.filtroTit}>Lugar</Text>
                <Campo value={lugar} onChangeText={setLugar} placeholder="Sector, municipio o provincia" />
                {filtrosActivos > 0 && (
                  <Pressable onPress={() => { setCategoria(null); setRango('todas'); setLugar(''); }}>
                    <Text style={s.limpiar}>Limpiar filtros</Text>
                  </Pressable>
                )}
              </View>
            )}
            <Text style={s.conteo}>
              {items.length} {items.length === 1 ? 'observación' : 'observaciones'}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={s.vacio}>
            <Ionicons name="moon-outline" size={56} color={colors.border} />
            <Text style={s.vacioTit}>Aún no hay observaciones</Text>
            <Text style={s.vacioTxt}>Toca el botón + para registrar lo que ves en el cielo.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('Detalle', { id: item.id })}
            style={({ pressed }) => [s.item, pressed && { opacity: 0.85 }]}
          >
            {item.foto_path ? (
              <Image source={{ uri: item.foto_path }} style={s.thumb} />
            ) : (
              <View style={[s.thumb, s.thumbIcono]}>
                <Ionicons name={iconoCategoria(item.categoria)} size={26} color={colors.accent} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.titulo} numberOfLines={1}>{item.titulo}</Text>
              <Text style={s.meta}>{fechaHora(item.fecha_hora)}</Text>
              <Text style={s.meta} numberOfLines={1}>
                {item.categoria}{item.ubicacion_texto ? ` · ${item.ubicacion_texto}` : ''}
              </Text>
              <View style={s.iconos}>
                {item.lat != null && <Ionicons name="location" size={14} color={colors.sky} />}
                {item.foto_path && <Ionicons name="image" size={14} color={colors.sky} />}
                {item.audio_path && <Ionicons name="mic" size={14} color={colors.sky} />}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        )}
      />

      <Pressable style={s.fab} onPress={() => navigation.navigate('Nueva')} accessibilityLabel="Nueva observación">
        <Ionicons name="add" size={32} color={colors.bg} />
      </Pressable>

      {picker && (
        <DateTimePicker
          value={picker === 'desde' ? desde : hasta}
          mode="date"
          onChange={onFecha}
          maximumDate={new Date()}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  cont: { flex: 1, backgroundColor: colors.bg },
  buscar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgAlt,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  buscarInput: { flex: 1, borderWidth: 0, marginBottom: 0, backgroundColor: 'transparent' },
  filtroBtn: { padding: 10, flexDirection: 'row', alignItems: 'center' },
  badge: {
    backgroundColor: colors.accent, color: colors.bg, fontSize: 11, fontWeight: '700',
    borderRadius: 8, paddingHorizontal: 5, marginLeft: 2, overflow: 'hidden',
  },
  filtros: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  filtroTit: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 6, marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  limpiar: { color: colors.sky, textAlign: 'right', marginTop: 4 },
  conteo: { color: colors.muted, marginBottom: spacing.sm, fontSize: 13 },
  item: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg,
    padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border, gap: spacing.md,
  },
  thumb: { width: 58, height: 58, borderRadius: radius.md, backgroundColor: colors.bgAlt },
  thumbIcono: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft },
  titulo: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
  iconos: { flexDirection: 'row', gap: 8, marginTop: 4 },
  vacio: { alignItems: 'center', paddingVertical: 60 },
  vacioTit: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 12 },
  vacioTxt: { color: colors.muted, marginTop: 6, textAlign: 'center' },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 62, height: 62, borderRadius: 31,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', elevation: 6,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
});

