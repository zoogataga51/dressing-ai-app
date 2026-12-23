import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import Animated, {
  FadeInDown, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { ChipRow } from '@/components/ChipRow';
import { PHOTO_RATIO, WholePhoto } from '@/components/GarmentTile';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Button, Chip, IconButton, ProgressBar, Screen, Sticker } from '@/components/ui';
import { analyzeGarment, type GarmentGuess } from '@/lib/ai';
import { preparePhoto } from '@/lib/photo';
import { missingForFirstLook } from '@/lib/firstLook';
import { track } from '@/lib/analytics';
import { newId, useStore } from '@/state/AppStore';
import { useAuth } from '@/state/AuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';
import { CATEGORY_OPTIONS as CATEGORIES, COLOR_OPTIONS as COLORS, FIT_OPTIONS as FITS, PATTERN_OPTIONS as PATTERNS, SEASON_OPTIONS as SEASONS } from '@/data/garmentOptions';

const TARGET = 10; // nombre de pièces avant le premier look

function ScanLine() {
  const { colors } = useTheme();
  const y = useSharedValue(-120);
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(120, { duration: 900 }), withTiming(-120, { duration: 900 })), -1);
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: '50%', height: 3, backgroundColor: colors.primary,
      shadowColor: colors.primary, shadowOpacity: 0.6, shadowRadius: 12 }, style]} />
  );
}

