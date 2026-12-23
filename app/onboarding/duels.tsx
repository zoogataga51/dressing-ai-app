import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeInLeft, FadeInRight, ZoomIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { LOOK_RATIO, LookFan } from '@/components/LookFan';
import { PressableScale } from '@/components/PressableScale';
import { Button, IconButton, Screen, Sticker } from '@/components/ui';
import { duelsFor, stylesFromDuels, type DuelLook } from '@/data/duels';
import { STYLE_OPTIONS_BY_ID } from '@/data/questionnaire';
import { track } from '@/lib/analytics';
import { scheduleMorningNotification } from '@/lib/notifications';
import { useStore, type DuelChoice } from '@/state/AppStore';
import { useAuth } from '@/state/AuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';

/** Un look du duel : la tenue entière (photo jamais coupée), son nom et ses pièces. Même cadre pour tous. */
function LookCard({ look, onPress, side, photoHeight }: { look: DuelLook; onPress: () => void; side: 'a' | 'b'; photoHeight: number }) {
  const { colors } = useTheme();
  const Enter = side === 'a' ? FadeInLeft : FadeInRight;
  const photo = { height: photoHeight, width: photoHeight * LOOK_RATIO, borderRadius: 18 };
  return (
    <Animated.View entering={Enter.duration(motion.slow).springify()}>
      <PressableScale accessibilityRole="button" accessibilityLabel={`Je préfère : ${look.title}`} haptic="medium" pressedScale={0.96} onPress={onPress}
        style={{ flexDirection: side === 'a' ? 'row' : 'row-reverse', alignItems: 'center', gap: 14, padding: 6, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder }}>
        {look.image ? (
          <Image source={look.image} style={photo} contentFit="cover" transition={250} />
        ) : (
          <View style={[photo, { overflow: 'hidden' }]}>{look.pieces.map((p) => <View key={p.label} style={{ flex: 1, backgroundColor: p.hex }} />)}</View>
        )}
        <View style={{ flex: 1, gap: 8, paddingHorizontal: 4 }}>
          <AppText style={{ fontFamily: fonts.display, fontSize: 21, lineHeight: 24 }}>{look.title}</AppText>
          <View style={{ gap: 2 }}>{look.pieces.map((p) => <AppText key={p.label} variant="small" muted>{p.label}</AppText>)}</View>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

export default function DuelsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile, setDuels, setAnswers, completeOnboarding } = useStore();
  const { userId } = useAuth();
  const duels = useMemo(() => duelsFor(profile.answers['wardrobe']?.[0]), [profile.answers]);
  const { width, height } = useWindowDimensions();
  const [area, setArea] = useState(0); // hauteur disponible pour les deux looks
  const [i, setI] = useState(0);
  const [choices, setChoices] = useState<DuelChoice[]>([]);
  const done = i >= duels.length;
  const styles = useMemo(() => (done ? stylesFromDuels(duels, choices) : []), [done, duels, choices]);

  // Résultat : les looks choisis, celui qui porte le style principal d'abord.
  const chosen = useMemo(() => choices.flatMap((c) => {
    const d = duels.find((x) => x.id === c.duelId);
    return d && c.picked !== 'none' ? [d[c.picked]] : [];
  }).sort((a, b) => Number(b.styles.includes(styles[0])) - Number(a.styles.includes(styles[0]))), [choices, duels, styles]);
  const photoHeight = Math.max(130, Math.min((area - 12) / 2 - 14, (width - 40) * 0.58 / LOOK_RATIO));

  const pick = (picked: DuelChoice['picked']) => {
    setChoices((c) => [...c, { duelId: duels[i].id, picked }]);
    track('onboarding_duel', { index: i + 1, picked });
    setI((x) => x + 1);
  };

  // Flèche retour : on revient au duel précédent et on oublie sa réponse ; au premier duel, retour au questionnaire.
  const back = () => {
    if (i === 0) { if (router.canGoBack()) router.back(); else router.replace('/onboarding/questionnaire'); return; }
    setChoices((c) => c.slice(0, -1));
    setI((x) => x - 1);
  };

  const finish = () => {
    const redo = profile.onboarded; // questionnaire refait depuis le Profil
    setDuels(choices);
    setAnswers({ ...profile.answers, styles });
    completeOnboarding();
    track('onboarding_done', { styles });
    scheduleMorningNotification(profile.notificationTime, profile.firstName, userId).catch(() => {});
    if (redo) router.dismissTo('/(tabs)/profil'); // retour au Profil, sans laisser le questionnaire derrière
    else router.replace('/ajout?onboarding=1');
  };

  if (done) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 8, gap: 20, justifyContent: 'space-between' }}>
          <View style={{ gap: 14 }}>
            <View style={{ marginBottom: 4, marginLeft: -4 }}><IconButton icon="chevronLeft" label="Revenir au dernier duel" onPress={back} /></View>
            <AppText variant="eyebrow">Ton profil de style</AppText>
            <AppText style={{ fontFamily: fonts.display, fontSize: 36, lineHeight: 39 }}>{styles.length ? 'On a cerné ton style.' : 'Ton style reste à découvrir.'}</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {styles.map((s, k) => (
                <Animated.View key={s} entering={ZoomIn.delay(150 + k * 120).springify()}>
                  <Sticker label={STYLE_OPTIONS_BY_ID[s]?.label ?? s} tone={k === 0 ? 'accent' : k === 1 ? 'highlight' : 'primary'} rotate={k % 2 ? 3 : -3} />
                </Animated.View>
              ))}
            </View>
            {styles.length ? null : <AppText muted style={{ fontSize: 16, lineHeight: 23 }}>Aucun de ces looks ne te ressemble ? Pas grave, tes vêtements en diront plus long.</AppText>}
          </View>
          <LookFan images={chosen.flatMap((l) => l.image ?? [])} width={width - 48} height={Math.max(180, Math.min(360, height - 430))} />
          <View style={{ gap: 18 }}>
            <Animated.View entering={FadeInDown.delay(500)}>
              <AppText muted style={{ fontSize: 16, lineHeight: 23 }}>
                {profile.onboarded ? 'Tes prochains looks suivront ces goûts.' : 'Maintenant, photographie 10 à 15 de tes pièces préférées. Ton premier look arrive juste après.'}
              </AppText>
            </Animated.View>
            <Button label={profile.onboarded ? 'Enregistrer mon style' : 'Ajouter mes vêtements'} icon={profile.onboarded ? 'check' : 'camera'} onPress={finish} />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  const duel = duels[i];
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 12, gap: 16 }}>
        <View style={{ paddingTop: 8, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconButton icon="chevronLeft" label={i === 0 ? 'Retour au questionnaire' : 'Duel précédent'} onPress={back} />
            <View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
              {duels.map((d, k) => <View key={d.id} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: k < i ? colors.primary : colors.chipBorder }} />)}
            </View>
          </View>
          <AppText variant="eyebrow">Duel {i + 1} sur {duels.length}</AppText>
          <AppText style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 33 }}>Lequel tu porterais ?</AppText>
        </View>

        <View style={{ flex: 1 }} onLayout={(e) => setArea(e.nativeEvent.layout.height)}>
          {area ? (
            <View key={duel.id} style={{ flex: 1, gap: 12, justifyContent: 'center' }}>
              <LookCard look={duel.a} side="a" photoHeight={photoHeight} onPress={() => pick('a')} />
              <LookCard look={duel.b} side="b" photoHeight={photoHeight} onPress={() => pick('b')} />
            </View>
          ) : null}
        </View>

        <PressableScale accessibilityRole="button" onPress={() => pick('none')} style={{ alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 20 }}>
          <AppText variant="bodyStrong" color={colors.primary}>Aucun des deux</AppText>
        </PressableScale>
      </View>
    </Screen>
  );
}
