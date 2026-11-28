import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { apiClient, ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ApiPaciente } from '../types/api';

export const PatientsScreen: React.FC = () => {
  const [patients, setPatients] = useState<ApiPaciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  // Detalhe individual (gera log LEITURA_PACIENTE na auditoria)
  const [selected, setSelected] = useState<ApiPaciente | null>(null);

  // Cadastro rápido (SEM dados clínicos)
  const [createVisible, setCreateVisible] = useState(false);
  const [nome, setNome] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [cns, setCns] = useState('');
  const [endereco, setEndereco] = useState('');
  const [telefone, setTelefone] = useState('');
  const [microarea, setMicroarea] = useState('Microárea 01');
  const [saving, setSaving] = useState(false);

  const loadPatients = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listPacientes();
      setPatients(res.pacientes);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao carregar pacientes da equipe.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadPatients(false);
    }, [loadPatients])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        p.microarea.toLowerCase().includes(q) ||
        p.endereco.toLowerCase().includes(q)
    );
  }, [patients, query]);

  const handleOpenDetail = async (id: string) => {
    setError(null);
    try {
      const detail = await apiClient.getPaciente(id);
      setSelected(detail);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao abrir ficha do paciente.'
      );
    }
  };

  const handleCreate = async () => {
    if (!nome.trim() || !dataNascimento.trim() || !endereco.trim() || !microarea.trim()) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiClient.createPaciente({
        nome: nome.trim(),
        data_nascimento: dataNascimento.trim(),
        cns: cns.trim() ? cns.trim() : null,
        endereco: endereco.trim(),
        telefone: telefone.trim() ? telefone.trim() : null,
        microarea: microarea.trim(),
      });
      setNome('');
      setDataNascimento('');
      setCns('');
      setEndereco('');
      setTelefone('');
      setCreateVisible(false);
      await loadPatients(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao cadastrar paciente.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Pacientes da Equipe"
        subtitle={`${patients.length} cadastros • Somente identificação e endereço`}
      />

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar por nome, microárea ou endereço..."
          placeholderTextColor={colors.textMuted}
        />
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadPatients(true)}
            tintColor={colors.royalBright}
          />
        }
      >
        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.royalBright}
            style={{ marginTop: 32 }}
          />
        ) : (
          filtered.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.card}
              onPress={() => void handleOpenDetail(p.id)}
              activeOpacity={0.82}
            >
              <View style={styles.avatar}>
                <Ionicons name="person-outline" size={22} color={colors.royal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{p.nome}</Text>
                <Text style={styles.meta}>
                  {p.microarea} • Nasc.: {p.data_nascimento.slice(0, 10)}
                </Text>
                <Text style={styles.address} numberOfLines={1}>
                  {p.endereco}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <View style={styles.footerBar}>
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={() => setCreateVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="person-add-outline" size={20} color={colors.white} />
          <Text style={styles.ctaText}>Cadastro rápido de paciente</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de ficha (identificação/logística — zero dados clínicos) */}
      <Modal
        visible={selected !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selected ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Identificação do Paciente</Text>
                  <TouchableOpacity onPress={() => setSelected(null)}>
                    <Ionicons
                      name="close"
                      size={24}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.detailCard}>
                  <Text style={styles.detailName}>{selected.nome}</Text>
                  <Text style={styles.detailLine}>
                    Nascimento: {selected.data_nascimento.slice(0, 10)}
                  </Text>
                  <Text style={styles.detailLine}>
                    Microárea: {selected.microarea}
                  </Text>
                  <Text style={styles.detailLine}>
                    CNS: {selected.cns ?? 'Não informado'}
                  </Text>
                  <Text style={styles.detailLine}>
                    Endereço: {selected.endereco}
                  </Text>
                  <Text style={styles.detailLine}>
                    Telefone: {selected.telefone ?? 'Não informado'}
                  </Text>
                </View>

                <View style={styles.auditNotice}>
                  <Ionicons
                    name="shield-checkmark"
                    size={16}
                    color={colors.royal}
                  />
                  <Text style={styles.auditNoticeText}>
                    Esta consulta foi registrada em logs_auditoria (LGPD).
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal + Cadastro rápido */}
      <Modal
        visible={createVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Paciente (Sem Dados Clínicos)</Text>
              <TouchableOpacity onPress={() => setCreateVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Nome completo *</Text>
              <TextInput
                style={styles.input}
                value={nome}
                onChangeText={setNome}
                placeholder="Ex.: Mariana Lopes (Fictício)"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Data de nascimento (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                value={dataNascimento}
                onChangeText={setDataNascimento}
                placeholder="Ex.: 1995-08-20"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>CNS (opcional — 15 dígitos)</Text>
              <TextInput
                style={styles.input}
                value={cns}
                onChangeText={setCns}
                keyboardType="numeric"
                maxLength={15}
                placeholder="700000000000099"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Endereço para visita *</Text>
              <TextInput
                style={styles.input}
                value={endereco}
                onChangeText={setEndereco}
                placeholder="Rua das Flores, 120"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Telefone (opcional)</Text>
              <TextInput
                style={styles.input}
                value={telefone}
                onChangeText={setTelefone}
                placeholder="(11) 90000-0000"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Microárea *</Text>
              <TextInput
                style={styles.input}
                value={microarea}
                onChangeText={setMicroarea}
                placeholder="Microárea 01"
                placeholderTextColor={colors.textMuted}
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!nome.trim() ||
                    !dataNascimento.trim() ||
                    !endereco.trim() ||
                    saving) &&
                    styles.submitDisabled,
                ]}
                onPress={() => void handleCreate()}
                disabled={
                  !nome.trim() ||
                  !dataNascimento.trim() ||
                  !endereco.trim() ||
                  saving
                }
              >
                <Text style={styles.submitText}>
                  {saving ? 'Salvando...' : 'Salvar paciente na equipe'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: colors.urgentSoft,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 96,
    gap: spacing.sm + 2,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
    ...shadow.card,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.royal,
    marginTop: 2,
  },
  address: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footerBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ctaBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.floating,
  },
  ctaText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 25, 50, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  detailCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  detailName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  detailLine: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  auditNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.skySoft,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  auditNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.navy,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 10,
    marginBottom: 5,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  submitBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  submitDisabled: {
    opacity: 0.45,
  },
  submitText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
