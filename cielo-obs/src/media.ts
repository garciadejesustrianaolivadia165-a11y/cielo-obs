// Manejo de archivos locales (fotos y notas de voz) en el almacenamiento interno de la app.
import * as FS from 'expo-file-system/legacy';

const MEDIA_DIR = `${FS.documentDirectory}media/`;

async function asegurarCarpeta() {
  const info = await FS.getInfoAsync(MEDIA_DIR);
  if (!info.exists) await FS.makeDirectoryAsync(MEDIA_DIR, { intermediates: true });
}

/** Copia un archivo temporal (cámara, galería, grabadora) a la carpeta privada de la app. */
export async function guardarArchivo(uriTemporal: string, prefijo: 'foto' | 'audio' | 'perfil'): Promise<string> {
  await asegurarCarpeta();
  const ext = uriTemporal.split('?')[0].split('.').pop()?.toLowerCase() || (prefijo === 'audio' ? 'm4a' : 'jpg');
  const destino = `${MEDIA_DIR}${prefijo}_${Date.now()}.${ext}`;
  await FS.copyAsync({ from: uriTemporal, to: destino });
  return destino;
}

export async function borrarArchivo(ruta: string | null | undefined) {
  if (!ruta) return;
  try {
    await FS.deleteAsync(ruta, { idempotent: true });
  } catch {
    // si no existe, no hay nada que borrar
  }
}

/** Elimina todas las fotos y audios guardados y vacía la caché (archivos temporales). */
export async function borrarTodosLosArchivos() {
  await FS.deleteAsync(MEDIA_DIR, { idempotent: true });
  if (FS.cacheDirectory) {
    try {
      const items = await FS.readDirectoryAsync(FS.cacheDirectory);
      await Promise.all(items.map((n) => FS.deleteAsync(FS.cacheDirectory + n, { idempotent: true })));
    } catch {
      // la caché puede estar vacía o no accesible
    }
  }
}
