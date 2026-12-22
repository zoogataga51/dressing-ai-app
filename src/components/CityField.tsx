import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { obviousCity, searchCities, type CityChoice, type CityResult } from '@/lib/weather';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion } from '@/theme/tokens';

type Status = 'idle' | 'loading' | 'done' | 'offline';

/**
 * Choix de la ville, vérifiée au fil de la saisie. `choice` est la ville à enregistrer, ou null tant qu'elle
 * n'est pas trouvée. Sans réseau, on accepte la saisie telle quelle : l'écran du jour préviendra si besoin.
 */
export function useCityChoice(initial: CityChoice) {
  const [text, setText] = useState(initial.city);
  const [picked, setPicked] = useState<CityChoice | null>(initial.latitude != null ? initial : null);
  const [results, setResults] = useState<CityResult[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const query = text.trim();
  const isPicked = picked?.city === query;

  useEffect(() => {
    if (isPicked) return;
    setResults([]);
    if (query.length < 2) { setStatus('idle'); return; }
    let alive = true;
    setStatus('loading');
    const timer = setTimeout(() => {
      searchCities(query)
        .then((list) => { if (alive) { setResults(list); setStatus('done'); } })
        .catch(() => { if (alive) setStatus('offline'); });
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [query, isPicked]);

  const obvious = obviousCity(query, results);
  const sure = obvious && { city: obvious.city, latitude: obvious.latitude, longitude: obvious.longitude };
  const choice: CityChoice | null = isPicked ? picked : sure ?? (status === 'offline' && query ? { city: query } : null);

  return {
    text, setText, results, status, choice,
    pick: (r: CityResult) => { setText(r.city); setPicked({ city: r.city, latitude: r.latitude, longitude: r.longitude }); },
    reset: (c: CityChoice) => { setText(c.city); setPicked(c.latitude != null ? c : null); setResults([]); setStatus('idle'); },
  };
}

export function CityField({ state, onSubmit }: { state: ReturnType<typeof useCityChoice>; onSubmit?: () => void }) {
  const { colors } = useTheme();
  const { text, setText, results, status, choice, pick } = state;
  const notFound = status === 'done' && !results.length && !choice;
  const message = notFound ? 'On ne trouve pas cette ville. Vérifie l’orthographe ou choisis une grande ville proche.'
    : status === 'offline' ? 'Impossible de vérifier ta ville sans connexion. On réessaiera plus tard.'
    : results.length && !choice ? 'Choisis ta ville dans la liste.' : null;
  return (
    <View style={{ gap: 12 }}>
      <TextInput
        autoFocus
        value={text}
        onChangeText={setText}
        placeholder="Ex. : Lyon"
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel="Ta ville"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => choice && onSubmit?.()}
        style={{ height: 58, borderRadius: 18, borderWidth: 2, borderColor: notFound ? colors.danger : colors.primary, backgroundColor: colors.surface,
          paddingHorizontal: 16, fontFamily: fonts.displayBold, fontSize: 20, color: colors.text }}
      />
      {message ? (
        <Animated.View key={message} entering={FadeInDown.duration(motion.fast)}>
          <AppText variant="smallStrong" color={notFound ? colors.danger : colors.textMuted}>{message}</AppText>
        </Animated.View>
      ) : null}
      {results.length ? (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" nestedScrollEnabled style={{ maxHeight: 164 }} contentContainerStyle={{ gap: 6 }}>
          {results.map((r) => {
            const on = choice?.latitude === r.latitude && choice?.longitude === r.longitude;
            return (
              <PressableScale key={r.id} accessibilityRole="radio" accessibilityState={{ checked: on }} haptic="select" pressedScale={0.98} onPress={() => pick(r)}
                style={{ minHeight: 50, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 10,
                  backgroundColor: on ? colors.primarySoft : colors.surface, borderWidth: 1, borderColor: on ? colors.primary : colors.surfaceBorder }}>
                <View style={{ flex: 1 }}>
                  <AppText variant="smallStrong">{r.city}</AppText>
                  {r.region ? <AppText variant="tiny" muted>{r.region}</AppText> : null}
                </View>
                {on ? <Icon name="check" size={16} color={colors.primary} strokeWidth={2.6} /> : null}
              </PressableScale>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}
