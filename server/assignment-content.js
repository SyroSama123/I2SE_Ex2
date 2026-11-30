import fs from 'node:fs/promises';
import path from 'node:path';
import { TextDecoder } from 'node:util';
import yauzl from 'yauzl';

const MAX_TEXT = 1024 * 1024;
const MAX_EXPANDED = 100 * 1024 * 1024;
const MAX_ENTRIES = 3000;
const excluded = new Set(['.git', 'node_modules', '.venv', 'venv', '__pycache__', '.gradle', '.idea', '__MACOSX']);
export class SubmissionError extends Error {}
function decode(buffer) {
  try {
    const encoding = buffer[0] === 255 && buffer[1] === 254 ? 'utf-16le' : buffer[0] === 254 && buffer[1] === 255 ? 'utf-16be' : 'utf-8';
    const text = new TextDecoder(encoding, { fatal: true }).decode(buffer);
    return /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text) ? null : text;
  } catch { return null; }
}
function openZip(file) {
  return new Promise((resolve, reject) => yauzl.open(file, { lazyEntries: true, autoClose: false, validateEntrySizes: true }, (err, zip) => err ? reject(err) : resolve(zip)));
}
export async function readProject(file) {
  let zip;
  try {
    zip = await openZip(file);
    if (zip.entryCount > MAX_ENTRIES) throw new SubmissionError('ZIP contains too many entries (maximum 3000).');
    return await new Promise((resolve, reject) => {
      const files = [], tree = [], seen = new Set();
      let expanded = 0, textBytes = 0;
      zip.on('error', reject);
      zip.on('end', () => {
        if (!files.some(f => f.content.trim())) return reject(new SubmissionError('ZIP contains no readable text files.'));
        resolve(JSON.stringify({ structure: tree, files }));
      });
      zip.on('entry', async entry => {
        try {
          const name = entry.fileName;
          const parts = name.split('/');
          if (name.length > 1024 || name.includes('\\') || name.startsWith('/') || /^[a-z]:/i.test(name) || parts.includes('..') || seen.has(name)) throw new SubmissionError('ZIP contains an unsafe or duplicate path.');
          seen.add(name);
          expanded += entry.uncompressedSize;
          if (expanded > MAX_EXPANDED) throw new SubmissionError('ZIP exceeds the 100 MB expanded size limit.');
          const mode = (entry.externalFileAttributes >>> 16) & 0xf000;
          if (mode === 0xa000 || parts.some(p => excluded.has(p) || /^\.env(?:\.|$)/i.test(p)) || /\.(pem|key|p12|pfx)$/i.test(name)) { tree.push({path:name, status:'excluded'}); zip.readEntry(); return; }
          if (name.endsWith('/')) { tree.push({path:name, status:'directory'}); zip.readEntry(); return; }
          if (entry.generalPurposeBitFlag & 1) throw new SubmissionError('Encrypted ZIP entries are not supported.');
          const stream = await new Promise((ok, fail) => zip.openReadStream(entry, (err, s) => err ? fail(err) : ok(s)));
          const chunks = []; let bytes = 0;
          for await (const chunk of stream) { bytes += chunk.length; if (bytes > entry.uncompressedSize || bytes > MAX_EXPANDED) throw new SubmissionError('Invalid ZIP entry size.'); chunks.push(chunk); }
          const text = decode(Buffer.concat(chunks));
          if (text === null) tree.push({path:name, status:'binary or unsupported encoding'});
          else {
            textBytes += Buffer.byteLength(text);
            if (textBytes > MAX_TEXT) throw new SubmissionError('Project exceeds the 1 MB readable text limit. Remove generated or unnecessary files.');
            tree.push({path:name, status:'included'}); files.push({path:name, content:text});
          }
          zip.readEntry();
        } catch (err) { reject(err); }
      });
      zip.readEntry();
    });
  } catch (err) {
    if (err instanceof SubmissionError) throw err;
    throw new SubmissionError('Could not read ZIP archive. Use a valid, unencrypted ZIP file.');
  } finally { zip?.close(); }
}
export async function readTextSubmission(file, filename) {
  const buffer = await fs.readFile(file);
  const text = decode(buffer);
  if (text === null || !text.trim()) throw new SubmissionError('Submit a readable UTF-8/UTF-16 text file, PDF or ZIP project.');
  if (Buffer.byteLength(text) > MAX_TEXT) throw new SubmissionError('Text submission exceeds the 1 MB readable text limit.');
  return JSON.stringify({path: path.basename(filename), content:text});
}
