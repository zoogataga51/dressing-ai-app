import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, FadeOutUp, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { GarmentTile } from '@/components/GarmentTile';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Chip, IconButton, Screen } from '@/components/ui';
import { missingForFirstLook, missingSentence } from '@/lib/firstLook';
import { useStore } from '@/state/AppStore';
import { isPending, useDrafts } from '@/state/drafts';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion, space } from '@/theme/tokens';
import { CATEGORY_LABELS, type Category } from '@/types';

const FILTERS: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'Tout' },
  { id: 'top', label: 'Hauts' },
  { id: 'bottom', label: 'Bas' },
  { id: 'dress', label: 'Robes' },
  { id: 'outer', label: 'Vestes' },
  { id: 'shoes', label: 'Chaussures' },
  { id: 'accessory', label: 'Accessoires' },
];

/** Sans majuscules ni accents : « ecru » trouve « Écru ». */
const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function WardrobeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { wardrobe } = useStore();
  const { drafts } = useDrafts();
  const analyzing = drafts.some(isPending);
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  // Seulement les catégories présentes ; si la dernière pièce de la catégorie choisie disparaît, on revient à « Tout ».
  const filters = FILTERS.filter((f) => f.id === 'all' || wardrobe.some((g) => g.category === f.id));
  const active = filters.some((f) => f.id === filter) ? filter : 'all';
  const q = plain(query.trim());
  // Une recherche porte toujours sur toute la garde-robe, quel que soit le filtre.
  const items = useMemo(() => wardrobe.filter((g) => (q
    ? plain(`${g.label} ${g.colorName} ${g.subtype} ${g.material} ${CATEGORY_LABELS[g.category]}`).includes(q)
    : active === 'all' || g.category === active)), [wardrobe, active, q]);
  const forgotten = wardrobe.filter((g) => !g.lastWornAt || Date.now() - new Date(g.lastWornAt).getTime() > 30 * 86_400_000).length;
  const tileW = (width - 40 - 20) / 3;

  return (
    <Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ gap: 2 }}>
            <AppText variant="eyebrow">{items.length} {items.length > 1 ? 'pièces' : 'pièce'}{!q && active !== 'all' ? ` · ${CATEGORY_LABELS[active]}` : ''}</AppText>
            <AppText variant="hero">Ma garde-robe</AppText>
          </View>
          {wardrobe.length ? <IconButton icon={searching ? 'close' : 'search'} label={searching ? 'Fermer la recherche' : 'Rechercher'} onPress={() => { setSearching((v) => !v); setQuery(''); }} /> : null}
        </View>
        {searching ? (
          <Animated.View entering={FadeInUp.duration(motion.base)} exiting={FadeOutUp.duration(motion.fast)}>
            <TextInput autoFocus value={query} onChangeText={setQuery} placeholder="Un vêtement, une couleur…" placeholderTextColor={colors.textSubtle}
              returnKeyType="search" style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.chipBorder, backgroundColor: colors.surface,
                paddingHorizontal: 14, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text }} />
          </Animated.View>
        ) : null}
        {!searching && drafts.length ? (
          <PressableScale accessibilityRole="button" onPress={() => router.push('/ajout')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.inverse, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }}>
            <Icon name="camera" size={20} color={colors.onInverse} />
            <AppText variant="smallStrong" color={colors.onInverse} style={{ flex: 1 }}>
              {drafts.length > 1 ? `${drafts.length} pièces t’attendent` : 'Une pièce t’attend'}{'\u00A0: '}{analyzing ? 'analyse en cours…' : 'termine l’ajout.'}
            </AppText>
            <Icon name="chevronRight" size={18} color={colors.onInverse} />
          </PressableScale>
        ) : !searching && wardrobe.length && missingForFirstLook(wardrobe).length ? (
          <PressableScale onPress={() => router.push('/ajout')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.inverse, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 }}>
            <Icon name="camera" size={20} color={colors.onInverse} />
            <AppText variant="smallStrong" color={colors.onInverse} style={{ flex: 1 }}>
              Pour ton premier look, ajoute {missingSentence(missingForFirstLook(wardrobe))}.
            </AppText>
            <Icon name="chevronRight" size={18} color={colors.onInverse} />
          </PressableScale>
        ) : !searching && forgotten > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.highlight, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, transform: [{ rotate: '-1deg' }] }}>
            <Icon name="sparkle" size={20} color={colors.onHighlight} />
            <AppText variant="smallStrong" color={colors.onHighlight} style={{ flex: 1 }}>
              {forgotten} {forgotten > 1 ? 'pièces à ressortir' : 'pièce à ressortir'} : on les glisse dans tes prochains looks.
            </AppText>
          </View>
        ) : null}
      </View>

      {q || !wardrobe.length ? <View style={{ height: space.md }} /> : (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: space.md }}>
            {filters.map((f) => <Chip key={f.id} label={f.label} selected={active === f.id} onPress={() => setFilter(f.id)} />)}
          </ScrollView>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 110 }}>
        <View key={active} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 14 }}>
          {items.map((g, k) => (
            <Animated.View key={g.id} entering={FadeInDown.delay(Math.min(k, 9) * 35).duration(motion.base)} layout={LinearTransition}
              style={{ width: tileW }}>
              <PressableScale accessibilityRole="button" accessibilityLabel={g.label} pressedScale={0.95} onPress={() => router.push(`/vetement/${g.id}`)} style={{ gap: 6 }}>
                <GarmentTile garment={g} width={tileW} />
                <AppText variant="smallStrong" numberOfLines={2} style={{ fontSize: 12, lineHeight: 16 }}>{g.label}</AppText>
              </PressableScale>
            </Animated.View>
          ))}
        </View>
        {!wardrobe.length && !drafts.length ? (
          <EmptyState icons={['top', 'bottom', 'shoes']} title={'Ta garde-robe commence\u00A0ici'}
            text="Prends en photo les pièces que tu portes souvent. Un haut, un bas et une paire de chaussures suffisent pour ton premier look."
            action="Ajouter mes vêtements" onPress={() => router.push('/ajout')} />
        ) : q && !items.length ? (
          <View style={{ alignItems: 'center', gap: 6, marginTop: 32 }}>
            <AppText muted style={{ textAlign: 'center' }}>Aucune pièce pour «{'\u00A0'}{query.trim()}{'\u00A0'}».</AppText>
            <PressableScale accessibilityRole="button" onPress={() => setQuery('')} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
              <AppText variant="bodyStrong" color={colors.primary}>Voir toute ma garde-robe</AppText>
            </PressableScale>
          </View>
        ) : null}
      </ScrollView>

      {wardrobe.length || drafts.length ? (
        <Animated.View entering={ZoomIn.delay(200).springify()} style={{ position: 'absolute', right: 20, bottom: 20 }}>
          <PressableScale accessibilityRole="button" accessibilityLabel="Ajouter un vêtement" haptic="medium" onPress={() => router.push('/ajout')}
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
              shadowColor: colors.accent, shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 5 }}>
            <Icon name="plus" size={26} color={colors.onAccent} strokeWidth={2.2} />
          </PressableScale>
        </Animated.View>
      ) : null}
    </Screen>
  );
}
