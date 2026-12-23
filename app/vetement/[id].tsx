import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { GarmentFields } from '@/components/GarmentFields';
import { GarmentTile } from '@/components/GarmentTile';
import { Button, IconButton, Screen, Sticker } from '@/components/ui';
import { track } from '@/lib/analytics';
import { useStore } from '@/state/AppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';
import type { Garment } from '@/types';

function lastWornText(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days <= 0) return 'Portée aujourd’hui';
  if (days === 1) return 'Portée hier';
  return `Portée il y a ${days} jours`;
}

/** Fiche d'un vêtement : voir, corriger, supprimer. */
export default function GarmentScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wardrobe, updateGarment, removeGarment } = useStore();
  const g = wardrobe.find((x) => x.id === id);

  if (!g) {
    return (
      <Screen>
        <View style={{ padding: 20, gap: 16 }}>
          <IconButton icon="chevronLeft" label="Retour" onPress={() => router.back()} />
          <AppText muted>Ce vêtement n’existe plus.</AppText>
        </View>
      </Screen>
    );
  }

  const set = (patch: Partial<Garment>) => {
    updateGarment(g.id, patch);
    track('garment_edited', { field: Object.keys(patch)[0] });
  };

  const remove = () =>
    Alert.alert('Retirer ce vêtement ?', 'Il ne sera plus proposé dans tes looks.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: () => { removeGarment(g.id); track('garment_removed'); router.back(); } },
    ]);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
        <IconButton icon="chevronLeft" label="Retour" onPress={() => router.back()} />
        <AppText style={{ fontFamily: fonts.display, fontSize: 18 }}>Ma pièce</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 32 }}>
        <Animated.View entering={ZoomIn.duration(motion.slow)} style={{ alignItems: 'center' }}>
          <GarmentTile garment={g} width={240} radius={28} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(motion.slow)} style={{ gap: 8 }}>
          <AppText style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 31 }}>{g.label}</AppText>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {g.wearCount > 0 ? <Sticker tone="highlight" label={`${g.wearCount} fois portée`} rotate={-2} /> : null}
            {g.lastWornAt ? <Sticker tone="primary" label={lastWornText(g.lastWornAt)} rotate={2} /> : <Sticker tone="highlight" label="Pas encore portée" rotate={-2} />}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(motion.slow)} style={{ gap: 10 }}>
          <AppText variant="eyebrow">Touche pour corriger</AppText>
          <GarmentFields value={{ ...g, pattern: g.pattern ?? 'Uni' }} extra={['formality', 'warmth']}
            onChange={(patch) => set(patch.colorName ? { ...patch, label: `${g.subtype} ${patch.colorName.toLowerCase()}` } : patch)} />
        </Animated.View>

        <Button label="Retirer de ma garde-robe" kind="ghost" onPress={remove} style={{ borderWidth: 1, borderColor: colors.chipBorder }} />
      </ScrollView>
    </Screen>
  );
}
