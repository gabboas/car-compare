/**
 * Remembers which cars the user has picked to compare (up to 3),
 * so every screen (Search, Compare, the car picker) sees the same list.
 *
 * How it works: React "context" is a box that sits around the whole app.
 * Any screen can read from it with `useCompare()`.
 */

import { createContext, useContext, useState, type PropsWithChildren } from 'react';

import type { Car } from '@/data/cars';

export const MAX_CARS = 3;

type CompareState = {
  cars: Car[];
  addCar: (car: Car) => void;
  removeCar: (id: string) => void;
  // Change the optional version (fuel, engine size) of a picked car.
  setVersion: (id: string, fuel: Car['fuel'] | undefined, litres: number | undefined) => void;
  // Change the model year of a picked car (undefined = any year).
  setYear: (id: string, year: number | undefined) => void;
  hasCar: (id: string) => boolean;
  isFull: boolean;
};

const CompareContext = createContext<CompareState | null>(null);

export function CompareProvider({ children }: PropsWithChildren) {
  const [cars, setCars] = useState<Car[]>([]);

  const value: CompareState = {
    cars,
    addCar: (car) =>
      setCars((current) =>
        current.length >= MAX_CARS || current.some((c) => c.id === car.id)
          ? current
          : [...current, car],
      ),
    removeCar: (id) => setCars((current) => current.filter((c) => c.id !== id)),
    setVersion: (id, fuel, litres) =>
      setCars((current) => current.map((c) => (c.id === id ? { ...c, fuel, litres, pickedVersion: true } : c))),
    setYear: (id, year) => setCars((current) => current.map((c) => (c.id === id ? { ...c, year } : c))),
    hasCar: (id) => cars.some((c) => c.id === id),
    isFull: cars.length >= MAX_CARS,
  };

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const value = useContext(CompareContext);
  if (!value) throw new Error('useCompare must be used inside <CompareProvider>');
  return value;
}
