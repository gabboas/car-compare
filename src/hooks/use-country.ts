import * as Location from 'expo-location';
import { useState } from 'react';
import { Platform } from 'react-native';

import { countryFromCode, countryFromCoords, countryFromLocale, type Country } from '@/data/countries';

// Which country's prices and rules to show.
// Starts from the device language, and `locate()` asks permission to use the real location.
export function useCountry() {
  const [country, setCountry] = useState<Country>(countryFromLocale);
  const [status, setStatus] = useState<'guess' | 'locating' | 'located' | 'denied' | 'unsupported'>('guess');

  async function locate() {
    setStatus('locating');
    try {
      const { status: permission } = await Location.requestForegroundPermissionsAsync();
      if (permission !== 'granted') return setStatus('denied');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
      const { latitude, longitude } = pos.coords;
      let found: Country | null = null;
      if (Platform.OS !== 'web') {
        const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
        found = countryFromCode(address?.isoCountryCode);
      } else {
        found = countryFromCoords(latitude, longitude);
      }
      if (found) {
        setCountry(found);
        setStatus('located');
      } else {
        setStatus('unsupported');
      }
    } catch {
      setStatus('denied');
    }
  }

  return { country, status, locate };
}
