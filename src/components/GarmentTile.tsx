import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { DEMO_GARMENT_IMAGES } from '@/data/demoImages';
import { onColor } from '@/lib/color';
import type { Category, Garment } from '@/types';

const ICONS: Record<Category, IconName> = {
  top: 'top', bottom: 'bottom', dress: 'dress', outer: 'outer', shoes: 'shoes', accessory: 'accessory',
};

/** Format unique de toutes les photos de vêtements : en hauteur, 3:4 (celui de l'appareil photo). */
export const PHOTO_RATIO = 3 / 4;

/**
 * Photo toujours montrée EN ENTIER. Si elle n'est pas au format 3:4 (anciennes photos carrées, captures d'écran),
 * les bords sont prolongés par la même photo floutée, au lieu de couper le vêtement.
 */
export function WholePhoto({ source }: { source: { uri: string } | number }) {
  const [fits, setFits] = useState(true);
  return (
    <>
      {/* Plus grand que le cadre : le flou assombrit les bords de l'image, on les garde hors champ. */}
      {!fits ? <Image source={source} style={{ position: 'absolute', top: '-20%', bottom: '-20%', left: '-20%', right: '-20%' }} contentFit="cover" blurRadius={24} /> : null}
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" transition={250}
        onLoad={(e) => setFits(Math.abs(e.source.width / e.source.height - PHOTO_RATIO) < 0.02)} />
    </>
  );
}

/**
 * Vignette d'un vêtement, au format 3:4 :
 *  - photo détourée (fond transparent) : posée sur la couleur du vêtement ;
 *  - photo normale (ou photo de démo) : entière ;
 *  - sans photo : icône sur la couleur du vêtement.
 * `labelColor` : affiche le nom sous la photo, dans cette couleur ; `labelWidth` : place laissée au nom s'il est plus large que la photo.
 */
export function GarmentTile({ garment, width, labelColor, labelWidth = width, radius = 18, style }: {
  garment: Garment; width: number; labelColor?: string; labelWidth?: number; radius?: number; style?: StyleProp<ViewStyle>;
}) {
  const photo = garment.imageUrl ? { uri: garment.imageUrl } : DEMO_GARMENT_IMAGES[garment.id];
  return (
    <View style={[{ width: labelWidth, alignItems: 'center', gap: 4 }, style]}>
      <View style={{ width, aspectRatio: PHOTO_RATIO, borderRadius: radius, backgroundColor: garment.colorHex, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {garment.imageUrl && garment.cutoutPath
          ? <Image source={{ uri: garment.imageUrl }} style={{ width: '88%', height: '88%' }} contentFit="contain" transition={250} />
          : photo ? <WholePhoto source={photo} />
          : <Icon name={ICONS[garment.category]} size={width * 0.42} color={onColor(garment.colorHex)} strokeWidth={1.3} />}
      </View>
      {labelColor ? <AppText variant="tiny" color={labelColor} numberOfLines={1} style={{ maxWidth: labelWidth, textAlign: 'center' }}>{garment.label}</AppText> : null}
    </View>
  );
}
