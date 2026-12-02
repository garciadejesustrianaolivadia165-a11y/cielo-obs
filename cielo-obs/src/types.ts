export interface Observacion {
  id: number;
  titulo: string;
  fecha_hora: string;            // ISO-8601
  lat: number | null;
  lng: number | null;
  ubicacion_texto: string | null;
  duracion_seg: number | null;
  categoria: string;
  condiciones_cielo: string;
  direccion: string | null;      // N, NE, E... (dirección en el cielo)
  altura: string | null;         // altura estimada sobre el horizonte
  descripcion: string;
  foto_path: string | null;
  audio_path: string | null;
  creado_en: string;
}

export type NuevaObservacion = Omit<Observacion, 'id' | 'creado_en'>;

export interface Perfil {
  id: number;
  nombre: string;
  apellido: string;
  matricula: string;
  foto_path: string | null;
  frase: string;
}

export interface Filtros {
  texto: string;
  categoria: string | null;
  desde: string | null;   // ISO
  hasta: string | null;   // ISO
  lugar: string;
}
