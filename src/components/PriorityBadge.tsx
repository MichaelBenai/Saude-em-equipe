import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme/theme';

type BadgeVariant =
  | 'urgente'
  | 'atencao'
  | 'programado'
  | 'rotina'
  | 'concluido'
  | 'resolvida'
  | 'em_andamento';

interface PriorityBadgeProps {
  variant: BadgeVariant;
  customLabel?: string;
}

const BADGE_CONFIG: Record<
  BadgeVariant,
  { label: string; bg: string; text: string }
> = {
  urgente: {
    label: 'Urgente',
    bg: colors.urgentBg,
    text: colors.urgentText,
  },
  atencao: {
    label: 'Atenção',
    bg: colors.attentionBg,
    text: colors.attentionText,
  },
  programado: {
    label: 'Programado',
    bg: colors.scheduledBg,
    text: colors.scheduledText,
  },
  rotina: {
    label: 'Rotina',
    bg: colors.routineBg,
    text: colors.routineText,
  },
  concluido: {
    label: 'Concluído',
    bg: colors.successBg,
    text: colors.successText,
  },
  resolvida: {
    label: 'Resolvida',
    bg: colors.successBg,
    text: colors.successText,
  },
  em_andamento: {
    label: 'Em andamento',
    bg: colors.attentionSoft,
    text: colors.attentionText,
  },
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({
  variant,
  customLabel,
}) => {
  const cfg = BADGE_CONFIG[variant];

  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.label, { color: cfg.text }]}>
        {customLabel ?? cfg.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
