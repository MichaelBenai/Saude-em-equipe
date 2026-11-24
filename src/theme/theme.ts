import { Platform } from 'react-native';

/**
 * Tokens centrais de identidade visual do Saúde em Equipe (UBS).
 * Altere cores, espaçamentos e tipografia aqui para atualizar todo o app.
 */
export const colors = {
  // Azul institucional predominante
  navyDark: '#0A347A',
  navy: '#0D47A1',
  royal: '#1565C0',
  royalBright: '#1976D2',
  skySoft: '#E3F2FD',

  // Superfícies e textos
  background: '#F2F6FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F7F9FC',
  border: '#E1E8F2',
  borderStrong: '#CBD7E6',
  textPrimary: '#0F2544',
  textSecondary: '#4B5E78',
  textMuted: '#7B8CA5',
  white: '#FFFFFF',

  // Alertas e prioridades
  urgentBg: '#E53935',
  urgentSoft: '#FFEBEE',
  urgentText: '#FFFFFF',

  attentionBg: '#FBC02D',
  attentionSoft: '#FFF8E1',
  attentionText: '#4A3400',

  scheduledBg: '#CFE7FF',
  scheduledText: '#0D47A1',

  routineBg: '#D8ECFF',
  routineText: '#1565C0',

  successBg: '#DCFCE7',
  successSolid: '#2E7D32',
  successText: '#166534',

  // Categorias de acompanhamento (cards pastéis fiéis ao mockup)
  groups: {
    gestantes: {
      cardBg: '#FCE6EE',
      iconBg: '#FAD1DF',
      accent: '#D81B60',
    },
    cronicos: {
      cardBg: '#FDEBEB',
      iconBg: '#FAD4D4',
      accent: '#E53935',
    },
    visitas_acs: {
      cardBg: '#E6F5EA',
      iconBg: '#CDEBD6',
      accent: '#2E7D32',
    },
    criancas: {
      cardBg: '#E4F2FD',
      iconBg: '#CAE5FB',
      accent: '#1E88E5',
    },
    idosos: {
      cardBg: '#EEEAF9',
      iconBg: '#DDD5F4',
      accent: '#674AB8',
    },
    acamados: {
      cardBg: '#FEF6DF',
      iconBg: '#FBE9B6',
      accent: '#C98A00',
    },
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const shadow = {
  card: Platform.select({
    ios: {
      shadowColor: '#0A2540',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: '#0A2540',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#0D47A1',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 12,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#0D47A1',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 12,
    },
  }),
};
