import * as Location from 'expo-location';
import { createContext, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';

import { countryFromCode, countryFromCoords, countryFromLocale, type Country } from '@/data/countries';

// Which country's prices and rules to show. Shared by the Compare and Top choices tabs.
// Starts from the device language, and `locate()` asks permission to use the real location.
function useCountryState() {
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

type CountryState = ReturnType<typeof useCountryState>;
export const CountryContext = createContext<CountryState | null>(null);

export function CountryProvider({ children }: PropsWithChildren) {
  return <CountryContext.Provider value={useCountryState()}>{children}</CountryContext.Provider>;
}
