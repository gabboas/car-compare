import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Car3D } from '@/components/car-3d';
import { ThemedText } from '@/components/themed-text';
import { Radius } from '@/constants/theme';
import type { CarPhoto as Photo } from '@/server/car-photo';

type Props = { make: string; model: string; shape: 'small' | 'family' | 'suv' };

// A real photo of the model (Wikimedia Commons, via our /api/cars/photo route) with a credit link.
// While it loads, or if none is found, the small drawn car is shown instead.
export function CarPhoto({ make, model, shape }: Props) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    // Wikimedia sometimes says "too many requests": try again once after a few seconds.
    const load = (retry: boolean) =>
      fetch(`/api/cars/photo?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('lookup failed'))))
        .then((j) => alive && setPhoto(j?.data ?? null))
        .catch(() => {
          if (retry && alive) timer = setTimeout(() => load(false), 5000);
        });
    load(true);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [make, model]);

  if (!photo || broken) {
    return (
      <View style={styles.fallback}>
        <Car3D name={`${make} ${model}`} shape={shape} />
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <Image source={{ uri: photo.url }} style={styles.image} contentFit="cover" onError={() => setBroken(true)} accessibilityLabel={`Photo of ${make} ${model}`} />
      <Pressable onPress={() => Linking.openURL(photo.page)} accessibilityRole="link">
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          Photo: {photo.author}
          {photo.license ? `, ${photo.license}` : ''}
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