export default function AddGarmentScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const { addGarment, wardrobe } = useStore();
  const { userId } = useAuth();

  const [photo, setPhoto] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [guess, setGuess] = useState<GarmentGuess | null>(null);
  const [added, setAdded] = useState(0);
  const [garmentId, setGarmentId] = useState(newId);

  const pickPhoto = async (fromCamera: boolean) => {
    const perm = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Autorisation nécessaire', 'Autorise l’accès dans les réglages du téléphone pour ajouter tes vêtements.');
      return;
    }
    // Pas d'écran de recadrage : l'iPhone n'y propose que le carré, qui coupait les vêtements longs.
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const res = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    await analyze(await preparePhoto(res.assets[0]));
  };

  const analyze = async (uri: string) => {
    setPhoto(uri);
    setGuess(null);
    setScanning(true);
    try {
      setGuess(await analyzeGarment(uri, { userId, garmentId }));
    } finally {
      setScanning(false);
    }
  };

  const save = () => {
    if (!guess || !photo || !guess.category || !guess.colorName || !guess.colorHex || !guess.seasons.length) return;
    const { confidence: _c, isGarment: _g, cutoutUrl, label: aiLabel, category, colorName, colorHex, ...fields } = guess;
    const subtype = guess.subtype ?? CATEGORIES.find((c) => c.id === category)?.label ?? 'Pièce';
    const label = aiLabel ?? `${subtype} ${colorName.toLowerCase()}`;
    addGarment({ id: garmentId, ...fields, category, colorName, colorHex, subtype, fit: guess.fit ?? 'regular', label, imageUrl: cutoutUrl ?? photo, wearCount: 0 });
    setGarmentId(newId()); // la pièce suivante aura sa propre photo
    setAdded((n) => n + 1);
    track('garment_added', { category: guess.category, onboarding: inOnboarding });
    setPhoto(null);
    setGuess(null);
  };

  // Si on corrige le type ou la couleur, le nom proposé par l'IA ne colle plus : on le recompose.
  const set = (patch: Partial<GarmentGuess>) => setGuess((g) => (g ? { ...g, ...patch, ...('category' in patch || 'colorName' in patch ? { label: undefined } : {}) } : g));
  const inOnboarding = onboarding === '1';
  // L'IA n'a pas répondu (ou mode démo) : rien n'est coché d'avance, la personne décrit elle-même.
  const manual = !!guess && guess.isGarment && !(guess.confidence > 0);
  const complete = !!guess?.category && !!guess.colorName && guess.seasons.length > 0;
  const remaining = Math.max(0, TARGET - added);
  // Premier look possible dès qu'il y a un haut + un bas (ou une robe) + des chaussures.
  const missing = missingForFirstLook(wardrobe);
  const firstLookReady = missing.length === 0;
  const CHECKLIST = [
    { key: 'top', label: 'Un haut', done: !missing.some((m) => m.category === 'top') },
    { key: 'bottom', label: 'Un bas', done: !missing.some((m) => m.category === 'bottom') },
    { key: 'shoes', label: 'Des chaussures', done: !missing.some((m) => m.category === 'shoes') },
  ];

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
        <IconButton icon={inOnboarding ? 'close' : 'chevronLeft'} label="Retour" onPress={() => (inOnboarding ? router.replace('/(tabs)') : router.back())} />
        <AppText style={{ fontFamily: fonts.display, fontSize: 18 }}>Nouvelle pièce</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 32 }}>
        {inOnboarding || !firstLookReady ? (
          <View style={{ backgroundColor: colors.inverse, borderRadius: 18, padding: 14, gap: 10 }}>
            <AppText variant="smallStrong" color={colors.onInverse}>
              {firstLookReady ? 'Ton premier look est possible !' : 'Pour ton premier look, il te faut :'}
            </AppText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {CHECKLIST.map((c) => (
                <View key={c.key} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 12,
                  backgroundColor: c.done ? colors.accent : colors.onInverse + '1F' }}>
                  <Icon name={c.done ? 'check' : 'plus'} size={13} color={c.done ? colors.onAccent : colors.onInverse} strokeWidth={2.6} />
                  <AppText variant="tiny" color={c.done ? colors.onAccent : colors.onInverse} style={{ fontFamily: fonts.bodyBold }} numberOfLines={1}>{c.label}</AppText>
                </View>
              ))}
            </View>
            {inOnboarding ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <AppText variant="tiny" color={colors.onInverse} style={{ opacity: 0.8 }}>
                    {remaining > 0 ? 'Vise 10 à 15 pièces pour des looks variés' : 'Belle garde-robe de départ !'}
                  </AppText>
                  <AppText variant="tiny" color={colors.onInverse} style={{ fontFamily: fonts.bodyBold }}>{added}/{TARGET}</AppText>
                </View>
                <ProgressBar value={added / TARGET} color={colors.highlight} track={colors.onInverse + '33'} />
              </>
            ) : null}
          </View>
        ) : null}

        <View style={{ minHeight: 288, paddingTop: photo ? 58 : 0, paddingBottom: photo ? 16 : 0, borderRadius: 28, backgroundColor: guess?.colorHex ? guess.colorHex + '55' : colors.surface, borderWidth: photo ? 0 : 2,
          borderStyle: 'dashed', borderColor: colors.chipBorder, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {photo ? (
            <>
              <Animated.View entering={ZoomIn.springify()} style={{ height: 240, aspectRatio: PHOTO_RATIO, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.surface }}>
                <WholePhoto source={{ uri: photo }} />
              </Animated.View>
              {scanning ? <ScanLine /> : null}
              <View style={{ position: 'absolute', top: 14, left: 14 }}>
                <Sticker tone="highlight" icon="sparkle" label={scanning ? 'Analyse en cours…' : !guess ? '' : !guess.isGarment ? 'Pas de vêtement repéré' : guess.confidence > 0 ? 'Reconnu par l’IA' : userId ? 'À décrire' : 'Mode démo'} />
              </View>
            </>
          ) : (
            <View style={{ alignItems: 'center', gap: 14, padding: 20 }}>
              <Icon name="camera" size={40} color={colors.textMuted} strokeWidth={1.4} />
              <AppText muted style={{ textAlign: 'center' }}>Pose le vêtement à plat ou sur un cintre, bien éclairé, sur un fond uni.</AppText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
                <Button label="Prendre une photo" icon="camera" onPress={() => pickPhoto(true)} style={{ height: 48, paddingHorizontal: 12 }} />
                <Button label="Galerie" kind="inverse" onPress={() => pickPhoto(false)} style={{ height: 48, paddingHorizontal: 12 }} />
              </View>
            </View>
          )}
        </View>

        {guess && !guess.isGarment ? (
          // L'IA ne voit pas de vêtement : on bloque l'ajout, sauf si la personne confirme.
          <Animated.View entering={FadeInDown.duration(motion.slow)} style={{ gap: 12, padding: 18, borderRadius: 22, backgroundColor: colors.surface }}>
            <AppText variant="heading">On ne voit pas de vêtement</AppText>
            <AppText muted>Pose la pièce à plat ou sur un cintre, en entier, bien éclairée, sur un fond uni. Évite de la porter sur toi.</AppText>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Reprendre" icon="camera" onPress={() => pickPhoto(true)} style={{ flex: 1, height: 48 }} />
              <Button label="Galerie" kind="inverse" onPress={() => pickPhoto(false)} style={{ flex: 1, height: 48 }} />
            </View>
            <PressableScale onPress={() => { set({ isGarment: true }); track('garment_ai_override'); }} style={{ alignSelf: 'center', paddingVertical: 8 }}>
              <AppText variant="smallStrong" color={colors.primary}>C’est bien un vêtement, je le décris moi-même</AppText>
            </PressableScale>
          </Animated.View>
        ) : guess ? (
          <Animated.View entering={FadeInDown.duration(motion.slow)} style={{ gap: 16 }}>
            {guess.label ? <AppText variant="heading">{guess.label}</AppText> : null}
            {manual ? (
              <View style={{ gap: 10, padding: 18, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.chipBorder }}>
                <AppText variant="heading">{userId ? 'L’analyse n’a pas marché' : 'À toi de décrire'}</AppText>
                <AppText muted>{userId
                  ? 'Vérifie ta connexion et réessaie, ou décris la pièce toi-même juste en dessous.'
                  : 'En mode démo, l’IA ne regarde pas tes photos. Décris la pièce juste en dessous.'}</AppText>
                {userId ? <Button label="Réessayer" icon="sparkle" onPress={() => photo && analyze(photo)} style={{ height: 48 }} /> : null}
              </View>
            ) : <AppText variant="eyebrow">Touche pour corriger</AppText>}
            <ChipRow label="Type">
              {CATEGORIES.map((c) => <Chip key={c.id} label={c.label} selected={guess.category === c.id} onPress={() => set({ category: c.id })} />)}
            </ChipRow>
            <ChipRow label="Couleur">
              {COLORS.map((c) => (
                <Chip key={c.name} label={c.name} selected={guess.colorName === c.name} onPress={() => set({ colorName: c.name, colorHex: c.hex })} />
              ))}
            </ChipRow>
            <ChipRow label="Coupe">
              {FITS.map((f) => <Chip key={f.id} label={f.label} selected={guess.fit === f.id} onPress={() => set({ fit: f.id })} />)}
            </ChipRow>
            <ChipRow label="Motif">
              {PATTERNS.map((p) => <Chip key={p} label={p} selected={(guess.pattern ?? (manual ? null : 'Uni')) === p} onPress={() => set({ pattern: p })} />)}
            </ChipRow>
            <ChipRow label="Saisons">
              {SEASONS.map((s) => (
                <Chip key={s.id} label={s.label} selected={guess.seasons.includes(s.id)}
                  onPress={() => set({ seasons: guess.seasons.includes(s.id) ? guess.seasons.filter((x) => x !== s.id) : [...guess.seasons, s.id] })} />
              ))}
            </ChipRow>
            {!complete ? <AppText variant="small" muted style={{ textAlign: 'center' }}>Choisis au moins le type, la couleur et une saison.</AppText> : null}
            <Button label={inOnboarding ? 'Valider et ajouter la suivante' : 'Ajouter à ma garde-robe'} disabled={!complete} onPress={save} />
          </Animated.View>
        ) : null}

        {inOnboarding && firstLookReady && !photo ? (
          <Animated.View entering={ZoomIn.springify()} style={{ gap: 6 }}>
            <Button label="Voir mon premier look" kind="accent" icon="sparkle" onPress={() => { track('first_look_opened', { pieces: wardrobe.length }); router.replace('/(tabs)'); }} />
            {remaining > 0 ? <AppText variant="small" muted style={{ textAlign: 'center' }}>Ou continue d’ajouter des pièces : plus tu en as, plus tes looks sont variés.</AppText> : null}
          </Animated.View>
        ) : null}
        {!inOnboarding && added > 0 && !photo ? (
          <Button label="Terminé" kind="inverse" onPress={() => router.back()} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
