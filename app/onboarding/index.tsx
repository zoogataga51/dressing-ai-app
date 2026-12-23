import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { LookFan } from '@/components/LookFan';
import { PressableScale } from '@/components/PressableScale';
import { Button, Screen, Sticker } from '@/components/ui';
import { DUEL_IMAGES } from '@/data/duelImages';
import { FREE_BETA } from '@/lib/access';
import { track } from '@/lib/analytics';
import { useAuth } from '@/state/AuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';

/** Trois looks complets, pour montrer tout de suite à quoi sert l'appli. */
const LOOKS = [DUEL_IMAGES.w1a, DUEL_IMAGES.m4a, DUEL_IMAGES.w8a];

/**
 * Écran d'accueil : démarrage sans e-mail (compte anonyme), connexion par e-mail (Apple et Google viendront avec les comptes
 * développeur payants), connexion à un compte existant, ou découverte en mode démo.
 */
export default function Welcome() {
  const { colors } = useTheme();
  const router = useRouter();
  const { setDemo, startAnonymous } = useAuth();
  const [busy, setBusy] = useState(false);
  const { width, height } = useWindowDimensions();
  const small = height < 700;
  // Inscription en un geste : compte créé sans e-mail, l'e-mail se demande plus tard (Profil > Sécuriser mon compte).
  const start = async () => {
    setBusy(true);
    const res = await startAnonymous();
    setBusy(false);
    if (!res.ok) { Alert.alert('Oups', res.message); return; }
    track('auth_done', { anonymous: true });
    router.replace('/onboarding/questionnaire');
  };
  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, gap: small ? 14 : 24, paddingHorizontal: 24, paddingBottom: 16, justifyContent: 'space-between' }}>
        <View style={{ paddingTop: small ? 12 : 28, gap: small ? 10 : 16 }}>
          <Animated.View entering={FadeInDown.duration(motion.slow)}>
            <AppText variant="eyebrow" color={colors.primary} style={{ fontFamily: fonts.bodyBold, letterSpacing: 2 }}>Dressing AI</AppText>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(80).duration(motion.slow)}>
            <AppText style={{ fontFamily: fonts.display, fontSize: small ? 34 : 42, lineHeight: small ? 37 : 45, letterSpacing: -0.5 }}>
              Ton look du jour, pensé avec tes vêtements.
            </AppText>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(160).duration(motion.slow)}>
            <AppText muted style={{ fontSize: 16, lineHeight: 23 }}>
              Chaque matin, 3 tenues composées avec ta garde-robe, la météo et ton humeur. Fini le «{'\u00A0'}je n’ai rien à me mettre{'\u00A0'}».
            </AppText>
          </Animated.View>
        </View>

        <View>
          <LookFan images={LOOKS} width={width - 48} height={Math.max(170, Math.min(300, height - (small ? 480 : 560)))} />
          <Animated.View entering={ZoomIn.delay(350).springify()} style={{ position: 'absolute', left: 0, bottom: 0, zIndex: 5 }}><Sticker label="3 looks / jour" rotate={-4} /></Animated.View>
          <Animated.View entering={ZoomIn.delay(450).springify()} style={{ position: 'absolute', right: 0, top: 0, zIndex: 5 }}><Sticker label="Météo incluse" tone="highlight" icon="sun" rotate={3} /></Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(300).duration(motion.slow)} style={{ gap: 10 }}>
          <Button label="Créer mon profil de style" loading={busy} onPress={start} />
          <AppText variant="small" muted style={{ textAlign: 'center' }}>Environ 2 minutes · {FREE_BETA ? 'gratuit pendant la bêta' : '7 jours d’essai gratuit'}</AppText>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
            <PressableScale onPress={() => router.push('/onboarding/connexion?mode=login')} style={{ paddingVertical: 12, paddingHorizontal: 6 }}>
              <AppText variant="bodyStrong" color={colors.primary}>J’ai déjà un compte</AppText>
            </PressableScale>
            <AppText muted style={{ paddingVertical: 12 }}>·</AppText>
            <PressableScale onPress={() => { setDemo(true); track('demo_started'); router.replace('/'); }} style={{ paddingVertical: 12, paddingHorizontal: 6 }}>
              <AppText variant="bodyStrong" muted>Mode démo</AppText>
            </PressableScale>
          </View>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}
