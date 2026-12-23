import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';
import Animated, {
  FadeIn, FadeInRight, LinearTransition, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { BottomFade, FADE_HEIGHT } from '@/components/BottomFade';
import { GarmentFields } from '@/components/GarmentFields';
import { PHOTO_RATIO, WholePhoto } from '@/components/GarmentTile';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Button, IconButton, ProgressBar, Screen, Sticker } from '@/components/ui';
import type { AnalysisFailure } from '@/lib/ai';
import { missingForFirstLook } from '@/lib/firstLook';
import { track } from '@/lib/analytics';
import { useStore } from '@/state/AppStore';
import { useAuth } from '@/state/AuthStore';
import {
  addPhotos, draftFields, draftUri, editDraft, isComplete, isPending, MAX_DRAFTS, removeDraft, retryDraft, useDrafts, validateDraft, type Draft,
} from '@/state/drafts';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';

const TARGET = 10; // garde-robe de départ conseillée

const FAILURES: Record<AnalysisFailure, string> = {
  photo: 'Cette photo ne s’ouvre pas. Retire-la et choisis-en une autre.',
  network: 'La connexion a coupé. Réessaie, ou décris la pièce toi-même juste en dessous.',
  limit: 'Tu as atteint la limite d’analyses du jour. Réessaie demain, ou décris la pièce toi-même juste en dessous.',
  ai: 'L’analyse n’a pas répondu. Réessaie, ou décris la pièce toi-même juste en dessous.',
};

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

/** Vignette d'une pièce en cours : on voit d'un coup d'œil où elle en est. */
function DraftThumb({ draft, selected, onPress }: { draft: Draft; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const pending = isPending(draft);
  const failed = draft.status === 'failed' || (!!draft.guess && !draftFields(draft).isGarment);
  const status = pending ? 'analyse en cours' : failed ? 'à revoir' : 'à valider';
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={`Photo ${status}`} accessibilityState={{ selected }} onPress={onPress} haptic="select"
      style={{ padding: 2, borderRadius: 14, borderWidth: 2, borderColor: selected ? colors.primary : 'transparent' }}>
      <View style={{ width: 48, aspectRatio: PHOTO_RATIO, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface, opacity: pending ? 0.55 : 1 }}>
        <WholePhoto source={{ uri: draftUri(draft) }} />
      </View>
      <View style={{ position: 'absolute', right: -1, bottom: -1, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.background,
        backgroundColor: pending ? colors.surface : failed ? colors.danger : colors.accent }}>
        {pending ? <ActivityIndicator size="small" color={colors.textMuted} style={{ transform: [{ scale: 0.6 }] }} />
          : failed ? <AppText variant="tiny" color={colors.background} style={{ fontFamily: fonts.bodyBold }}>!</AppText>
          : <Icon name="check" size={12} color={colors.onAccent} strokeWidth={3} />}
      </View>
    </PressableScale>
  );
}

