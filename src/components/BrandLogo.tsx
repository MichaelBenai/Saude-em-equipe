import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/theme';

interface BrandLogoProps {
  size?: number;
  variant?: 'onDark' | 'onLight';
}

/**
 * Logotipo Saúde em Equipe: coração com ícone de equipe no centro,
 * reproduzindo a marca presente no cabeçalho e rodapé do mockup.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 54,
  variant = 'onDark',
}) => {
  const heartColor = variant === 'onDark' ? colors.white : colors.royal;
  const peopleColor = variant === 'onDark' ? colors.royal : colors.white;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <MaterialCommunityIcons name="heart" size={size} color={heartColor} />
      <View style={styles.overlay}>
        <MaterialCommunityIcons
          name="account-group"
          size={Math.round(size * 0.46)}
          color={peopleColor}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 2,
  },
});
