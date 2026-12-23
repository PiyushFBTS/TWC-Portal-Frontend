import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

const ours = path.resolve(__dirname, 'shared');
const theirs = path.resolve(__dirname, '../../backend/src/shared');
const read = (dir: string) =>
  Object.fromEntries(readdirSync(dir).map((f) => [f, readFileSync(path.join(dir, f), 'utf8').replaceAll('\r\n', '\n')]));

// The backend folder is the original. Skipped where the frontend is checked out alone.
it.skipIf(!existsSync(theirs))('lib/shared is an exact copy of backend/src/shared', () => {
  expect(read(ours)).toEqual(read(theirs));
});
