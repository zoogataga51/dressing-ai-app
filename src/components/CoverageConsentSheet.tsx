import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { AppText } from './AppText';
import { BottomFade, FADE_HEIGHT } from './BottomFade';
import { PressableScale } from './PressableScale';
import { COVERAGE_WHY } from './Questions';
import { Sheet } from './Sheet';
import { Button } from './ui';
import { QUESTIONS } from '@/data/questionnaire';
import { pendingCoverage, saveCoverage } from '@/lib/coverage';
import { useStore } from '@/state/AppStore';
import { useTheme } from '@/theme/ThemeProvider';

let askedThisSession = false; // « Plus tard » : on redemande à la prochaine ouverture de l'appli

/**
 * Comptes créés avant le 2026-12-23 : leurs préférences de couverture (et le « Voile » coché dans l'ancienne question
 * sur les accessoires) sont gardées, mais elles ne servent plus tant que la personne n'a pas donné son accord ici.
 */
export function CoverageConsentSheet() {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { profile, setAnswers } = useStore();
  const [closed, setClosed] = useState(askedThisSession);
  const pending = pendingCoverage(profile.answers);
  if (closed || !profile.onboarded || !pending.length) return null;

  const labels = QUESTIONS.find((q) => q.id === 'coverage')!.options!.filter((o) => pending.includes(o.id)).map((o) => `«\u00A0${o.label}\u00A0»`);
  const later = () => { askedThisSession = true; setClosed(true); };
  return (
    <Sheet visible title="On a besoin de ton accord" onClose={later}>
      <View>
      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: height * 0.45 }} contentContainerStyle={{ gap: 12, paddingBottom: FADE_HEIGHT / 2 }}>
        <AppText>À l’inscription, tu nous as indiqué : {labels.join(', ')}.</AppText>
        <AppText muted>{COVERAGE_WHY}</AppText>
        <AppText muted>Sans ton accord, l’IA ne reçoit pas ces réponses et tes looks n’en tiennent pas compte.</AppText>
      </ScrollView>
      <BottomFade />
      </View>
      <Button label="J’accepte" onPress={() => setAnswers(saveCoverage(profile.answers, pending))} />
      <Button label="Refuser et effacer" kind="ghost" onPress={() => setAnswers(saveCoverage(profile.answers, []))}
        style={{ borderWidth: 1, borderColor: colors.chipBorder, paddingHorizontal: 12 }} />
      <PressableScale accessibilityRole="button" onPress={later} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
        <AppText variant="bodyStrong" muted>Plus tard</AppText>
      </PressableScale>
    </Sheet>
  );
}
