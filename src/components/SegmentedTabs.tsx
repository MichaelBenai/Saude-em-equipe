import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '../theme/theme';

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
  badgeCount?: number;
  highlightRedBadge?: boolean;
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentOption<T>[];
  selected: T;
  onSelect: (key: T) => void;
}

export function SegmentedTabs<T extends string>({
  options,
  selected,
  onSelect,
}: SegmentedTabsProps<T>) {
  return (
    <View style={styles.container}>
      {options.map((option) => {
        const isActive = option.key === selected;
        return (
          <TouchableOpacity
            key={option.key}
            style={[styles.tab, isActive ? styles.tabActive : styles.tabInactive]}
            onPress={() => onSelect(option.key)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.label,
                isActive ? styles.labelActive : styles.labelInactive,
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
            {option.badgeCount !== undefined && option.badgeCount > 0 ? (
              option.highlightRedBadge ? (
                <View style={styles.redBadge}>
                  <Text style={styles.redBadgeText}>{option.badgeCount}</Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.inlineCount,
                    isActive ? styles.labelActive : styles.labelInactive,
                  ]}
                >
                  ({option.badgeCount})
                </Text>
              )
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    gap: 5,
  },
  tabActive: {
    backgroundColor: colors.royalBright,
  },
  tabInactive: {
    backgroundColor: '#EBF0F7',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  labelActive: {
    color: colors.white,
  },
  labelInactive: {
    color: colors.textSecondary,
  },
  inlineCount: {
    fontSize: 13,
    fontWeight: '700',
  },
  redBadge: {
    backgroundColor: colors.urgentBg,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  redBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
});
