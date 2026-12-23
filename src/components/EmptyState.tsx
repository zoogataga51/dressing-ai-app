import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Button } from './ui';
import { useTheme } from '@/theme/ThemeProvider';
import { motion } from '@/theme/tokens';

/** Écran encore vide : trois cartes en éventail, une phrase, et l'action à faire ensuite. */
export function EmptyState({ icons, title, text, action, onPress }: { icons: [IconName, IconName, IconName]; title: string; text: string; action: string; onPress: () => void }) {
  const { colors } = useTheme();
  const cards = [
    { bg: colors.highlight, fg: colors.onHighlight, rotate: '-10deg', x: 14, y: 6 },
    { bg: colors.primary, fg: colors.onPrimary, rotate: '0deg', x: 0, y: -8 },
    { bg: colors.accent, fg: colors.onAccent, rotate: '10deg', x: -14, y: 6 },
  ];
  return (
    <View style={{ alignItems: 'center', gap: 22, paddingHorizontal: 12, paddingTop: 28 }}>
      <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {cards.map((c, i) => (
          <Animated.View key={i} entering={ZoomIn.delay(i * motion.stagger).duration(motion.base)} style={{ zIndex: i === 1 ? 1 : 0 }}>
            <View style={{ width: 78, height: 104, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, borderWidth: 3, borderColor: colors.background,
              transform: [{ translateX: c.x }, { translateY: c.y }, { rotate: c.rotate }] }}>
              <Icon name={icons[i]} size={38} color={c.fg} strokeWidth={1.4} />
            </View>
          </Animated.View>
        ))}
      </View>
      <Animated.View entering={FadeInDown.delay(120).duration(motion.slow)} style={{ alignItems: 'center', gap: 8 }}>
        <AppText variant="title" style={{ textAlign: 'center' }}>{title}</AppText>
        <AppText muted style={{ textAlign: 'center' }}>{text}</AppText>
      </Animated.View>
      <Button label={action} onPress={onPress} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}
