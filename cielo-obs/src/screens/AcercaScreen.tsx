import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { borrarTodaLaBase, contarObservaciones, guardarPerfil, obtenerPerfil } from '../db';
import { borrarArchivo, borrarTodosLosArchivos, guardarArchivo } from '../media';
import { FRASE_PREDETERMINADA } from '../constants';
import { Boton, Campo, Seccion } from '../components/ui';
import { colors, spacing } from '../theme';

export default function AcercaScreen() {
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [matricula, setMatricula] = useState('');
  const [frase, setFrase] = useState(FRASE_PREDETERMINADA);
  const [foto, setFoto] = useState<string | null>(null);
  const [fotoGuardada, setFotoGuardada] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const cargar = useCallback(async () => {
    const p = await obtenerPerfil();
    setNombre(p?.nombre ?? '');
    setApellido(p?.apellido ?? '');
    setMatricula(p?.matricula ?? '');
    setFrase(p?.frase || FRASE_PREDETERMINADA);
    setFoto(p?.foto_path ?? null);
    setFotoGuardada(p?.foto_path ?? null);
    setTotal(await contarObservaciones());
    if (!p) setEditando(true); // primera vez: pedir los datos del observador
  }, []);

  useFocusEffect(useCallback(() => { cargar(); }, [cargar]));

  const elegirFoto = async (camara: boolean) => {
    const perm = camara ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permiso denegado', 'No se puede acceder a la cámara o la galería.');
    const op: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] };
    const r = camara ? await ImagePicker.launchCameraAsync(op) : await ImagePicker.launchImageLibraryAsync(op);
    if (!r.canceled && r.assets?.[0]?.uri) setFoto(r.assets[0].uri);
  };

  const guardar = async () => {
    if (!nombre.trim() || !apellido.trim() || !matricula.trim()) {
      return Alert.alert('Datos incompletos', 'Nombre, apellido y matrícula son obligatorios.');
    }
    let ruta = fotoGuardada;
    if (foto && foto !== fotoGuardada) {
      ruta = await guardarArchivo(foto, 'perfil');
      await borrarArchivo(fotoGuardada);
    }
    if (!foto && fotoGuardada) { await borrarArchivo(fotoGuardada); ruta = null; }
    await guardarPerfil({ nombre: nombre.trim(), apellido: apellido.trim(), matricula: matricula.trim(), frase: frase.trim() || FRASE_PREDETERMINADA, foto_path: ruta });
    setEditando(false);
    cargar();
  };

  const borrarTodo = () => {
    Alert.alert(
      'Borrar todo',
      `Se eliminarán ${total} observaciones, todas las fotos y notas de voz, y los datos del observador. El dispositivo quedará limpio y no se podrá recuperar nada.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar', style: 'destructive', onPress: () =>
            Alert.alert('¿Seguro?', 'Última confirmación: esta acción es irreversible.', [
              { text: 'No', style: 'cancel' },
              {
                text: 'Sí, borrar todo', style: 'destructive', onPress: async () => {
                  await borrarTodaLaBase();
                  await borrarTodosLosArchivos();
                  await cargar();
                  Alert.alert('Listo', 'Toda la información fue eliminada del dispositivo.');
                },
              },
            ]),
        },
      ],
    );
  };

  return (
    <ScrollView style={s.cont} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Seccion titulo="Observador" icono="person-circle">
        <View style={{ alignItems: 'center' }}>
          <Pressable disabled={!editando} onPress={() => elegirFoto(false)}>
            {foto ? <Image source={{ uri: foto }} style={s.avatar} /> : (
              <View style={[s.avatar, s.avatarVacio]}><Ionicons name="person" size={54} color={colors.muted} /></View>
            )}
          </Pressable>
          {editando && (
            <View style={s.fila}>
              <Boton label="Cámara" icono="camera" tipo="secundario" onPress={() => elegirFoto(true)} style={{ marginRight: 8 }} />
              <Boton label="Galería" icono="images" tipo="secundario" onPress={() => elegirFoto(false)} />
            </View>
          )}
        </View>

        {editando ? (
          <View style={{ marginTop: spacing.md }}>
            <Campo value={nombre} onChangeText={setNombre} placeholder="Nombre" />
            <Campo value={apellido} onChangeText={setApellido} placeholder="Apellido" />
            <Campo value={matricula} onChangeText={setMatricula} placeholder="Matrícula (ej.: 20241234)" />
            <Campo value={frase} onChangeText={setFrase} placeholder="Frase motivadora" multiline />
            <Boton label="Guardar perfil" icono="save" onPress={guardar} />
          </View>
        ) : (
          <View style={{ alignItems: 'center', marginTop: spacing.md }}>
            <Text style={s.nombre}>{nombre} {apellido}</Text>
            <Text style={s.mat}>Matrícula {matricula}</Text>
            <Text style={s.frase}>“{frase}”</Text>
            <Pressable onPress={() => setEditando(true)} style={{ marginTop: 10 }}>
              <Text style={s.link}>Editar perfil</Text>
            </Pressable>
          </View>
        )}
      </Seccion>

      <Seccion titulo="Sobre la app" icono="information-circle">
        <Text style={s.txt}>
          Registro rápido y sin conexión de fenómenos visibles en el cielo de República Dominicana:
          nubes inusuales, fases lunares, meteoros, halos, satélites, aves migratorias y más.
        </Text>
        <Text style={s.meta}>Versión {Constants.expoConfig?.version ?? '1.0.0'} · {total} observaciones guardadas</Text>
        <Text style={s.meta}>Datos guardados solo en este teléfono (SQLite). No usa internet.</Text>
      </Seccion>

      <Seccion titulo="Seguridad y privacidad" icono="shield-checkmark" style={{ borderColor: colors.danger }}>
        <Text style={s.txt}>
          Al finalizar la jornada, usa «Borrar Todo» para eliminar todas las observaciones, fotos, notas de voz
          y datos del observador, y dejar el equipo limpio.
        </Text>
        <Boton label="Borrar Todo" icono="trash" tipo="peligro" onPress={borrarTodo} style={{ marginTop: spacing.md }} />
      </Seccion>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cont: { flex: 1, backgroundColor: colors.bg },
  avatar: { width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: colors.accent },
  avatarVacio: { backgroundColor: colors.bgAlt, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', marginTop: spacing.md },
  nombre: { color: colors.text, fontSize: 22, fontWeight: '800' },
  mat: { color: colors.accent, marginTop: 4, fontSize: 15, fontWeight: '600' },
  frase: { color: colors.muted, marginTop: 12, fontStyle: 'italic', textAlign: 'center', lineHeight: 21 },
  link: { color: colors.sky },
  txt: { color: colors.text, lineHeight: 21 },
  meta: { color: colors.muted, fontSize: 12.5, marginTop: 8 },
});
