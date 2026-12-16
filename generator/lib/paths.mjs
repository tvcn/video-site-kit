// Shared path resolution for Node generators (W1-4).
// Precedence: TVCN_ROOT env override → repository root resolved from this file.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = process.env.TVCN_ROOT
  ? path.resolve(process.env.TVCN_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const fromRoot = (...parts) => path.join(ROOT, ...parts);
export default ROOT;