import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn, FadeInDown, FadeOut, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withRepeat, withTiming, ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { OutfitPhotos } from '@/components/OutfitPhotos';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Button, Chip, IconButton, Screen, Sticker } from '@/components/ui';
import { outfitTint, readableMutedOn, readableOn } from '@/lib/color';
import { getAccess } from '@/lib/access';
import { fetchAiOutfits } from '@/lib/ai';
import { missingForFirstLook, missingSentence } from '@/lib/firstLook';
import { track } from '@/lib/analytics';
import { supabase } from '@/lib/supabase';
import { localDate } from '@/lib/date';
import { CoverageConsentSheet } from '@/components/CoverageConsentSheet';
import { generateOutfits, prefsFromAnswers } from '@/lib/outfitEngine';
import { getTodayWeather, type WeatherResult } from '@/lib/weather';
import { useStore } from '@/state/AppStore';
import { useAuth } from '@/state/AuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, motion, space } from '@/theme/tokens';
import { MOODS, type Garment, type Mood, type Outfit } from '@/types';

const SIDE = 20;
const GAP = 12;
/** Temps laissé pour toucher « Annuler ». */
const UNDO_MS = 6000;

function frenchDate(d = new Date()) {
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function OutfitCard({ outfit, pieces, index, total, width, photosHeight, scrollX, moodLabel }: {
  outfit: Outfit; pieces: Garment[]; index: number; total: number; width: number; photosHeight: number;
  scrollX: SharedValue<number>; moodLabel?: string;
}) {
  const { colors } = useTheme();
  const tint = outfitTint(pieces.map((p) => p.colorHex), colors.background, 0.3);

  // Effet « carte qu'on fait glisser » : les cartes voisines sont plus petites et penchées.
  const anim = useAnimatedStyle(() => {
    const pos = scrollX.value / (width + GAP) - index;
    return {
      transform: [
        { scale: interpolate(pos, [-1, 0, 1], [0.92, 1, 0.92], 'clamp') },
        { rotate: `${interpolate(pos, [-1, 0, 1], [2, 0, -2], 'clamp')}deg` },
      ],
      opacity: interpolate(Math.abs(pos), [0, 1], [1, 0.55], 'clamp'),
    };
  });

  return (
    <Animated.View style={[{ width, borderRadius: 28, backgroundColor: tint, padding: 16, paddingTop: 18, gap: 14,
      shadowColor: colors.shadow, shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 12 }, elevation: 3 }, anim]}>
      <View style={{ paddingRight: moodLabel ? 100 : 0, gap: 4 }}>
        <AppText variant="eyebrow" color={colors.primary} style={{ fontFamily: fonts.bodyBold, letterSpacing: 1.7 }}>
          Look 0{index + 1} / 0{total}
        </AppText>
        <AppText variant="title" color={readableOn(tint)}>{outfit.name}</AppText>
        <AppText variant="small" color={readableMutedOn(tint)}>{outfit.vibe}</AppText>
      </View>
      {moodLabel ? (
        <Animated.View entering={ZoomIn.delay(200).springify()} style={{ position: 'absolute', top: 16, right: 14 }}>
          <Sticker label={moodLabel} rotate={4} />
        </Animated.View>
      ) : null}
      {/* Toutes les cartes ont la hauteur de la plus haute : on centre les photos des looks plus courts. */}
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <OutfitPhotos pieces={pieces} width={width - 32} maxHeight={photosHeight} labelColor={readableOn(tint)} wrap={(_, k, tile) => (
          <Animated.View entering={FadeInDown.delay(120 + k * motion.stagger).duration(motion.slow)}>{tile}</Animated.View>
        )} />
      </View>
    </Animated.View>
  );
}

