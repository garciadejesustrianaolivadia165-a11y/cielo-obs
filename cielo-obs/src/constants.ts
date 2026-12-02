import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const CATEGORIAS: { nombre: string; icono: IconName }[] = [
  { nombre: 'Fenómeno atmosférico', icono: 'cloudy-night' },
  { nombre: 'Astronomía', icono: 'moon' },
  { nombre: 'Aves', icono: 'paper-plane' },
  { nombre: 'Aeronave/Objeto artificial', icono: 'airplane' },
  { nombre: 'Otro', icono: 'sparkles' },
];

export const CONDICIONES = ['Despejado', 'Parcialmente nublado', 'Nublado', 'Bruma', 'Lluvia ligera'];

export const DIRECCIONES = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO', 'Cénit'];

export const ALTURAS = ['Horizonte (0–15°)', 'Baja (15–40°)', 'Media (40–70°)', 'Alta (70–90°)'];

export const SUGERENCIAS_TITULO = [
  'Halo solar', 'Nube lenticular', 'Satélite Starlink', 'Luna llena',
  'Lluvia de meteoros', 'Aves migratorias', 'Arcoíris', 'Alineación planetaria',
];

export const FRASE_PREDETERMINADA =
  'Mirar el cielo con curiosidad es el primer paso de toda ciencia: cada observación cuenta.';

export function iconoCategoria(categoria: string): IconName {
  return CATEGORIAS.find((c) => c.nombre === categoria)?.icono ?? 'star';
}
