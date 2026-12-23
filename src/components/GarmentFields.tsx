import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheet';
import { Button, Chip } from './ui';
import {
  CATEGORY_OPTIONS, COLOR_OPTIONS, DETAILS_FOR, FIT_OPTIONS, LENGTH_OPTIONS, NECKLINE_OPTIONS, PATTERN_OPTIONS, SEASON_OPTIONS, SHEER_OPTIONS, SLEEVE_OPTIONS,
} from '@/data/garmentOptions';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import type { Garment } from '@/types';

type Values = Partial<Pick<Garment, 'category' | 'colorName' | 'colorHex' | 'fit' | 'pattern' | 'seasons' | 'sleeves' | 'length' | 'neckline' | 'sheer' | 'formality' | 'warmth'>>;
type Key = Exclude<keyof Values, 'colorHex'>;

const FIELDS: Record<Key, { label: string; hint?: string; options: { id: string | number; label: string }[] }> = {
  category: { label: 'Type', options: CATEGORY_OPTIONS },
  colorName: { label: 'Couleur', options: COLOR_OPTIONS.map((c) => ({ id: c.name, label: c.name })) },
  fit: { label: 'Coupe', options: FIT_OPTIONS },
  pattern: { label: 'Motif', options: PATTERN_OPTIONS.map((p) => ({ id: p, label: p })) },
  seasons: { label: 'Saisons', hint: 'Plusieurs choix possibles.', options: SEASON_OPTIONS },
  sleeves: { label: 'Manches', options: SLEEVE_OPTIONS },
  length: { label: 'Longueur', hint: 'Où s’arrête la pièce quand tu la portes\u00A0?', options: LENGTH_OPTIONS },
  neckline: { label: 'Décolleté', options: NECKLINE_OPTIONS },
  sheer: { label: 'Transparent', hint: 'Est-ce qu’on voit à travers le tissu\u00A0?', options: SHEER_OPTIONS },
  formality: { label: 'Style', options: [{ id: 1, label: 'Décontracté' }, { id: 2, label: 'Entre les deux' }, { id: 3, label: 'Habillé' }] },
  warmth: { label: 'Chaleur', options: [{ id: 1, label: 'Léger' }, { id: 2, label: 'Mi-saison' }, { id: 3, label: 'Chaud' }] },
};
const REQUIRED: Key[] = ['category', 'colorName', 'seasons'];

const isEmpty = (v: Values, k: Key) => { const x = v[k]; return x == null || (Array.isArray(x) && !x.length); };

function textOf(v: Values, k: Key): string {
  if (isEmpty(v, k)) return REQUIRED.includes(k) ? 'À choisir' : 'À préciser';
  if (k === 'seasons' && v.seasons?.length === SEASON_OPTIONS.length) return 'Toute l’année';
  const ids = [v[k]].flat();
  return FIELDS[k].options.filter((o) => ids.includes(o.id as never)).map((o) => o.label).join(', ');
}

/** Fiche d'un vêtement : tout se lit d'un coup d'œil, chaque case se touche pour être corrigée. */
export function GarmentFields({ value, onChange, extra = [] }: { value: Values; onChange: (patch: Values) => void; extra?: Key[] }) {
  const { colors } = useTheme();
  const { height, fontScale } = useWindowDimensions();
  const [open, setOpen] = useState<Key | null>(null);
  const keys: Key[] = ['category', 'colorName', 'fit', 'pattern', ...(value.category ? DETAILS_FOR[value.category] : []), 'seasons', ...extra];
  const oneColumn = fontScale > 1.3;

  const pick = (k: Key, id: string | number) => {
    if (k === 'seasons') {
      const now = value.seasons ?? [];
      onChange({ seasons: SEASON_OPTIONS.map((s) => s.id).filter((s) => (s === id ? !now.includes(s) : now.includes(s))) });
      return;
    }
    const patch: Values = k === 'colorName' ? { colorName: String(id), colorHex: COLOR_OPTIONS.find((c) => c.name === id)?.hex } : { [k]: id };
    onChange(patch);
    // Fiche vide : on enchaîne sur la prochaine information indispensable.
    setOpen(isEmpty(value, k) && REQUIRED.includes(k) ? REQUIRED.find((r) => r !== k && isEmpty(value, r)) ?? null : null);
  };

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {keys.map((k, i) => {
        const empty = isEmpty(value, k);
        const missing = empty && REQUIRED.includes(k);
        const wide = oneColumn || (i === keys.length - 1 && keys.length % 2 === 1);
        return (
          <PressableScale key={k} accessibilityRole="button" accessibilityLabel={`${FIELDS[k].label} : ${textOf(value, k)}. Modifier`} pressedScale={0.97} onPress={() => setOpen(k)}
            style={{ flexGrow: 1, flexBasis: wide ? '100%' : '45%', minHeight: 58, justifyContent: 'center', gap: 2, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1,
              borderStyle: empty && !missing ? 'dashed' : 'solid', borderColor: missing ? colors.highlight : empty ? colors.chipBorder : colors.surfaceBorder,
              backgroundColor: missing ? colors.highlight : colors.surface }}>
            <AppText variant="tiny" color={missing ? colors.onHighlight : colors.textMuted}>{FIELDS[k].label}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {k === 'colorName' && value.colorHex ? <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: colors.chipBorder, backgroundColor: value.colorHex }} /> : null}
              <AppText variant="smallStrong" color={missing ? colors.onHighlight : empty ? colors.textMuted : colors.text} style={{ fontSize: 14, flexShrink: 1, fontFamily: fonts.bodySemi }}>{textOf(value, k)}</AppText>
            </View>
          </PressableScale>
        );
      })}
      {open ? (
        <Sheet key={open} visible title={FIELDS[open].label} onClose={() => setOpen(null)}>
          {FIELDS[open].hint ? <AppText muted>{FIELDS[open].hint}</AppText> : null}
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: height * 0.5 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FIELDS[open].options.map((o) => (
              <Chip key={o.id} label={o.label} selected={[value[open]].flat().includes(o.id as never)} onPress={() => pick(open, o.id)}
                swatch={open === 'colorName' ? COLOR_OPTIONS.find((c) => c.name === o.id)?.hex : undefined} />
            ))}
          </ScrollView>
          {open === 'seasons' ? <Button label="C’est bon" disabled={!value.seasons?.length} onPress={() => setOpen(null)} /> : null}
        </Sheet>
      ) : null}
    </View>
  );
}
