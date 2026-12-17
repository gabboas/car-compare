import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Car3D } from '@/components/car-3d';
import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import { carPhotoFor } from '@/data/car-photos';

type Props = { make: string; model: string; shape: 'small' | 'family' | 'suv' };

// A real photo of the model (Wikimedia Commons) with a credit link to the photo's page.
// If we have no photo, or it fails to load, the small drawn car is shown instead.
export function CarPhoto({ make, model, shape }: Props) {
  const photo = carPhotoFor(make, model);
  const [broken, setBroken] = useState(false);

  if (!photo || broken) {
    return (
      <View style={styles.fallback}>
        <Car3D name={`${make} ${model}`} shape={shape} />
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <Image
        source={{ uri: photo.url }}
        style={styles.image}
        contentFit="cover"
        onError={() => setBroken(true)}
        accessibilityLabel={`Photo of ${make} ${model}`}
      />
      <Pressable onPress={() => Linking.openURL(photo.page)} accessibilityRole="link">
        <ThemedText type="caption" themeColor="textSecondary">
          Photo: Wikimedia Commons (author, licence) ›
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 2 },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: Radius.medium, backgroundColor: '#0002' },
  fallback: { alignItems: 'center' },
});