export default function AddGarmentScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const { addGarment, wardrobe } = useStore();
  const { userId } = useAuth();
  const { drafts, validated } = useDrafts();

  const [added, setAdded] = useState(0);
  const [selected, setSelected] = useState<string>();
  const inOnboarding = onboarding === '1';

  // Pièce affichée : celle qu'on a touchée, sinon la prochaine prête, sinon une photo ratée, sinon la première en cours.
  const draft = drafts.find((d) => d.id === selected) ?? drafts.find((d) => d.status === 'ready') ?? drafts.find((d) => d.status === 'failed') ?? drafts[0];
  // On la garde à l'écran même si une autre devient prête entre-temps.
  useEffect(() => { if (draft && draft.id !== selected) setSelected(draft.id); }, [draft, selected]);

  const room = MAX_DRAFTS - drafts.length;
  const pickPhotos = async (fromCamera: boolean, replace?: string) => {
    const perm = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Autorisation nécessaire', 'Autorise l’accès dans les réglages du téléphone pour ajouter tes vêtements.');
      return;
    }
    const limit = replace ? 1 : room;
    // Pas d'écran de recadrage : l'iPhone n'y propose que le carré, qui coupait les vêtements longs.
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    try {
      const res = fromCamera ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync({ ...opts, ...(limit > 1 ? { allowsMultipleSelection: true, selectionLimit: limit, orderedSelection: true } : {}) });
      if (res.canceled || !res.assets.length) return;
      if (replace) removeDraft(replace);
      const first = addPhotos(res.assets);
      if (first && (replace || !drafts.length)) setSelected(first);
    } catch {
      // Le téléphone refuse toute la sélection si une seule photo ne s'ouvre pas (souvent : encore dans iCloud).
      Alert.alert('Une photo ne s’est pas ouverte', 'Elle est peut-être encore dans iCloud. Ouvre-la une fois dans Photos, ou choisis tes photos en plusieurs fois.');
    }
  };

  const validate = () => {
    if (!draft || !validateDraft(draft.id, addGarment, inOnboarding)) return;
    setSelected(undefined);
    setAdded((n) => n + 1);
  };
  const remove = () => draft && Alert.alert('Retirer cette photo ?', 'La pièce ne sera pas ajoutée à ta garde-robe.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => { removeDraft(draft.id); setSelected(undefined); } },
  ]);

  const g = draft ? draftFields(draft) : null;
  const pending = !!draft && isPending(draft);
  const notGarment = !!g && draft?.status === 'ready' && !g.isGarment;
  // L'IA n'a pas répondu (ou mode démo) : rien n'est coché d'avance, la personne décrit elle-même.
  const manual = draft?.status === 'failed' || (draft?.status === 'ready' && !!g?.isGarment && !(g.confidence > 0));
  const complete = !!g && isComplete(g);

  // Avancement de toute la série, pièces déjà validées comprises.
  const total = drafts.length + validated;
  const analyzing = drafts.filter(isPending).length;
  const failed = drafts.filter((d) => d.status === 'failed');
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

  const remaining = Math.max(0, TARGET - wardrobe.length); // toute la garde-robe compte, pas seulement cette fois-ci
  // Premier look possible dès qu'il y a un haut + un bas (ou une robe) + des chaussures.
  const missing = missingForFirstLook(wardrobe);
  const firstLookReady = missing.length === 0;
  const CHECKLIST = [
    { key: 'top', label: 'Un haut', done: !missing.some((m) => m.category === 'top') },
    { key: 'bottom', label: 'Un bas', done: !missing.some((m) => m.category === 'bottom') },
    { key: 'shoes', label: 'Chaussures', done: !missing.some((m) => m.category === 'shoes') },
  ];

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
        <IconButton icon={inOnboarding ? 'close' : 'chevronLeft'} label="Retour" onPress={() => (inOnboarding ? router.replace('/(tabs)') : router.back())} />
        <AppText style={{ fontFamily: fonts.display, fontSize: 18 }}>{total > 1 ? 'Nouvelles pièces' : 'Nouvelle pièce'}</AppText>
        <View style={{ width: 44 }} />
      </View>

      {!draft || !g ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 32 }}>
          {inOnboarding || !firstLookReady ? (
            <View style={{ backgroundColor: colors.inverse, borderRadius: 18, padding: 14, gap: 10 }}>
              <AppText variant="smallStrong" color={colors.onInverse}>
                {firstLookReady ? 'Ton premier look est possible\u00A0!' : 'Pour ton premier look, il te faut\u00A0:'}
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
                      {remaining > 0 ? 'Vise 10 à 15 pièces pour des looks variés' : 'Belle garde-robe de départ\u00A0!'}
                    </AppText>
                    <AppText variant="tiny" color={colors.onInverse} style={{ fontFamily: fonts.bodyBold }}>{remaining > 0 ? `${wardrobe.length}/${TARGET}` : `${wardrobe.length} pièces`}</AppText>
                  </View>
                  <ProgressBar value={wardrobe.length / TARGET} color={colors.highlight} track={colors.onInverse + '33'} />
                </>
              ) : null}
            </View>
          ) : null}
          {added > 0 ? (
            <Animated.View entering={ZoomIn.springify()} style={{ alignItems: 'center' }}>
              <Sticker tone="highlight" icon="check" label={plural(added, 'pièce ajoutée', 'pièces ajoutées')} />
            </Animated.View>
          ) : null}

          <View style={{ minHeight: 288, borderRadius: 28, backgroundColor: colors.surface, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.chipBorder,
            alignItems: 'center', justifyContent: 'center', gap: 14, padding: 20 }}>
            <Icon name="camera" size={40} color={colors.textMuted} strokeWidth={1.4} />
            <View style={{ gap: 6 }}>
              <AppText variant="bodyStrong" style={{ textAlign: 'center' }}>Jusqu’à {MAX_DRAFTS} photos d’un coup, une pièce par photo.</AppText>
              <AppText muted style={{ textAlign: 'center' }}>Pose le vêtement à plat ou sur un cintre, bien éclairé, sur un fond uni.</AppText>
            </View>
            <View style={{ alignSelf: 'stretch', gap: 10 }}>
              <Button label="Choisir mes photos" icon="plus" onPress={() => pickPhotos(false)} style={{ height: 52, paddingHorizontal: 12 }} />
              <Button label="Prendre une photo" icon="camera" kind="inverse" onPress={() => pickPhotos(true)} style={{ height: 52, paddingHorizontal: 12 }} />
            </View>
          </View>

          {inOnboarding && firstLookReady ? (
            <Animated.View entering={ZoomIn.springify()} style={{ gap: 6 }}>
              <Button label="Voir mon premier look" kind="accent" icon="sparkle" onPress={() => { track('first_look_opened', { pieces: wardrobe.length }); router.replace('/(tabs)'); }} />
              {remaining > 0 ? <AppText variant="small" muted style={{ textAlign: 'center' }}>Ou continue d’ajouter des pièces : plus tu en as, plus tes looks sont variés.</AppText> : null}
            </Animated.View>
          ) : null}
          {!inOnboarding && added > 0 ? <Button label="Terminé" kind="ghost" onPress={() => router.back()} style={{ borderWidth: 1, borderColor: colors.chipBorder }} /> : null}
        </ScrollView>
      ) : (
        <>
          <View style={{ gap: 10, paddingTop: 12, paddingBottom: 4 }}>
            {total > 1 ? (
              <View style={{ gap: 8, paddingHorizontal: 20 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <AppText variant="smallStrong" accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>
                    {analyzing ? `${plural(total - analyzing, 'photo analysée', 'photos analysées')} sur ${total}` : !validated ? (failed.length === total ? 'Aucune photo analysée' : plural(total - failed.length, 'pièce à valider', 'pièces à valider')) : `${plural(validated, 'pièce validée', 'pièces validées')} sur ${total}`}
                  </AppText>
                  {failed.length > 1 ? (
                    <PressableScale accessibilityRole="button" hitSlop={12} onPress={() => failed.forEach((d) => retryDraft(d.id))}>
                      <AppText variant="smallStrong" color={colors.danger}>Réessayer les {failed.length} ratées</AppText>
                    </PressableScale>
                  ) : failed.length ? <AppText variant="smallStrong" color={colors.danger}>1 à réessayer</AppText> : null}
                </View>
                <ProgressBar value={(analyzing ? total - analyzing : validated) / total} color={analyzing ? colors.primary : colors.accent} />
              </View>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 4, alignItems: 'center' }}>
              {drafts.map((d) => (
                <Animated.View key={d.id} entering={FadeIn.duration(motion.base)} layout={LinearTransition.duration(motion.base)}>
                  <DraftThumb draft={d} selected={d.id === draft.id} onPress={() => setSelected(d.id)} />
                </Animated.View>
              ))}
              {room > 0 ? (
                <PressableScale accessibilityRole="button" accessibilityLabel="Ajouter d’autres photos" onPress={() => pickPhotos(false)}
                  style={{ width: 48, aspectRatio: PHOTO_RATIO, marginLeft: 4, borderRadius: 10, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.chipBorder, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="plus" size={18} color={colors.textMuted} />
                </PressableScale>
              ) : null}
            </ScrollView>
          </View>

          <View style={{ flex: 1 }}>
            <ScrollView key={draft.id} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 14, paddingBottom: FADE_HEIGHT }}>
              <Animated.View entering={FadeInRight.duration(motion.base)} style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                <View style={{ width: 138, aspectRatio: PHOTO_RATIO, borderRadius: 20, overflow: 'hidden', justifyContent: 'center', backgroundColor: colors.surface }}>
                  <WholePhoto source={{ uri: draftUri(draft) }} />
                  {pending ? <ScanLine /> : null}
                </View>
                <View style={{ flex: 1, gap: 10, alignItems: 'flex-start' }}>
                  <Sticker tone={manual || notGarment ? 'highlight' : 'accent'} icon="sparkle"
                    label={pending ? 'Analyse…' : notGarment ? 'À revoir' : !manual ? 'Reconnu' : userId ? 'À décrire' : 'Mode démo'} />
                  <AppText variant="heading">
                    {pending ? 'On regarde ta pièce' : notGarment ? 'On ne voit pas de vêtement' : g.label ?? (draft.status === 'failed' ? 'Photo pas analysée' : 'À toi de décrire')}
                  </AppText>
                  <PressableScale accessibilityRole="button" onPress={remove} style={{ minHeight: 44, justifyContent: 'center' }}>
                    <AppText variant="smallStrong" color={colors.textMuted} style={{ textDecorationLine: 'underline' }}>Retirer cette photo</AppText>
                  </PressableScale>
                </View>
              </Animated.View>

              {pending ? (
                <AppText muted>{total > 1 ? 'Tu peux déjà valider les pièces prêtes, ou fermer l’appli : tout est gardé.' : 'Quelques secondes suffisent. Tu peux aussi fermer l’appli : ta photo est gardée.'}</AppText>
              ) : notGarment ? (
                // L'IA ne voit pas de vêtement : on bloque l'ajout, sauf si la personne confirme.
                <View style={{ gap: 12, padding: 18, borderRadius: 22, backgroundColor: colors.surface }}>
                  <AppText muted>Pose la pièce à plat ou sur un cintre, en entier, bien éclairée, sur un fond uni. Évite de la porter sur toi.</AppText>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <Button label="Reprendre" icon="camera" onPress={() => pickPhotos(true, draft.id)} style={{ flexGrow: 1, height: 48, paddingHorizontal: 12 }} />
                    <Button label="Galerie" kind="inverse" onPress={() => pickPhotos(false, draft.id)} style={{ flexGrow: 1, height: 48, paddingHorizontal: 12 }} />
                  </View>
                  <PressableScale accessibilityRole="button" onPress={() => { editDraft(draft.id, { isGarment: true }); track('garment_ai_override'); }} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}>
                    <AppText variant="smallStrong" color={colors.primary} style={{ textAlign: 'center' }}>C’est bien un vêtement, je le décris moi-même</AppText>
                  </PressableScale>
                </View>
              ) : (
                <>
                  {manual ? (
                    <View style={{ gap: 10, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.chipBorder }}>
                      <AppText muted>{draft.status === 'failed' ? FAILURES[draft.reason ?? 'ai'] : 'En mode démo, l’IA ne regarde pas tes photos. Décris la pièce juste en dessous.'}</AppText>
                      {draft.status === 'failed' && draft.reason !== 'photo' ? <Button label="Réessayer cette photo" icon="sparkle" onPress={() => retryDraft(draft.id)} style={{ height: 48 }} /> : null}
                    </View>
                  ) : <AppText variant="eyebrow">Touche pour corriger</AppText>}
                  {draft.reason !== 'photo' ? <GarmentFields value={g} onChange={(patch) => editDraft(draft.id, patch)} /> : null}
                </>
              )}
            </ScrollView>
            <BottomFade />
          </View>

          {!notGarment ? (
            <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, gap: 8 }}>
              {!pending && !complete && draft.reason !== 'photo' ? <AppText variant="small" muted style={{ textAlign: 'center' }}>Choisis au moins le type, la couleur et une saison.</AppText> : null}
              <Button label={pending ? 'Analyse en cours…' : drafts.length > 1 ? 'Valider, pièce suivante' : 'Ajouter à ma garde-robe'} disabled={pending || !complete} onPress={validate} />
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}
