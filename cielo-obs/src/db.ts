// Base de datos local SQLite (expo-sqlite). Todo funciona sin conexión.
import * as SQLite from 'expo-sqlite';
import type { Filtros, NuevaObservacion, Observacion, Perfil } from './types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('cielo_obs.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS observacion (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          titulo TEXT NOT NULL,
          fecha_hora TEXT NOT NULL,
          lat REAL,
          lng REAL,
          ubicacion_texto TEXT,
          duracion_seg INTEGER,
          categoria TEXT NOT NULL,
          condiciones_cielo TEXT NOT NULL,
          direccion TEXT,
          altura TEXT,
          descripcion TEXT NOT NULL DEFAULT '',
          foto_path TEXT,
          audio_path TEXT,
          creado_en TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_obs_fecha ON observacion (fecha_hora);
        CREATE INDEX IF NOT EXISTS idx_obs_categoria ON observacion (categoria);
        CREATE TABLE IF NOT EXISTS perfil (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          nombre TEXT NOT NULL DEFAULT '',
          apellido TEXT NOT NULL DEFAULT '',
          matricula TEXT NOT NULL DEFAULT '',
          foto_path TEXT,
          frase TEXT NOT NULL DEFAULT ''
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

// ---------- Observaciones ----------

export async function listarObservaciones(f: Filtros): Promise<Observacion[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (f.texto.trim()) {
    where.push('(titulo LIKE ? OR descripcion LIKE ?)');
    const t = `%${f.texto.trim()}%`;
    params.push(t, t);
  }
  if (f.categoria) {
    where.push('categoria = ?');
    params.push(f.categoria);
  }
  if (f.desde) {
    where.push('fecha_hora >= ?');
    params.push(f.desde);
  }
  if (f.hasta) {
    where.push('fecha_hora <= ?');
    params.push(f.hasta);
  }
  if (f.lugar.trim()) {
    where.push('ubicacion_texto LIKE ?');
    params.push(`%${f.lugar.trim()}%`);
  }

  const sql =
    'SELECT * FROM observacion' +
    (where.length ? ` WHERE ${where.join(' AND ')}` : '') +
    ' ORDER BY fecha_hora DESC';
  return db.getAllAsync<Observacion>(sql, params);
}

export async function obtenerObservacion(id: number): Promise<Observacion | null> {
  const db = await getDb();
  return db.getFirstAsync<Observacion>('SELECT * FROM observacion WHERE id = ?', [id]);
}

export async function insertarObservacion(o: NuevaObservacion): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    `INSERT INTO observacion
      (titulo, fecha_hora, lat, lng, ubicacion_texto, duracion_seg, categoria,
       condiciones_cielo, direccion, altura, descripcion, foto_path, audio_path, creado_en)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      o.titulo, o.fecha_hora, o.lat, o.lng, o.ubicacion_texto, o.duracion_seg, o.categoria,
      o.condiciones_cielo, o.direccion, o.altura, o.descripcion, o.foto_path, o.audio_path,
      new Date().toISOString(),
    ],
  );
  return r.lastInsertRowId;
}

export async function eliminarObservacion(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM observacion WHERE id = ?', [id]);
}

export async function contarObservaciones(): Promise<number> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM observacion');
  return r?.n ?? 0;
}

// ---------- Perfil (un solo registro) ----------

export async function obtenerPerfil(): Promise<Perfil | null> {
  const db = await getDb();
  return db.getFirstAsync<Perfil>('SELECT * FROM perfil WHERE id = 1');
}

export async function guardarPerfil(p: Omit<Perfil, 'id'>): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO perfil (id, nombre, apellido, matricula, foto_path, frase)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       nombre = excluded.nombre, apellido = excluded.apellido, matricula = excluded.matricula,
       foto_path = excluded.foto_path, frase = excluded.frase`,
    [p.nombre, p.apellido, p.matricula, p.foto_path, p.frase],
  );
}

// ---------- Seguridad: borrar todo ----------

export async function borrarTodaLaBase(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM observacion;
      DELETE FROM perfil;
      DELETE FROM sqlite_sequence WHERE name = 'observacion';
    `);
  });
  await db.execAsync('VACUUM;'); // compacta el archivo para no dejar restos de datos
}