/** Bandeau sombre de confirmation, avec « Annuler » tant que c'est possible. */
function Notice({ text, check, onUndo }: { text: string; check?: boolean; onUndo?: () => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ minHeight: 56, borderRadius: 18, backgroundColor: colors.inverse, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: onUndo ? 6 : 16, paddingVertical: 6 }}>
      {check ? (
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.highlight, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" size={14} color={colors.onHighlight} strokeWidth={2.6} />
        </View>
      ) : null}
      <AppText variant="smallStrong" color={colors.onInverse} style={{ flex: 1 }}>{text}</AppText>
      {onUndo ? (
        <PressableScale accessibilityRole="button" onPress={onUndo} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
          <AppText variant="bodyStrong" color={colors.onInverseAccent}>Annuler</AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

/** Carte d'attente pendant que l'IA compose les looks (quelques secondes). */
function StylistLoading({ width, height }: { width: number; height: number }) {
  const { colors } = useTheme();
  const pulse = useSharedValue(0.55);
  useEffect(() => { pulse.value = withRepeat(withTiming(1, { duration: motion.slow * 2 }), -1, true); }, [pulse]);
  const anim = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View entering={FadeIn.duration(motion.base)} style={{ marginHorizontal: SIDE, width, minHeight: height, borderRadius: 28, backgroundColor: colors.surface,
      padding: 20, gap: 14, justifyContent: 'center', alignItems: 'center' }}>
      <Animated.View style={anim}><Icon name="sparkle" size={36} color={colors.primary} /></Animated.View>
      <AppText variant="heading" style={{ textAlign: 'center' }}>Ton styliste compose tes looks…</AppText>
      <AppText muted style={{ textAlign: 'center' }}>Il regarde la météo, ton humeur et ce que tu as porté ces derniers jours.</AppText>
    </Animated.View>
  );
}

/** Météo manquante ou pas à jour : on le dit, et on propose la solution. */
function WeatherNotice({ result, city, onFixCity, onRetry }: { result: WeatherResult; city: string; onFixCity: () => void; onRetry: () => void }) {
  const { colors } = useTheme();
  const badCity = result.problem === 'city';
  const time = result.at ? new Date(result.at) : null;
  const when = time ? `${localDate(time) === localDate() ? 'aujourd’hui' : 'hier'} à ${time.getHours()} h ${String(time.getMinutes()).padStart(2, '0')}` : '';
  const title = badCity ? `On ne trouve pas « ${city} »` : result.weather ? 'Météo pas à jour' : 'Météo indisponible';
  const text = badCity ? 'Tes looks suivent la saison, pas la météo.'
    : result.weather ? `Dernière météo connue : ${when}. Vérifie ta connexion.`
    : 'Vérifie ta connexion. En attendant, tes looks suivent la saison.';
  return (
    <Animated.View entering={FadeInDown.duration(motion.base)}>
      <PressableScale accessibilityRole="button" pressedScale={0.98} onPress={badCity ? onFixCity : onRetry}
        style={{ marginHorizontal: SIDE, minHeight: 56, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, paddingVertical: 10, paddingHorizontal: 14,
          borderRadius: 18, borderWidth: 1, borderColor: colors.chipBorder, backgroundColor: colors.surface }}>
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180, gap: 2 }}>
          <AppText variant="smallStrong">{title}</AppText>
          <AppText variant="small" muted>{text}</AppText>
        </View>
        <AppText variant="smallStrong" color={colors.primary}>{badCity ? 'Corriger ma ville' : 'Réessayer'}</AppText>
      </PressableScale>
    </Animated.View>
  );
}

