import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { apiClient, ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import {
  ApiDemanda,
  ApiRelatorioResumo,
  CARGO_LABELS,
  CATEGORIA_LABELS,
} from '../types/api';

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user, logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estado operacional
  const [patientsTotal, setPatientsTotal] = useState(0);
  const [demands, setDemands] = useState<ApiDemanda[]>([]);

  // Estado gestor
  const [gestorReport, setGestorReport] = useState<ApiRelatorioResumo | null>(
    null
  );
  const [activeProfessionals, setActiveProfessionals] = useState(0);

  const isGestor = user?.cargo === 'Gestor';

  const loadDashboard = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        if (isGestor) {
          const [reportRes, profsRes] = await Promise.all([
            apiClient.getRelatorioResumo(),
            apiClient.listProfissionais(),
          ]);
          setGestorReport(reportRes);
          setActiveProfessionals(
            profsRes.profissionais.filter((p) => p.ativo).length
          );
        } else {
          const [pacRes, demRes] = await Promise.all([
            apiClient.listPacientes(),
            apiClient.listDemandas(),
          ]);
          setPatientsTotal(pacRes.total);
          setDemands(demRes.demandas);
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Erro ao carregar o painel da UBS.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isGestor]
  );

  useFocusEffect(
    useCallback(() => {
      void loadDashboard(false);
    }, [loadDashboard])
  );

  const recebidasCount = demands.filter((d) => d.status === 'Recebida').length;
  const emAndamentoCount = demands.filter(
    (d) => d.status === 'Em_Andamento'
  ).length;
  const urgentDemand = demands.find(
    (d) => d.prioridade === 'Urgente' && d.status !== 'Resolvida'
  );

  const totalDemandsGestor =
    gestorReport?.demandas_por_status.reduce((acc, s) => acc + s.total, 0) ?? 0;

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={[colors.navyDark, colors.navy, colors.royal]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: Math.max(insets.top, 14) + 12 }]}
      >
        <View style={styles.heroRow}>
          <View style={styles.brandRow}>
            <BrandLogo size={52} variant="onDark" />
            <View>
              <Text style={styles.brandTitle}>Saúde</Text>
              <Text style={styles.brandTitle}>em Equipe</Text>
              <Text style={styles.brandSubtitle}>PILOTO LGPD • UBS</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.logoutIconBtn}
            onPress={() => void logout()}
            accessibilityLabel="Sair da conta"
          >
            <Ionicons name="log-out-outline" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadDashboard(true)}
            tintColor={colors.royalBright}
          />
        }
      >
        {/* Saudação ao profissional autenticado */}
        <View style={styles.greetingCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={24} color={colors.white} />
          </View>
          <View style={styles.greetingInfo}>
            <Text style={styles.greetingTitle} numberOfLines={1}>
              Olá, {user?.nome}
            </Text>
            <Text style={styles.greetingUnit}>
              {user ? CARGO_LABELS[user.cargo] : ''}
            </Text>
          </View>
          <View style={styles.lgpdPill}>
            <Ionicons name="shield-checkmark" size={14} color={colors.successSolid} />
            <Text style={styles.lgpdPillText}>LGPD</Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={colors.urgentBg} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.royalBright} />
            <Text style={styles.loadingText}>Carregando dados seguros da UBS...</Text>
          </View>
        ) : isGestor ? (
          <>
            {/* Visão do Gestor (RBAC: apenas gestão de equipe e números anonimizados) */}
            <View style={styles.summaryStrip}>
              <View style={styles.summaryPill}>
                <Text style={styles.summaryNum}>{activeProfessionals}</Text>
                <Text style={styles.summaryLbl}>Profissionais ativos</Text>
              </View>
              <View style={styles.summaryPill}>
                <Text style={styles.summaryNum}>
                  {gestorReport?.total_equipes_ativas ?? 0}
                </Text>
                <Text style={styles.summaryLbl}>Equipes ativas</Text>
              </View>
              <View style={styles.summaryPill}>
                <Text style={styles.summaryNum}>{totalDemandsGestor}</Text>
                <Text style={styles.summaryLbl}>Demandas (UBS)</Text>
              </View>
            </View>

            <View style={styles.grid}>
              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('ProfissionaisTab')}
                activeOpacity={0.82}
              >
                <View style={[styles.tileIconWrap, { backgroundColor: '#E3F2FD' }]}>
                  <MaterialCommunityIcons
                    name="shield-account"
                    size={34}
                    color={colors.royal}
                  />
                </View>
                <Text style={styles.tileTitle}>Profissionais</Text>
                <Text style={styles.tileSubtitle}>Cadastrar e desativar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('RelatoriosTab')}
                activeOpacity={0.82}
              >
                <View style={[styles.tileIconWrap, { backgroundColor: '#E8F5E9' }]}>
                  <MaterialCommunityIcons
                    name="chart-bar"
                    size={34}
                    color="#2E7D32"
                  />
                </View>
                <Text style={styles.tileTitle}>Relatórios</Text>
                <Text style={styles.tileSubtitle}>100% anonimizados</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.infoNote}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.navy}
              />
              <Text style={styles.infoNoteText}>
                Perfil Gestor (LGPD): o acesso a fichas nominais de pacientes é
                restrito às equipes assistenciais. Aqui você gerencia acessos e
                acompanha indicadores agregados da UBS.
              </Text>
            </View>
          </>
        ) : (
          <>
            {/* Visão Operacional isolada à equipe do profissional */}
            <View style={styles.summaryStrip}>
              <View style={styles.summaryPill}>
                <Text style={styles.summaryNum}>{patientsTotal}</Text>
                <Text style={styles.summaryLbl}>Pacientes (equipe)</Text>
              </View>
              <View style={styles.summaryPill}>
                <Text style={[styles.summaryNum, { color: colors.urgentBg }]}>
                  {recebidasCount}
                </Text>
                <Text style={styles.summaryLbl}>Recebidas</Text>
              </View>
              <View style={styles.summaryPill}>
                <Text style={[styles.summaryNum, { color: colors.royal }]}>
                  {emAndamentoCount}
                </Text>
                <Text style={styles.summaryLbl}>Em andamento</Text>
              </View>
            </View>

            <View style={styles.grid}>
              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('DemandasTab')}
                activeOpacity={0.82}
              >
                {recebidasCount > 0 ? (
                  <View style={styles.tileBadge}>
                    <Text style={styles.tileBadgeText}>{recebidasCount}</Text>
                  </View>
                ) : null}
                <View style={[styles.tileIconWrap, { backgroundColor: '#FCE4EC' }]}>
                  <MaterialCommunityIcons
                    name="comment-processing"
                    size={34}
                    color="#E91E63"
                  />
                </View>
                <Text style={styles.tileTitle}>Demandas</Text>
                <Text style={styles.tileSubtitle}>Painel da equipe</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('PacientesTab')}
                activeOpacity={0.82}
              >
                <View style={[styles.tileIconWrap, { backgroundColor: '#E1F5FE' }]}>
                  <MaterialCommunityIcons
                    name="account-group"
                    size={34}
                    color="#0288D1"
                  />
                </View>
                <Text style={styles.tileTitle}>Pacientes</Text>
                <Text style={styles.tileSubtitle}>
                  {patientsTotal} na sua equipe
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('AgendaTab')}
                activeOpacity={0.82}
              >
                <View style={[styles.tileIconWrap, { backgroundColor: '#E3F2FD' }]}>
                  <MaterialCommunityIcons
                    name="calendar-month"
                    size={34}
                    color="#1976D2"
                  />
                </View>
                <Text style={styles.tileTitle}>Agenda</Text>
                <Text style={styles.tileSubtitle}>Por data prevista</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.tile}
                onPress={() => navigation.navigate('MaisTab')}
                activeOpacity={0.82}
              >
                <View style={[styles.tileIconWrap, { backgroundColor: '#EDE7F6' }]}>
                  <MaterialCommunityIcons
                    name="shield-check"
                    size={34}
                    color="#674AB8"
                  />
                </View>
                <Text style={styles.tileTitle}>Sessão & LGPD</Text>
                <Text style={styles.tileSubtitle}>Perfil e auditoria</Text>
              </TouchableOpacity>
            </View>

            {urgentDemand ? (
              <TouchableOpacity
                style={styles.urgentBanner}
                onPress={() => navigation.navigate('DemandasTab')}
                activeOpacity={0.85}
              >
                <View style={styles.urgentIconWrap}>
                  <Ionicons name="alert-circle" size={22} color={colors.urgentBg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.urgentTitle}>Demanda urgente na equipe</Text>
                  <Text style={styles.urgentDesc} numberOfLines={1}>
                    {CATEGORIA_LABELS[urgentDemand.categoria]} •{' '}
                    {urgentDemand.paciente_nome}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.urgentBg}
                />
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandTitle: {
    color: colors.white,
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 23,
  },
  brandSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
    letterSpacing: 0.8,
  },
  logoutIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 28,
    gap: spacing.md,
  },
  greetingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.royalBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  greetingTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  greetingUnit: {
    fontSize: 12,
    color: colors.royal,
    fontWeight: '600',
    marginTop: 2,
  },
  lgpdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successBg,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  lgpdPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.successText,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.urgentSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryPill: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryNum: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.navy,
  },
  summaryLbl: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  tile: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  tileBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.urgentBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tileBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  tileIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  tileSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
    textAlign: 'center',
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.skySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  infoNoteText: {
    flex: 1,
    fontSize: 12,
    color: colors.navyDark,
    lineHeight: 18,
  },
  urgentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.urgentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    gap: 10,
  },
  urgentIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B71C1C',
  },
  urgentDesc: {
    fontSize: 12,
    color: '#7F1D1D',
    marginTop: 2,
  },
});
