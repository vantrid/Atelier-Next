import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const aclTimeoutMs = 65000;

export async function ensureWindowsStorageAcl(directory) {
  const windows = process.env.SystemRoot;
  if (!windows || !isAbsolute(windows)) throw new Error('Không xác định được thư mục hệ thống Windows để kiểm tra ACL.');
  const powershell = join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const script = await readFile(new URL('./windows-storage-acl.ps1', import.meta.url), 'utf8');
  const command = Buffer.from(script, 'utf16le').toString('base64');
  const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', command];
  const options = {
    windowsHide: true, timeout: aclTimeoutMs, encoding: 'utf8',
    env: { ...process.env, ATELIER_LOCAL_ACL_PATH: directory },
  };
  const start = performance.now();
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const { stdout } = await execute(powershell, args, options);
      const result = stdout.trim();
      if (result === 'UNCHANGED' || result === 'REPAIRED') return result;
      throw new Error('Phản hồi kiểm tra ACL không hợp lệ.');
    } catch (error) {
      if (error.code === 75 && attempt === 1) {
        await setTimeout(300);
        continue;
      }
      // Only emit the helper's controlled diagnostic codes, without inherited environment or command contents.
      const diagnostic = error.stderr?.match(/\b(?:lock|inspect|repair|verify) [A-Z0-9_a-z]+ \(Windows \d+\)/)?.[0];
      const reason = error.killed ? 'hết thời hạn ' + aclTimeoutMs + ' ms'
        : diagnostic ?? String(error.code ?? error.message);
      const elapsed = Math.round(performance.now() - start);
      throw new Error('Không bảo vệ được ACL cho ' + directory + ' (' + reason + ', ' + elapsed + ' ms, lần ' + attempt +
        '). Kiểm tra chủ sở hữu, quyền sửa DACL và tiến trình đang dùng thư mục.');
    }
  }
}
