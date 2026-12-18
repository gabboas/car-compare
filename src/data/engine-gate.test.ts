import assert from 'node:assert/strict';
import { test } from 'node:test';

import { needsChoice, sizesFor, type VersionOptions } from './engine-gate.ts';

const car = { id: 'x', make: 'MINI', model: 'Countryman' };
const options: VersionOptions = {
  fuels: [
    { fuel: 'Petrol', litres: [1.5, 1.6, 2], years: { '1.5': [2018, 2023], '1.6': [2010, 2016], '2': [2011, 2024] } },
    { fuel: 'Diesel', litres: [1.6, 2], years: { '1.6': [2010, 2016], '2': [2011, 2024] } },
    { fuel: 'Electric', litres: [] },
  ],
};

test('still checking: blocked', () => {
  assert.equal(needsChoice({ ...car, year: 2017 }, undefined), true);
});

test('no year: blocked, even with a size', () => {
  assert.equal(needsChoice({ ...car, pickedVersion: true, litres: 2 }, options), true);
});

test('year but no size: blocked', () => {
  assert.equal(needsChoice({ ...car, year: 2017 }, options), true);
});

test('year and a real size: allowed', () => {
  assert.equal(needsChoice({ ...car, year: 2017, pickedVersion: true, fuel: 'Diesel', litres: 2 }, options), false);
});

test('a size that does not exist for that year: blocked', () => {
  assert.equal(needsChoice({ ...car, year: 2012, pickedVersion: true, litres: 1.5 }, options), true);
});

test('lookup failed or model unknown (null): common sizes must still be picked', () => {
  assert.equal(needsChoice({ ...car, year: 2017 }, null), true);
  assert.equal(needsChoice({ ...car, year: 2017, pickedVersion: true, litres: 1.6 }, null), false);
});

test('electric needs no size, but still a year', () => {
  assert.equal(needsChoice({ ...car, pickedVersion: true, fuel: 'Electric' }, options), true);
  assert.equal(needsChoice({ ...car, year: 2022, pickedVersion: true, fuel: 'Electric' }, options), false);
});

test('year filter never leaves the list empty', () => {
  assert.deepEqual(sizesFor(options, 'Petrol', 1990), [1.5, 1.6, 2]);
  assert.deepEqual(sizesFor(options, 'Petrol', 2012), [1.6, 2]);
});
