import React, { useCallback, useLayoutEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { eliminarObservacion, obtenerObservacion } from '../db';
import { borrarArchivo } from '../media';
import type { Observacion } from '../types';
import type { CieloStackParams } from '../navigation';
import { iconoCategoria } from '../constants';
import { Boton, Fila, Seccion } from '../components/ui';
import MiniMapa from '../components/MiniMapa';
import Reproductor from '../components/Reproductor';
import { colors, radius, spacing } from '../theme';
import { duracion, fechaHora } from '../format';

type Props = NativeStackScreenProps<CieloStackParams, 'Detalle'>;

export default function DetalleScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const [o, setO] = useState<Observacion | null | undefined>(undefined);

  useFocusEffect(useCallback(() => { obtenerObservacion(id).then(setO); }, [id]));

  const compartir = async () => {
    if (!o) return;
    // Exportación opcional en JSON (sin rutas internas del teléfono)
    const { foto_path, audio_path, ...datos } = o;
    const json = JSON.stringify({ ...datos, tiene_foto: !!foto_path, tiene_audio: !!audio_path }, null, 2);
    await Share.share({ title: o.titulo, message: json });
  };

  const eliminar = () => {
    if (!o) return;
    Alert.alert('Eliminar observación', `¿Eliminar "${o.titulo}"? Esta acción no se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive', onPress: async () => {
          await eliminarObservacion(o.id);
          await borrarArchivo(o.foto_path);
          await borrarArchivo(o.audio_path);
          navigation.goBack();
        },
      },
    ]);
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={compartir} hitSlop={10} accessibilityLabel="Compartir en JSON">
          <Ionicons name="share-outline" size={22} color={colors.text} />
        </Pressable>
      ),
    });
  });

  if (o === undefined) return <View style={s.cont} />;
  if (o === null) {
    return (
      <View style={[s.cont, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: colors.muted }}>La observación ya no existe.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={s.cont} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
      <View style={s.head}>
        <View style={s.icono}><Ionicons name={iconoCategoria(o.categoria)} size={28} color={colors.accent} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.titulo}>{o.titulo}</Text>
          <Text style={s.cat}>{o.categoria}</Text>
        </View>
      </View>

      {o.foto_path && <Image source={{ uri: o.foto_path }} style={s.foto} resizeMode="cover" />}

      <Seccion titulo="Datos registrados" icono="list">
        <Fila icono="calendar" etiqueta="Fecha y hora" valor={fechaHora(o.fecha_hora)} />
        <Fila icono="stopwatch" etiqueta="Duración" valor={duracion(o.duracion_seg)} />
        <Fila icono="partly-sunny" etiqueta="Cielo" valor={o.condiciones_cielo} />
        <Fila icono="compass" etiqueta="Dirección" valor={o.direccion ?? '—'} />
        <Fila icono="trending-up" etiqueta="Altura" valor={o.altura ?? '—'} />
        <Fila icono="location" etiqueta="Lugar" valor={o.ubicacion_texto ?? (o.lat != null ? 'Ver mapa' : '—')} />
      </Seccion>

      {!!o.descripcion && (
        <Seccion titulo="Descripción" icono="document-text">
          <Text style={s.desc}>{o.descripcion}</Text>
        </Seccion>
      )}

      {o.audio_path && (
        <Seccion titulo="Nota de voz" icono="mic">
          <Reproductor uri={o.audio_path} />
        </Seccion>
      )}

      <Seccion titulo="Mapa" icono="map">
        {o.lat != null && o.lng != null ? (
          <MiniMapa lat={o.lat} lng={o.lng} />
        ) : (
          <Text style={s.desc}>
            {o.ubicacion_texto ? `Sin GPS. Ubicación indicada: ${o.ubicacion_texto}` : 'No se registró ubicación.'}
          </Text>
        )}
      </Seccion>

      <Boton label="Eliminar observación" icono="trash" tipo="peligro" onPress={eliminar} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cont: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  icono: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.text, fontSize: 22, fontWeight: '800' },
  cat: { color: colors.sky, marginTop: 2 },
  foto: { width: '100%', height: 240, borderRadius: radius.lg, marginBottom: spacing.md, backgroundColor: colors.bgAlt },
  desc: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
