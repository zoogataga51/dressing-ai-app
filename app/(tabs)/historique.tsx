import { useRouter } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { GarmentTile } from '@/components/GarmentTile';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/ui';
import { localDate } from '@/lib/date';
import { missingForFirstLook } from '@/lib/firstLook';
import { useStore } from '@/state/AppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion, space } from '@/theme/tokens';
import { MOODS, type Garment } from '@/types';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { history, wardrobe } = useStore();
  const { width } = useWindowDimensions();
  // Six pièces au plus par look : toutes tiennent sur une ligne.
  const photoWidth = Math.floor((width - 40 - 30 - 5 * 6) / 6);
  const byId = new Map(wardrobe.map((g) => [g.id, g]));

  const now = new Date();
  const monthKey = localDate(now).slice(0, 7);
  const thisMonth = history.filter((h) => h.date.startsWith(monthKey)).length;
  const mostWorn = wardrobe.filter((g) => g.wearCount > 0).sort((a, b) => b.wearCount - a.wearCount)[0];
  const monthName = now.toLocaleDateString('fr-FR', { month: 'long' });

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: space.lg }}>
        <View style={{ gap: 2 }}>
          <AppText variant="eyebrow">{monthName}</AppText>
          <AppText variant="hero">Mes looks</AppText>
        </View>

        {history.length ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Animated.View entering={FadeInDown.duration(motion.slow)} style={{ flex: 1, minHeight: 92, backgroundColor: colors.primary, borderRadius: 20, padding: 14, gap: 6 }}>
              <AppText variant="smallStrong" color={colors.onPrimary} style={{ opacity: 0.85 }}>Ce mois-ci</AppText>
              <AppText variant="title" color={colors.onPrimary}>{thisMonth} {thisMonth > 1 ? 'looks' : 'look'}</AppText>
            </Animated.View>
            {mostWorn ? <Animated.View entering={FadeInDown.delay(60).duration(motion.slow)} style={{ flex: 1, minHeight: 92, backgroundColor: colors.highlight, borderRadius: 20, padding: 14, gap: 6, transform: [{ rotate: '1deg' }] }}>
              <AppText variant="smallStrong" color={colors.onHighlight} style={{ opacity: 0.8 }}>Pièce la plus portée</AppText>
              <AppText variant="heading" color={colors.onHighlight} numberOfLines={2}>{mostWorn.label}</AppText>
            </Animated.View> : null}
          </View>
        ) : null}

        {!history.length ? (
          <EmptyState icons={['calendar', 'hanger', 'sparkle']} title="Ton carnet de looks" text={`Touche «\u00A0Je porte ce look\u00A0» le matin\u00A0: chaque tenue se range ici, avec ses photos.`}
            {...(missingForFirstLook(wardrobe).length
              ? { action: 'Ajouter mes vêtements', onPress: () => router.push('/ajout') }
              : { action: 'Voir mes looks du jour', onPress: () => router.navigate('/(tabs)') })} />
        ) : null}

        <View style={{ gap: 10 }}>
          {history.map((h, k) => {
            const d = new Date(h.date + 'T12:00:00');
            const day = d.toLocaleDateString('fr-FR', { weekday: 'short' }).toUpperCase();
            const pieces = h.outfit.garmentIds.map((id) => byId.get(id)).filter((g): g is Garment => !!g);
            const mood = MOODS.find((m) => m.id === h.mood)?.label.toLowerCase();
            return (
              <Animated.View key={h.date} entering={FadeInDown.delay(120 + k * motion.stagger).duration(motion.slow)}>
                <PressableScale pressedScale={0.98} accessibilityRole="button" onPress={() => router.push(`/look/${h.date}`)}
                  style={{ gap: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.surface }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ minWidth: 44, alignItems: 'center' }}>
                      <AppText style={{ fontFamily: fonts.display, fontSize: 26, lineHeight: 28 }}>{d.getDate()}</AppText>
                      <AppText variant="tiny" muted style={{ letterSpacing: 1 }}>{day}</AppText>
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <AppText style={{ fontFamily: fonts.display, fontSize: 19 }}>{h.outfit.name}</AppText>
                      <AppText variant="small" muted style={{ fontSize: 12 }}>{h.tempC != null ? `${h.tempC}° · ` : ''}{h.mood === 'free' ? 'au choix du styliste' : `look ${mood}`}</AppText>
                    </View>
                    <Icon name="chevronRight" size={16} color={colors.textMuted} />
                  </View>
                  {/* Les pièces retirées de la garde-robe n'ont plus de photo : le détail du look le dit. */}
                  {pieces.length ? (
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {pieces.slice(0, 6).map((g) => <GarmentTile key={g.id} garment={g} width={photoWidth} radius={10} />)}
                    </View>
                  ) : null}
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}
