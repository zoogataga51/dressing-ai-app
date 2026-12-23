import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { BottomFade, FADE_HEIGHT } from '@/components/BottomFade';
import { CityField, useCityChoice } from '@/components/CityField';
import { PressableScale } from '@/components/PressableScale';
import { CoverageConsent, OptionCard } from '@/components/Questions';
import { Button, IconButton, Screen } from '@/components/ui';
import { track } from '@/lib/analytics';
import { oppositeOf, questionsFor, rayonOf, resolveColors, sanitizeAnswers, toggleOption, type Question } from '@/data/questionnaire';
import { coverageOf, hasConsent, needsConsent, pendingCoverage, saveCoverage } from '@/lib/coverage';
import { useStore } from '@/state/AppStore';
import { useAuth } from '@/state/AuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';

export default function QuestionnaireScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { profile, setAnswers, updateProfile } = useStore();
  const auth = useAuth();
  const [step, setStep] = useState(0);
  const [answers, setLocal] = useState<Record<string, string[]>>(() => {
    const coverage = coverageOf(profile.answers);
    return coverage.length ? { ...profile.answers, coverage } : profile.answers;
  });
  const [consent, setConsent] = useState(hasConsent(profile.answers) && !pendingCoverage(profile.answers).length);
  const moving = useRef(false); // changement de question en cours : un double appui ne saute pas une question
  const [text, setText] = useState<Record<string, string>>({ firstName: profile.firstName });
  const city = useCityChoice({ city: profile.city, latitude: profile.latitude, longitude: profile.longitude });

  // Les options suivent le rayon choisi (Homme : pas de robe, talons, ballerines ni voile).
  const rayon = rayonOf(answers);
  const QUESTIONS = useMemo(() => questionsFor(rayon), [rayon]);
  const q: Question = QUESTIONS[step];
  const current = answers[q.id] ?? [];
  const isLast = step === QUESTIONS.length - 1;
  const asksConsent = q.id === 'coverage' && needsConsent(current);
  const canContinue = asksConsent ? consent : q.optional || (q.id === 'city' ? !!city.choice : q.kind === 'text' ? (text[q.id] ?? '').trim().length > 0 : current.length > 0);

  // Première question : retour à l'écran d'avant (Profil, si on refait le questionnaire) ou à l'accueil.
  // Un compte sans e-mail tout juste créé et encore vide est simplement abandonné.
  const leaveFirstStep = async () => {
    if (router.canGoBack()) { router.back(); return; }
    if (auth.anonymous && !profile.onboarded) await auth.signOut();
    router.replace('/onboarding');
  };

  const toggle = (id: string) => {
    if (moving.current) return;
    const next = { ...answers, [q.id]: toggleOption(q, current, id) };
    setLocal(next);
    if (q.kind === 'single') { moving.current = true; setTimeout(() => goNext(next), 220); } // avance tout seul
  };

  const goNext = (latest = answers) => {
    moving.current = true;
    setTimeout(() => { moving.current = false; }, motion.slow);
    track('onboarding_question', { step: step + 1, id: q.id });
    if (isLast) {
      const kept = resolveColors(profile.answers, sanitizeAnswers(latest), 'colorsAvoid');
      setAnswers(saveCoverage(kept, kept['coverage'] ?? []));
      updateProfile({ firstName: (text.firstName ?? '').trim(), latitude: undefined, longitude: undefined, ...(city.choice ?? { city: profile.city || 'Paris' }) });
      router.push('/onboarding/duels');
    } else setStep((s) => Math.min(QUESTIONS.length - 1, s + 1));
  };
  const next = () => { if (!moving.current) goNext(); };
  const other = oppositeOf(q.id);

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 8 }}>
          <IconButton icon="chevronLeft" label="Question précédente" onPress={() => (step > 0 ? setStep(step - 1) : leaveFirstStep())} />
          <View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
            {QUESTIONS.map((x, i) => (
              <View key={x.id} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? colors.primary : colors.chipBorder }} />
            ))}
          </View>
          <AppText style={{ fontFamily: fonts.display, fontSize: 14 }}>{String(step + 1).padStart(2, '0')}/{QUESTIONS.length}</AppText>
        </View>

        <Animated.View key={q.id} entering={FadeInRight.duration(motion.base)} exiting={FadeOutLeft.duration(motion.fast)} style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: FADE_HEIGHT + 8, gap: 18 }}>
            <View style={{ gap: 10 }}>
              <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5, transform: [{ rotate: '-2deg' }] }}>
                <AppText variant="smallStrong" color={colors.onAccent}>{q.section}</AppText>
              </View>
              <AppText style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 33, letterSpacing: -0.3 }}>{q.title}</AppText>
              {q.subtitle ? <AppText muted>{q.subtitle}</AppText> : null}
            </View>

            {q.id === 'city' ? (
              <CityField state={city} onSubmit={next} />
            ) : q.kind === 'text' ? (
              <TextInput
                autoFocus
                value={text[q.id] ?? ''}
                onChangeText={(v) => setText((t) => ({ ...t, [q.id]: v }))}
                placeholder={q.placeholder}
                placeholderTextColor={colors.textSubtle}
                returnKeyType="next"
                onSubmitEditing={() => canContinue && next()}
                style={{ height: 58, borderRadius: 18, borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.surface, paddingHorizontal: 16,
                  fontFamily: fonts.displayBold, fontSize: 20, color: colors.text }}
              />
            ) : (
              <View style={{ gap: 10 }}>
                {q.options?.map((o) => (
                  <OptionCard key={o.id} option={o} selected={current.includes(o.id)} onPress={() => toggle(o.id)}
                    note={other && !current.includes(o.id) && answers[other]?.includes(o.id) ? 'Dans tes couleurs préférées : la choisir l’en retire' : undefined} />
                ))}
                {asksConsent ? <CoverageConsent checked={consent} onToggle={() => setConsent((c) => !c)} /> : null}
              </View>
            )}
          </ScrollView>
          <BottomFade />
        </Animated.View>

        {q.kind === 'single' ? null : (
          <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
            {q.optional && !current.length ? (
              <PressableScale accessibilityRole="button" onPress={next} style={{ height: 56, alignItems: 'center', justifyContent: 'center' }}>
                <AppText variant="bodyStrong" color={colors.primary}>Passer cette question</AppText>
              </PressableScale>
            ) : (
              <Button label={isLast ? 'Passer aux duels de looks' : 'Continuer'} disabled={!canContinue} onPress={next} />
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}
