import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import {
  RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder,
} from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { insertarObservacion } from '../db';
import { guardarArchivo } from '../media';
import type { CieloStackParams } from '../navigation';
import { ALTURAS, CATEGORIAS, CONDICIONES, DIRECCIONES, SUGERENCIAS_TITULO } from '../constants';
import { Boton, Campo, Chip, Seccion } from '../components/ui';
import Reproductor from '../components/Reproductor';
import { colors, radius, spacing } from '../theme';
import { coord, fechaCorta, hora, mmss } from '../format';

type Props = NativeStackScreenProps<CieloStackParams, 'Nueva'>;

function conTiempoLimite<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

export default function NuevaScreen({ navigation }: Props) {
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState(new Date());
  const [picker, setPicker] = useState<null | 'date' | 'time'>(null);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [condicion, setCondicion] = useState<string | null>(null);
  const [duracion, setDuracion] = useState('');
  const [unidad, setUnidad] = useState<'seg' | 'min'>('seg');
  const [direccion, setDireccion] = useState<string | null>(null);
  const [altura, setAltura] = useState<string | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [gps, setGps] = useState<{ lat: number; lng: number; precision: number | null } | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [ubicacionTexto, setUbicacionTexto] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [audio, setAudio] = useState<string | null>(null);
  const [grabando, setGrabando] = useState(false);
  const [segGrabados, setSegGrabados] = useState(0);
  const [guardando, setGuardando] = useState(false);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  // ---------- Fecha y hora ----------
  const onFecha = (e: DateTimePickerEvent, d?: Date) => {
    const modo = picker;
    setPicker(null);
    if (e.type !== 'set' || !d) return;
    const n = new Date(fecha);
    if (modo === 'date') n.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
    else n.setHours(d.getHours(), d.getMinutes(), 0, 0);
    setFecha(n);
  };

  // ---------- GPS ----------
  const capturarGps = async () => {
    setBuscandoGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Sin permiso de ubicación', 'Puedes escribir la ubicación como texto (sector, municipio, provincia).');
        return;
      }
      let pos = await conTiempoLimite(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), 20000);
      if (!pos) pos = await Location.getLastKnownPositionAsync();
      if (!pos) {
        Alert.alert('GPS no disponible', 'No se obtuvo señal. Escribe la ubicación como texto.');
        return;
      }
      const { latitude, longitude, accuracy } = pos.coords;
      setGps({ lat: latitude, lng: longitude, precision: accuracy ?? null });

      // Si el teléfono puede resolver el lugar sin internet, sugerimos el texto
      if (!ubicacionTexto.trim()) {
        const dir = await conTiempoLimite(Location.reverseGeocodeAsync({ latitude, longitude }), 4000).catch(() => null);
        const d = dir?.[0];
        if (d) {
          const partes = [d.district || d.street, d.city || d.subregion, d.region].filter(Boolean);
          if (partes.length) setUbicacionTexto(Array.from(new Set(partes)).join(', '));
        }
      }
    } catch {
      Alert.alert('GPS no disponible', 'Activa la ubicación del teléfono o escribe la ubicación como texto.');
    } finally {
      setBuscandoGps(false);
    }
  };

  // ---------- Foto ----------
  const tomarFoto = async (camara: boolean) => {
    const perm = camara
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso denegado', camara ? 'Se necesita la cámara para tomar la foto.' : 'Se necesita acceso a la galería.');
      return;
    }
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: false };
    const r = camara ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    if (!r.canceled && r.assets?.[0]?.uri) setFoto(r.assets[0].uri);
  };

  // ---------- Nota de voz ----------
  const iniciarGrabacion = async () => {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso denegado', 'Se necesita el micrófono para grabar la nota de voz.');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    setAudio(null);
    setSegGrabados(0);
    setGrabando(true);
    const inicio = Date.now();
    timer.current = setInterval(() => setSegGrabados(Math.floor((Date.now() - inicio) / 1000)), 500);
  };

  const detenerGrabacion = async () => {
    if (timer.current) clearInterval(timer.current);
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    setGrabando(false);
    if (recorder.uri) setAudio(recorder.uri);
  };

  // ---------- Guardar ----------
  const guardar = async () => {
    if (!titulo.trim()) return Alert.alert('Falta el título', 'Escribe qué observaste (ej.: "Halo solar").');
    if (!categoria) return Alert.alert('Falta la categoría', 'Selecciona el tipo de observación.');
    if (!condicion) return Alert.alert('Faltan las condiciones', 'Indica cómo estaba el cielo.');
    if (grabando) return Alert.alert('Grabación en curso', 'Detén la nota de voz antes de guardar.');

    const durNum = duracion.trim() ? Number(duracion.replace(',', '.')) : null;
    if (durNum != null && (isNaN(durNum) || durNum < 0)) return Alert.alert('Duración inválida', 'Escribe solo números.');

    setGuardando(true);
    try {
      const fotoPath = foto ? await guardarArchivo(foto, 'foto') : null;
      const audioPath = audio ? await guardarArchivo(audio, 'audio') : null;
      await insertarObservacion({
        titulo: titulo.trim(),
        fecha_hora: fecha.toISOString(),
        lat: gps?.lat ?? null,
        lng: gps?.lng ?? null,
        ubicacion_texto: ubicacionTexto.trim() || null,
        duracion_seg: durNum == null ? null : Math.round(unidad === 'min' ? durNum * 60 : durNum),
        categoria,
        condiciones_cielo: condicion,
        direccion,
        altura,
        descripcion: descripcion.trim(),
        foto_path: fotoPath,
        audio_path: audioPath,
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert('No se pudo guardar', String(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView style={s.cont} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Seccion titulo="¿Qué observaste?" icono="star">
        <Campo value={titulo} onChangeText={setTitulo} placeholder="Título (ej.: Halo solar)" maxLength={80} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {SUGERENCIAS_TITULO.map((t) => <Chip key={t} label={t} activo={titulo === t} onPress={() => setTitulo(t)} />)}
        </ScrollView>
      </Seccion>

      <Seccion titulo="Fecha y hora" icono="time">
        <View style={s.fila}>
          <Chip icono="calendar" label={fechaCorta(fecha.toISOString())} onPress={() => setPicker('date')} />
          <Chip icono="time" label={hora(fecha.toISOString())} onPress={() => setPicker('time')} />
          <Chip icono="refresh" label="Ahora" onPress={() => setFecha(new Date())} />
        </View>
      </Seccion>

      <Seccion titulo="Tipo / categoría" icono="albums">
        <View style={s.wrap}>
          {CATEGORIAS.map((c) => (
            <Chip key={c.nombre} label={c.nombre} icono={c.icono} activo={categoria === c.nombre} onPress={() => setCategoria(c.nombre)} />
          ))}
        </View>
      </Seccion>

      <Seccion titulo="Condiciones del cielo" icono="partly-sunny">
        <View style={s.wrap}>
          {CONDICIONES.map((c) => <Chip key={c} label={c} activo={condicion === c} onPress={() => setCondicion(c)} />)}
        </View>
      </Seccion>

      <Seccion titulo="Duración estimada (opcional)" icono="stopwatch">
        <View style={s.fila}>
          <Campo value={duracion} onChangeText={setDuracion} placeholder="Ej.: 30" keyboardType="numeric" style={{ flex: 1, marginRight: 8 }} />
          <Chip label="segundos" activo={unidad === 'seg'} onPress={() => setUnidad('seg')} />
          <Chip label="minutos" activo={unidad === 'min'} onPress={() => setUnidad('min')} />
        </View>
      </Seccion>

      <Seccion titulo="Ubicación" icono="location">
        <Boton
          label={buscandoGps ? 'Buscando señal GPS…' : gps ? 'Actualizar GPS' : 'Capturar GPS'}
          icono="navigate" tipo="secundario" onPress={capturarGps} disabled={buscandoGps}
        />
        {buscandoGps && <ActivityIndicator color={colors.accent} style={{ marginTop: 8 }} />}
        {gps && (
          <View style={s.gpsOk}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={s.gpsTxt}>
              {coord(gps.lat, gps.lng)}{gps.precision ? `  (±${Math.round(gps.precision)} m)` : ''}
            </Text>
            <Pressable onPress={() => setGps(null)}><Ionicons name="close-circle" size={18} color={colors.muted} /></Pressable>
          </View>
        )}
        <Text style={s.ayuda}>Sin GPS, escribe la ubicación como texto:</Text>
        <Campo value={ubicacionTexto} onChangeText={setUbicacionTexto} placeholder="Sector, municipio, provincia" />
      </Seccion>

      <Seccion titulo="Descripción detallada" icono="document-text">
        <Text style={s.sub}>Dirección en el cielo</Text>
        <View style={s.wrap}>
          {DIRECCIONES.map((d) => <Chip key={d} label={d} activo={direccion === d} onPress={() => setDireccion(direccion === d ? null : d)} />)}
        </View>
        <Text style={s.sub}>Altura estimada</Text>
        <View style={s.wrap}>
          {ALTURAS.map((a) => <Chip key={a} label={a} activo={altura === a} onPress={() => setAltura(altura === a ? null : a)} />)}
        </View>
        <Campo value={descripcion} onChangeText={setDescripcion} multiline placeholder="¿Qué se vio? Forma, color, brillo, movimiento…" />
      </Seccion>

      <Seccion titulo="Foto (opcional)" icono="camera">
        {foto ? (
          <View>
            <Image source={{ uri: foto }} style={s.foto} />
            <Boton label="Quitar foto" icono="trash" tipo="secundario" onPress={() => setFoto(null)} style={{ marginTop: 8 }} />
          </View>
        ) : (
          <View style={s.fila}>
            <Boton label="Cámara" icono="camera" tipo="secundario" onPress={() => tomarFoto(true)} style={{ flex: 1, marginRight: 8 }} />
            <Boton label="Galería" icono="images" tipo="secundario" onPress={() => tomarFoto(false)} style={{ flex: 1 }} />
          </View>
        )}
      </Seccion>

      <Seccion titulo="Nota de voz (opcional)" icono="mic">
        {grabando ? (
          <View>
            <View style={s.grabando}>
              <View style={s.punto} />
              <Text style={s.gpsTxt}>Grabando… {mmss(segGrabados)}</Text>
            </View>
            <Boton label="Detener" icono="stop" tipo="peligro" onPress={detenerGrabacion} />
          </View>
        ) : audio ? (
          <View>
            <Reproductor uri={audio} />
            <View style={[s.fila, { marginTop: 8 }]}>
              <Boton label="Grabar de nuevo" icono="mic" tipo="secundario" onPress={iniciarGrabacion} style={{ flex: 1, marginRight: 8 }} />
              <Boton label="Quitar" icono="trash" tipo="secundario" onPress={() => setAudio(null)} style={{ flex: 1 }} />
            </View>
          </View>
        ) : (
          <Boton label="Grabar nota de voz" icono="mic" tipo="secundario" onPress={iniciarGrabacion} />
        )}
      </Seccion>

      <Boton label={guardando ? 'Guardando…' : 'Guardar observación'} icono="save" onPress={guardar} disabled={guardando} />

      {picker && <DateTimePicker value={fecha} mode={picker} onChange={onFecha} maximumDate={picker === 'date' ? new Date() : undefined} />}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cont: { flex: 1, backgroundColor: colors.bg },
  fila: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  sub: { color: colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 6 },
  ayuda: { color: colors.muted, fontSize: 12, marginTop: 10, marginBottom: 6 },
  gpsOk: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  gpsTxt: { color: colors.text, fontSize: 13, flex: 1 },
  foto: { width: '100%', height: 220, borderRadius: radius.md, backgroundColor: colors.bgAlt },
  grabando: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.danger },
});
