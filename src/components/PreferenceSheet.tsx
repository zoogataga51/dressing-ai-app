import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { AppText } from './AppText';
import { BottomFade, FADE_HEIGHT } from './BottomFade';
import { PressableScale } from './PressableScale';
import { CoverageConsent, OptionCard } from './Questions';
import { Sheet } from './Sheet';
import { Button } from './ui';
import { oppositeOf, resolveColors, toggleOption, type Question } from '@/data/questionnaire';
import { coverageOf, hasConsent, needsConsent, pendingCoverage, saveCoverage } from '@/lib/coverage';
import { useStore } from '@/state/AppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** Panneau du Profil pour répondre à une question facultative, changer sa réponse ou l'effacer. */
export function PreferenceSheet({ question: q, onClose }: { question: Question | null; onClose: () => void }) {
  const { colors } = useTheme();
  const { height, fontScale } = useWindowDimensions();
  const { profile, setAnswers } = useStore();
  const answers = profile.answers;
  const [ids, setIds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const isCoverage = q?.id === 'coverage';
  const saved = !q ? [] : isCoverage ? coverageOf(answers) : answers[q.id] ?? [];
  useEffect(() => {
    if (!q) return;
    setIds(saved);
    setConsent(hasConsent(answers) && !pendingCoverage(answers).length);
  }, [q?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null;

  const other = oppositeOf(q.id);
  const asksConsent = isCoverage && needsConsent(ids);
  const save = (next: string[]) => {
    if (isCoverage) setAnswers(saveCoverage(answers, next));
    else {
      const { [q.id]: _old, ...rest } = answers;
      setAnswers(resolveColors(answers, next.length ? { ...rest, [q.id]: next } : rest, q.id));
    }
    onClose();
  };

  return (
    <Sheet visible title={q.title} onClose={onClose}>
      <View>
        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: height * (fontScale > 1.15 ? 0.42 : 0.52) }} contentContainerStyle={{ gap: 10, paddingBottom: FADE_HEIGHT }}>
          {q.subtitle ? <AppText muted style={{ marginBottom: 4 }}>{q.subtitle}</AppText> : null}
          {q.options?.map((o) => (
            <OptionCard key={o.id} option={o} selected={ids.includes(o.id)} onPress={() => setIds((x) => toggleOption(q, x, o.id))}
              note={other && !ids.includes(o.id) && answers[other]?.includes(o.id) ? 'Dans tes couleurs évitées : la choisir l’en retire' : undefined} />
          ))}
          {asksConsent ? <CoverageConsent checked={consent} onToggle={() => setConsent((c) => !c)} /> : null}
        </ScrollView>
        <BottomFade />
      </View>
      <View style={{ gap: 4 }}>
        <Button label="Enregistrer" disabled={(!ids.length && !saved.length) || (asksConsent && !consent)} onPress={() => save(ids)} />
        {saved.length ? (
          <PressableScale accessibilityRole="button" onPress={() => save([])} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
            <AppText variant="bodyStrong" color={colors.danger}>Effacer ma réponse</AppText>
          </PressableScale>
        ) : null}
      </View>
    </Sheet>
  );
}
