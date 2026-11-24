import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../components/AppHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { useAppData } from '../context/AppDataContext';
import { HEALTH_GROUPS } from '../data/seedData';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, shadow, spacing } from '../theme/theme';

type GroupsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'PacientesTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const GroupsScreen: React.FC = () => {
  const navigation = useNavigation<GroupsNavProp>();
  const { db, getGroupCount, totalPatientsCount } = useAppData();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!normalizedQuery) return HEALTH_GROUPS;
    return HEALTH_GROUPS.filter((group) =>
      group.title.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const matchingPatients = useMemo(() => {
    if (!normalizedQuery) return [];
    return db.patients.filter(
      (p) =>
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.conditionSummary.toLowerCase().includes(normalizedQuery) ||
        p.microarea.toLowerCase().includes(normalizedQuery) ||
        p.acsName.toLowerCase().includes(normalizedQuery)
    );
  }, [db.patients, normalizedQuery]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Acompanhamentos"
        subtitle={`${totalPatientsCount} pacientes monitorados na UBS`}
        onBack={() => navigation.navigate('InicioTab')}
        rightIcon={searchOpen ? 'close' : 'search'}
        onRightPress={() => {
          setSearchOpen((prev) => {
            if (prev) setQuery('');
            return !prev;
          });
        }}
      />

      {searchOpen ? (
        <View style={styles.searchBarWrap}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar grupo, paciente, microárea ou ACS..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoFocus
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionHint}>
          Grupos prioritários da Atenção Primária (toque para ver registros)
        </Text>

        {filteredGroups.map((group) => {
          const palette = colors.groups[group.id];
          const count = getGroupCount(group.id);
          return (
            <TouchableOpacity
              key={group.id}
              style={[styles.groupCard, { backgroundColor: palette.cardBg }]}
              onPress={() =>
                navigation.navigate('GroupPatients', { groupId: group.id })
              }
              activeOpacity={0.82}
            >
              <View style={[styles.iconBox, { backgroundColor: palette.iconBg }]}>
                <MaterialCommunityIcons
                  name={group.iconName as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={30}
                  color={palette.accent}
                />
              </View>

              <View style={styles.groupInfo}>
                <Text style={styles.groupTitle}>{group.title}</Text>
                <Text style={styles.groupSubtitle}>
                  {count} {group.subtitleSuffix}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          );
        })}

        {normalizedQuery.length > 0 ? (
          <View style={styles.searchResultsSection}>
            <Text style={styles.resultsHeader}>
              Pacientes encontrados ({matchingPatients.length})
            </Text>
            {matchingPatients.length === 0 ? (
              <Text style={styles.emptyText}>
                Nenhum paciente corresponde à busca "{query}".
              </Text>
            ) : (
              matchingPatients.map((patient) => (
                <TouchableOpacity
                  key={patient.id}
                  style={styles.patientResultCard}
                  onPress={() =>
                    navigation.navigate('GroupPatients', {
                      groupId: patient.groupId,
                    })
                  }
                  activeOpacity={0.8}
                >
                  <View style={styles.patientResultTop}>
                    <Text style={styles.patientName}>{patient.name}</Text>
                    <PriorityBadge variant={patient.priority} />
                  </View>
                  <Text style={styles.patientMeta}>
                    {patient.microarea} • ACS: {patient.acsName}
                  </Text>
                  <Text style={styles.patientCondition}>
                    {patient.conditionSummary}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchBarWrap: {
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
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 28,
    gap: spacing.md,
  },
  sectionHint: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 2,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(15, 37, 68, 0.06)',
    ...shadow.card,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupInfo: {
    flex: 1,
    marginLeft: 14,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  groupSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
    fontWeight: '500',
  },
  searchResultsSection: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  resultsHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  patientResultCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  patientResultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  patientName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  patientMeta: {
    fontSize: 12,
    color: colors.royal,
    fontWeight: '600',
  },
  patientCondition: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
