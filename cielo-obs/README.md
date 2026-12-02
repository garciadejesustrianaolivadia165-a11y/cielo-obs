# 🌙 cielo_obs — Observaciones del Cielo

Aplicación móvil para que observadores del cielo en República Dominicana registren, **rápido y sin conexión**, fenómenos visibles: nubes inusuales, fases lunares, lluvias de meteoros, halos solares, alineaciones, satélites, aves migratorias, etc.

> **Autor:** Triana Olivadia Garcia de Jesus · **Matrícula:** 2023-1395 · ITLA — Introducción al Desarrollo de Aplicaciones Móviles

## Funcionalidades

| Requisito | Implementación |
|---|---|
| Registro de observaciones | Título (con sugerencias rápidas), fecha y hora, categoría, condiciones del cielo, duración (seg/min), dirección en el cielo (N…NO, cénit), altura estimada, descripción, foto (cámara o galería), nota de voz y ubicación |
| Ubicación | GPS del dispositivo (opcional). Si no hay GPS, se escribe como texto (sector/municipio/provincia) |
| Listado y filtros | Lista de observaciones con búsqueda por texto y filtros por **fecha** (hoy, 7 días, 30 días, rango), **categoría** y **lugar** |
| Detalle | Todos los datos, imagen, reproducción de la nota de voz y **mapa básico offline** con el punto GPS (o el texto de ubicación) |
| Acerca de | Foto, nombre, apellido y matrícula del observador, y frase motivadora (editables) |
| Seguridad | Botón **«Borrar Todo»** con doble confirmación: elimina observaciones, perfil, fotos, audios y caché, y compacta la base de datos (`VACUUM`) |
| Offline | Todo funciona sin internet. Opcionalmente se puede compartir una observación en JSON |
| Diseño | Tema nocturno (azul noche + dorado), íconos de luna, estrellas y nubes; ícono de la app con nombre + matrícula |

## Tecnologías (versiones)

- **Expo SDK 58** · React Native 0.88 · React 19.3 · TypeScript 6
- `expo-sqlite` — base de datos local SQLite
- `expo-file-system` — almacenamiento privado de fotos y audios
- `expo-location` — GPS
- `expo-image-picker` — cámara y galería
- `expo-audio` — grabación y reproducción de notas de voz
- `react-native-svg` — mapa básico offline (silueta de RD + punto)
- `@react-navigation` (bottom tabs + native stack) — navegación
- `@react-native-community/datetimepicker` — selector de fecha y hora

## Estructura del proyecto

```
App.tsx                      Navegación (pestañas + pila) y tema
src/
  db.ts                      Esquema SQLite y consultas (CRUD, filtros, borrar todo)
  media.ts                   Copia/borrado de fotos y audios en el almacenamiento interno
  types.ts                   Tipos Observacion, Perfil, Filtros
  constants.ts               Categorías, condiciones, direcciones, sugerencias
  format.ts                  Formato de fechas, duración y coordenadas
  theme.ts                   Paleta de colores y espaciados
  navigation.ts              Tipos de rutas
  components/
    ui.tsx                   Chip, Sección, Campo, Botón, Fila
    MiniMapa.tsx             Mapa offline con SVG
    Reproductor.tsx          Reproductor de notas de voz
  screens/
    ListaScreen.tsx          Listado + búsqueda + filtros
    NuevaScreen.tsx          Formulario de registro
    DetalleScreen.tsx        Detalle, mapa, audio, compartir, eliminar
    AcercaScreen.tsx         Perfil del observador + Borrar Todo
scripts/make_icon.py         Genera el ícono con nombre + matrícula
```

## Base de datos (SQLite: `cielo_obs.db`)

**observacion**: `id` (PK autoincrement), `titulo`, `fecha_hora` (ISO-8601), `lat`, `lng`, `ubicacion_texto`, `duracion_seg`, `categoria`, `condiciones_cielo`, `direccion`, `altura`, `descripcion`, `foto_path`, `audio_path`, `creado_en`. Índices en `fecha_hora` y `categoria` para que los filtros sean rápidos.

**perfil** (un solo registro, `id = 1`): `nombre`, `apellido`, `matricula`, `foto_path`, `frase`.

Las fotos y los audios se copian a la carpeta privada de la app (`documentDirectory/media/`) y en la base solo se guarda la ruta local.

## Instalación (usuario)

1. Abre en el teléfono Android el enlace del APK (o escanea el código QR).
2. Descarga el archivo e instálalo. Si Android lo pide, permite «Instalar apps de origen desconocido».
3. Abre **cielo_obs** y acepta los permisos de cámara, micrófono y ubicación cuando la app los solicite.

## Guía rápida de uso

1. **Acerca de** → completa tu perfil (foto, nombre, apellido, matrícula y frase).
2. **Observaciones** → botón **+** → llena el formulario → **Guardar observación**.
3. Toca una observación para ver el detalle, escuchar la nota de voz o ver el mapa.
4. Usa el ícono de filtros (⚙) para filtrar por fecha, categoría o lugar.
5. Al terminar la jornada: **Acerca de → Borrar Todo**.

## Desarrollo

```bash
npm install
npx expo start            # probar con Expo Go
npx tsc --noEmit          # verificación de tipos
```

### Generar el APK (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Al terminar, EAS muestra el enlace de descarga del APK y un código QR.
