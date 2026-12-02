import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { colors, radius, spacing } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Chip({ label, activo, onPress, icono }: {
  label: string; activo?: boolean; onPress?: () => void; icono?: IconName;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, activo && s.chipActivo]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!activo }}
    >
      {icono && <Ionicons name={icono} size={14} color={activo ? colors.bg : colors.muted} style={{ marginRight: 4 }} />}
      <Text style={[s.chipTxt, activo && s.chipTxtActivo]}>{label}</Text>
    </Pressable>
  );
}

export function Seccion({ titulo, icono, children, style }: {
  titulo: string; icono?: IconName; children: React.ReactNode; style?: ViewStyle;
}) {
  return (
    <View style={[s.card, style]}>
      <View style={s.secHead}>
        {icono && <Ionicons name={icono} size={16} color={colors.accent} />}
        <Text style={s.secTitulo}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

export function Campo(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={[s.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]}
    />
  );
}

export function Boton({ label, icono, onPress, tipo = 'primario', disabled, style }: {
  label: string; icono?: IconName; onPress: () => void;
  tipo?: 'primario' | 'secundario' | 'peligro'; disabled?: boolean; style?: ViewStyle;
}) {
  const bg = tipo === 'primario' ? colors.accent : tipo === 'peligro' ? colors.danger : colors.cardAlt;
  const fg = tipo === 'primario' ? colors.bg : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}
      accessibilityRole="button"
    >
      {icono && <Ionicons name={icono} size={18} color={fg} style={{ marginRight: 6 }} />}
      <Text style={[s.btnTxt, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Fila({ icono, etiqueta, valor }: { icono: IconName; etiqueta: string; valor: string }) {
  return (
    <View style={s.fila}>
      <Ionicons name={icono} size={18} color={colors.sky} style={{ width: 26 }} />
      <Text style={s.filaEt}>{etiqueta}</Text>
      <Text style={s.filaVal}>{valor}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill,
    backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border,
    marginRight: spacing.sm, marginBottom: spacing.sm,
  },
  chipActivo: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipTxt: { color: colors.text, fontSize: 13 },
  chipTxtActivo: { color: colors.bg, fontWeight: '700' },
  card: {
    backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg,
    marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  secHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, gap: 6 },
  secTitulo: { color: colors.text, fontSize: 15, fontWeight: '700' },
  input: {
    backgroundColor: colors.bgAlt, color: colors.text, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 15, marginBottom: spacing.sm,
  },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 13, paddingHorizontal: 16, borderRadius: radius.md,
  },
  btnTxt: { fontSize: 15, fontWeight: '700' },
  fila: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 7 },
  filaEt: { color: colors.muted, width: 110, fontSize: 14 },
  filaVal: { color: colors.text, flex: 1, fontSize: 14 },
});
