import { useContext } from 'react';

import { CountryContext } from '@/context/country-context';

// The chosen country, shared by every screen (see context/country-context.tsx).
export function useCountry() {
  const value = useContext(CountryContext);
  if (!value) throw new Error('useCountry must be used inside <CountryProvider>');
  return value;
}