const AI_TIMEOUT = 15_000;
const withTimeout = <T,>(p: Promise<T>, ms: number, fallback: T) => Promise.race([p, new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);

export default function TodayScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { wardrobe, profile, wearOutfit, history } = useStore();
  const { userId, anonymous } = useAuth();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const cardW = screenW - SIDE * 2;
  // Place des photos dans la carte : selon l'écran, pour garder le look entier et les boutons visibles.
  const photosHeight = Math.max(290, Math.min(420, screenH - 510));
  // Météo : null tant qu'on cherche. Jamais de température inventée (voir src/lib/weather.ts).
  const city = profile.city || 'Paris';
  const [wx, setWx] = useState<WeatherResult | null>(null);
  const [wxTry, setWxTry] = useState(0);
  const weather = wx?.weather ?? null;
  const weatherReady = !!wx;
  useEffect(() => { setWx(null); }, [city, profile.latitude, profile.longitude]);
  useEffect(() => {
    let alive = true;
    getTodayWeather({ city, latitude: profile.latitude, longitude: profile.longitude }).then((r) => { if (alive) setWx(r); });
    return () => { alive = false; };
  }, [city, profile.latitude, profile.longitude, wxTry]);
  // Retour dans l'appli (réseau revenu, nouveau jour) : on redemande la météo.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setWxTry((n) => n + 1); });
    return () => sub.remove();
  }, []);

  const [mood, setMood] = useState<Mood>('free');
  const [active, setActive] = useState(0);
  const today = localDate();
  const wornToday = history.find((h) => h.date === today);

  const ruleOutfits = useMemo(() => generateOutfits(wardrobe, weather, mood, 3, prefsFromAnswers(profile.answers)), [mood, wardrobe.length, weather?.tempC, weather?.condition, profile.answers]); // eslint-disable-line react-hooks/exhaustive-deps

  // Avec un compte : looks composés par l'IA (gardés en mémoire par humeur). Sinon, ou en cas d'échec : moteur par règles.
  const aiKey = `${today}:${mood}`;
  const [aiLooks, setAiLooks] = useState<Record<string, Outfit[] | null>>({});
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  // Fin de l'essai sans abonnement : la garde-robe reste, mais plus de looks (règle aussi vérifiée par le serveur).
  const locked = !!userId && getAccess(profile).state === 'expired';
  const useAi = !!userId && !locked && ruleOutfits.length > 0;
  const aiPending = ruleOutfits.length > 0 && !locked && (!weatherReady || (useAi && !(aiKey in aiLooks)));
  useEffect(() => {
    if (!useAi || !weatherReady || aiKey in aiLooks) return;
    let alive = true;
    withTimeout(fetchAiOutfits(mood, weather, wardrobe), AI_TIMEOUT, null).then((list) => {
      if (alive) setAiLooks((m) => ({ ...m, [aiKey]: list }));
    });
    return () => { alive = false; };
  }, [useAi, weatherReady, aiKey, aiPending]); // eslint-disable-line react-hooks/exhaustive-deps
  // Météo du jour enfin obtenue (réseau revenu, ville corrigée) : on retente les demandes qui avaient échoué.
  useEffect(() => {
    if (wx?.source === 'live') setAiLooks((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v)));
  }, [wx?.source]);
  const outfits = (aiPending ? [] : (useAi && aiLooks[aiKey]) || ruleOutfits).filter((o) => !hidden.has(o.id));

  // « Annuler » : proposé quelques secondes après « Je porte ce look » et « Pas pour moi ».
  const [undo, setUndo] = useState<{ kind: 'worn' | 'disliked'; run: () => void } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);
  const cancelLast = () => { if (!undo) return; undo.run(); track('outfit_undone', { kind: undo.kind }); setUndo(null); };

  const wear = (o: Outfit) => {
    const run = wearOutfit(o, mood, weather?.tempC);
    setUndo({ kind: 'worn', run });
    track('outfit_worn', { position: active + 1, mood, source: o.source ?? 'rules' });
  };

  // « Pas pour moi » : on retire le look et, s'il vient de l'IA, on s'en souvient pour les prochains jours.
  const dislike = (o: Outfit) => {
    const position = active;
    const setStatus = async (status: 'disliked' | 'proposed') => {
      if (o.source === 'ai' && supabase) await supabase.from('outfits').update({ status }).eq('id', o.id).then(() => {}, () => {});
    };
    setHidden((h) => new Set(h).add(o.id));
    setActive(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    track('outfit_disliked', { source: o.source ?? 'rules', mood });
    const sent = setStatus('disliked');
    setUndo({ kind: 'disliked', run: () => {
      setHidden((h) => { const next = new Set(h); next.delete(o.id); return next; });
      setActive(position);
      // La liste doit d'abord réafficher la carte avant de défiler jusqu'à elle.
      setTimeout(() => listRef.current?.scrollToOffset({ offset: position * (cardW + GAP), animated: true }), 80);
      sent.then(() => setStatus('proposed'));
    } });
  };
  const byId = useMemo(() => new Map(wardrobe.map((g) => [g.id, g])), [wardrobe]);
  const scrollX = useSharedValue(0);
  const listRef = useRef<Animated.FlatList<Outfit> | null>(null);

  const onScroll = useAnimatedScrollHandler((e) => { scrollX.value = e.contentOffset.x; });
  const moodLabel = mood === 'free' ? undefined : MOODS.find((m) => m.id === mood)?.label;
  const go = (d: number) => {
    const next = Math.max(0, Math.min(outfits.length - 1, active + d));
    listRef.current?.scrollToOffset({ offset: next * (cardW + GAP), animated: true });
    setActive(next);
  };

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28, gap: space.md }}>
        {/* En-tête façon couverture de magazine */}
        <View style={{ paddingHorizontal: SIDE, paddingTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 2, maxWidth: '100%' }}>
            <AppText variant="eyebrow">{frenchDate()}</AppText>
            <AppText variant="hero" style={{ fontSize: 28 }}>Bonjour{profile.firstName ? ` ${profile.firstName}` : ''}</AppText>
          </View>
          <Sticker tone="highlight" icon={weather?.condition ?? 'cloud'} style={{ maxWidth: '100%' }}
            label={weather ? `${weather.city} · ${weather.tempC}°` : !wx ? city : wx.problem === 'city' ? 'Ville à vérifier' : 'Sans météo'} />
        </View>

        {wx?.problem && !locked ? (
          <WeatherNotice result={wx} city={city} onFixCity={() => router.navigate('/(tabs)/profil?ville=1')} onRetry={() => { setWx(null); setWxTry((n) => n + 1); }} />
        ) : null}

        {locked ? (
          <Animated.View entering={FadeInDown.duration(motion.slow)} style={{ marginHorizontal: SIDE, padding: 22, borderRadius: 28, backgroundColor: colors.inverse, gap: 12 }}>
            <Sticker label="Essai terminé" tone="highlight" rotate={-3} style={{ alignSelf: 'flex-start' }} />
            <AppText variant="title" color={colors.onInverse}>Tes looks t’attendent.</AppText>
            <AppText color={colors.onInverse} style={{ opacity: 0.8 }}>
              Tes 7 jours d’essai sont finis. Ta garde-robe reste là, bien rangée : passe à Premium pour retrouver tes looks chaque matin.
            </AppText>
            <Button label="Voir les offres" kind="accent" onPress={() => router.push('/abonnement')} />
          </Animated.View>
        ) : aiPending ? (
          <StylistLoading width={cardW} height={photosHeight} />
        ) : outfits.length === 0 && ruleOutfits.length > 0 ? (
          <View style={{ marginHorizontal: SIDE, padding: 20, borderRadius: 28, backgroundColor: colors.surface, gap: 8 }}>
            <AppText variant="heading">C’est noté</AppText>
            <AppText muted>On retient ce que tu n’aimes pas. Change d’humeur ci-dessous pour d’autres idées.</AppText>
          </View>
        ) : outfits.length === 0 ? (
          <View style={{ marginHorizontal: SIDE, padding: 20, borderRadius: 28, backgroundColor: colors.surface, gap: 8 }}>
            <AppText variant="heading">Ton premier look t’attend</AppText>
            {missingForFirstLook(wardrobe).length ? (
              <AppText muted>Il te manque encore <AppText variant="bodyStrong">{missingSentence(missingForFirstLook(wardrobe))}</AppText> pour composer une tenue complète.</AppText>
            ) : (
              <AppText muted>Ajoute quelques pièces de plus pour que ton styliste ait le choix.</AppText>
            )}
            <Button label={missingForFirstLook(wardrobe).length ? `Ajouter ${missingForFirstLook(wardrobe)[0].label}` : 'Ajouter des pièces'} icon="camera"
              onPress={() => router.push('/ajout')} style={{ marginTop: 6 }} />
          </View>
        ) : (
          <Animated.FlatList
            ref={listRef}
            data={outfits}
            keyExtractor={(o) => o.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardW + GAP}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: SIDE, gap: GAP, paddingVertical: 6 }}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => setActive(Math.round(e.nativeEvent.contentOffset.x / (cardW + GAP)))}
            renderItem={({ item, index }) => (
              <OutfitCard outfit={item} index={index} total={outfits.length} width={cardW} photosHeight={photosHeight} scrollX={scrollX} moodLabel={moodLabel}
                pieces={item.garmentIds.map((id) => byId.get(id)).filter((g): g is Garment => !!g)} />
            )}
          />
        )}

        {locked ? null : (<>
        {outfits.length > 1 ? (
        <View style={{ paddingHorizontal: SIDE, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {outfits.map((o, k) => (
                <View key={o.id} style={{ height: 6, borderRadius: 3, width: k === active ? 20 : 6, backgroundColor: k === active ? colors.primary : colors.track }} />
              ))}
            </View>
            <AppText variant="small" muted style={{ flexShrink: 1 }}>Glisse pour changer</AppText>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton icon="chevronLeft" label="Look précédent" disabled={active <= 0} onPress={() => go(-1)} />
            <IconButton icon="chevronRight" label="Look suivant" filled disabled={active >= outfits.length - 1} onPress={() => go(1)} />
          </View>
        </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SIDE, gap: 8 }}>
          {MOODS.map((m) => (
            <Chip key={m.id} label={m.label} selected={m.id === mood} onPress={() => { setMood(m.id); track('mood_changed', { mood: m.id }); setActive(0); listRef.current?.scrollToOffset({ offset: 0, animated: false }); }} />
          ))}
        </ScrollView>

        {anonymous && wardrobe.length >= 5 ? (
          <PressableScale onPress={() => router.push('/onboarding/connexion?mode=link')}
            style={{ marginHorizontal: SIDE, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.primarySoft }}>
            <Icon name="user" size={20} color={colors.primary} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="smallStrong">Sécurise ta garde-robe</AppText>
              <AppText variant="small" muted>Ajoute ton e-mail pour la retrouver sur n’importe quel téléphone.</AppText>
            </View>
            <Icon name="chevronRight" size={18} color={colors.primary} />
          </PressableScale>
        ) : null}

        {outfits[active]?.tip ? (
          <Animated.View key={outfits[active].id} entering={FadeInDown.duration(motion.base)}
            style={{ marginHorizontal: SIDE, flexDirection: 'row', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.surfaceBorder, backgroundColor: colors.surface }}>
            <AppText style={{ fontFamily: fonts.display, fontSize: 46, lineHeight: 46, color: colors.accent }}>“</AppText>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="eyebrow">Le mot du styliste</AppText>
              <AppText variant="small">{outfits[active].tip}</AppText>
            </View>
          </Animated.View>
        ) : null}
        </>)}
      </ScrollView>

      {/* Boutons du matin : toujours visibles, au-dessus de la barre du bas. */}
      {locked ? null : (
        <View>
          {undo?.kind === 'disliked' ? (
            <Animated.View entering={FadeInDown.duration(motion.base)} exiting={FadeOut.duration(motion.fast)}
              style={{ position: 'absolute', left: SIDE, right: SIDE, bottom: '100%', marginBottom: 8 }}>
              <Notice text="C’est noté, ce look est retiré." onUndo={cancelLast} />
            </Animated.View>
          ) : null}
          {wornToday ? (
            <Animated.View entering={ZoomIn.springify()} style={{ paddingHorizontal: SIDE, paddingVertical: 10 }}>
              <Notice check text={`C’est noté : ${wornToday.outfit.name}. Belle journée !`} onUndo={undo?.kind === 'worn' ? cancelLast : undefined} />
            </Animated.View>
          ) : outfits[active] ? (
            <View style={{ paddingHorizontal: SIDE, paddingVertical: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button label="Je porte ce look" onPress={() => wear(outfits[active])} style={{ flexGrow: 1 }} />
              <Button label="Pas pour moi" kind="ghost" onPress={() => dislike(outfits[active])}
                style={{ flexGrow: 1, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.chipBorder }} />
            </View>
          ) : null}
        </View>
      )}
      <CoverageConsentSheet />
    </Screen>
  );
}
