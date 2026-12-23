/** Briques communes au questionnaire de l'inscription et aux préférences du Profil. */
import { View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import type { Option } from '@/data/questionnaire';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';

export function OptionCard({ option, selected, onPress, note }: { option: Option; selected: boolean; onPress: () => void; note?: string }) {
  const { colors } = useTheme();
  const anim = useAnimatedStyle(() => ({
    borderColor: withTiming(selected ? colors.primary : colors.surfaceBorder, { duration: motion.base }),
    backgroundColor: withTiming(selected ? colors.primarySoft : colors.surface, { duration: motion.base }),
  }), [selected, colors]);
  const check = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(selected ? 1 : 0, motion.spring) }] }), [selected]);
  const hint = note ?? option.hint;
  return (
    <PressableScale accessibilityRole="checkbox" accessibilityState={{ checked: selected }} haptic="select" onPress={onPress} pressedScale={0.97}>
      <Animated.View style={[{ minHeight: 58, borderRadius: 18, borderWidth: 2, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }, anim]}>
        {option.swatch ? <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: option.swatch, borderWidth: 1, borderColor: colors.chipBorder }} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={{ fontFamily: fonts.displayBold, fontSize: 16 }}>{option.label}</AppText>
          {hint ? <AppText variant="small" muted>{hint}</AppText> : null}
        </View>
        <Animated.View style={[{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, check]}>
          <Icon name="check" size={12} color={colors.onPrimary} strokeWidth={3} />
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}

/** À quoi sert la réponse, et à qui elle est transmise. Même texte à l'inscription, dans le Profil et pour les comptes existants. */
export const COVERAGE_WHY = 'Ces réponses peuvent révéler ta religion, surtout «\u00A0Je porte le voile\u00A0». Elles servent uniquement à composer tes looks\u00A0: ' +
  'on les enregistre dans ton compte et on les transmet à Gemini, l’IA de Google qui compose les tenues. Tu peux les modifier ou les effacer dans ton Profil.';

/** Accord explicite pour les réponses sensibles : une case à cocher, jamais cochée d'avance. */
export function CoverageConsent({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  const { colors } = useTheme();
  const box = useAnimatedStyle(() => ({
    borderColor: withTiming(checked ? colors.primary : colors.textMuted, { duration: motion.base }),
    backgroundColor: withTiming(checked ? colors.primary : colors.surface, { duration: motion.base }),
  }), [checked, colors]);
  return (
    <Animated.View entering={FadeInDown.duration(motion.base)} style={{ borderRadius: 18, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.surface, padding: 14, gap: 12 }}>
      <AppText variant="small" muted>{COVERAGE_WHY}</AppText>
      <PressableScale accessibilityRole="checkbox" accessibilityState={{ checked }} haptic="select" pressedScale={0.98} onPress={onToggle}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Animated.View style={[{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, box]}>
          {checked ? <Icon name="check" size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
        </Animated.View>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>J’accepte cette utilisation de mes réponses.</AppText>
      </PressableScale>
    </Animated.View>
  );
}
