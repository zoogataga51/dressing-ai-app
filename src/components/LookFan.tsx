import { Image } from 'expo-image';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { motion } from '@/theme/tokens';

/** Format des photos de looks (assets/duels). */
export const LOOK_RATIO = 3 / 4;

/** 1 à 3 photos de looks en éventail, comme des tirages posés sur une table. La première est au centre, devant. */
export function LookFan({ images, height, width }: { images: number[]; height: number; width: number }) {
  const { colors } = useTheme();
  const list = images.slice(0, 3);
  if (!list.length) return null;
  const n = list.length;
  const spread = n === 1 ? 1 : n === 2 ? 1.75 : 2.3; // largeur totale, en nombre de photos
  const w = Math.floor(Math.min((height - 24) * LOOK_RATIO, width / spread));
  const h = w / LOOK_RATIO;
  const place = n === 1 ? [{ x: 0, r: -2, s: 1 }]
    : n === 2 ? [{ x: -0.37, r: -4, s: 1 }, { x: 0.37, r: 4, s: 1 }]
    : [{ x: 0, r: -1, s: 1 }, { x: -0.62, r: -8, s: 0.86 }, { x: 0.62, r: 8, s: 0.86 }];
  return (
    <View accessible={false} style={{ height: h + 24, width, alignSelf: 'center' }}>
      {list.map((src, k) => (
        <Animated.View key={src} entering={ZoomIn.delay(120 + (n - k) * 90).duration(motion.slow)} style={{ position: 'absolute', top: 12, left: width / 2 - w / 2, zIndex: n - k }}>
          <View style={{ width: w, height: h, padding: 5, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder,
            shadowColor: colors.shadow, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
            transform: [{ translateX: place[k].x * w }, { rotate: `${place[k].r}deg` }, { scale: place[k].s }] }}>
            <Image source={src} style={{ flex: 1, borderRadius: 15 }} contentFit="cover" transition={250} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}
