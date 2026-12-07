import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { localBase, protectLocalStorage, removeTestDirectory } from '../../scripts/local-db.mjs';
import { ensureWindowsStorageAcl } from '../../scripts/windows-storage.mjs';

const execute = promisify(execFile);
const windows = process.platform === 'win32';
let fixture;

beforeAll(async () => {
  if (!windows) return;
  await protectLocalStorage();
  fixture = await mkdtemp(join(localBase, 'test-win-acl-'));
});

afterAll(async () => {
  if (fixture) await removeTestDirectory(fixture);
});

test.skipIf(!windows)('repairs inherited ACL, preserves inherited access for new files and skips a second write', async () => {
  const folder = join(fixture, 'repair');
  await mkdir(folder);
  expect(await ensureWindowsStorageAcl(folder)).toBe('REPAIRED');
  expect(await ensureWindowsStorageAcl(folder)).toBe('UNCHANGED');
  const child = join(folder, 'fixture.txt');
  await writeFile(child, 'fixture');
  const icacls = join(process.env.SystemRoot, 'System32', 'icacls.exe');
  const { stdout } = await execute(icacls, [child], {windowsHide:true, timeout:10000});
  expect(stdout.match(/\(I\)\(F\)/g)).toHaveLength(3);
});

test.skipIf(!windows)('a named mutex permits one repair across processes', async () => {
  const folder = join(fixture, 'race');
  await mkdir(folder);
  const command = "import {ensureWindowsStorageAcl} from './scripts/windows-storage.mjs';" +
    " console.log(await ensureWindowsStorageAcl(process.argv[1]));";
  const results = await Promise.all(Array.from({length:3}, () => execute(process.execPath,
    ['--input-type=module', '-e', command, folder], {windowsHide:true, timeout:22000})));
  expect(results.map(result => result.stdout.trim()).sort()).toEqual(['REPAIRED', 'UNCHANGED', 'UNCHANGED']);
});

test.skipIf(!windows)('does not proceed if the protected path is a file', async () => {
  const file = join(fixture, 'not-a-directory.txt');
  await writeFile(file, 'fixture');
  await expect(ensureWindowsStorageAcl(file)).rejects.toThrow('INVALID_STORAGE_PATH');
});
