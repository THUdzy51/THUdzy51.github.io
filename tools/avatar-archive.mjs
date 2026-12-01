#!/usr/bin/env node
// Portable encrypted archive: Node built-ins only; no password is saved in files.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const iterations = 310000;
const format = 'avatar-master-archive-v1';

function getPassword() {
  if (process.env.AVATAR_ARCHIVE_PASSWORD) return process.env.AVATAR_ARCHIVE_PASSWORD;
  if (!process.stdin.isTTY) throw new Error('Set AVATAR_ARCHIVE_PASSWORD locally, or run interactively.');
  const prompt = spawnSync('python3', ['-c', 'import getpass; print(getpass.getpass("Archive password: "))'], {
    stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8',
  });
  if (prompt.status !== 0) throw new Error('Could not read the archive password.');
  const value = prompt.stdout.replace(/\r?\n$/, '');
  if (!value) throw new Error('The archive password must not be empty.');
  return value;
}

function listFiles(root, relative = '') {
  return fs.readdirSync(path.join(root, relative), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap(entry => {
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) throw new Error('Symbolic links cannot be archived.');
      if (entry.isDirectory()) return listFiles(root, name);
      if (!entry.isFile()) throw new Error('Only regular files can be archived.');
      const bytes = fs.readFileSync(path.join(root, name));
      return [{ path: name, sha256: sha256(bytes), data: bytes.toString('base64') }];
    });
}

function decodeArchive(file, password) {
  const envelope = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (envelope.format !== format || envelope.v !== 1 || envelope.alg !== 'AES-256-GCM' ||
      envelope.kdf !== 'PBKDF2-SHA256' || envelope.iter !== iterations || envelope.content_encoding !== 'gzip') {
    throw new Error('Unsupported archive format.');
  }
  const salt = Buffer.from(envelope.salt, 'base64');
  const iv = Buffer.from(envelope.iv, 'base64');
  const encrypted = Buffer.from(envelope.ct, 'base64');
  if (salt.length !== 16 || iv.length !== 12 || encrypted.length < 16) throw new Error('Malformed archive.');
  const key = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(encrypted.subarray(-16));
  const compressed = Buffer.concat([decipher.update(encrypted.subarray(0, -16)), decipher.final()]);
  const bundle = JSON.parse(zlib.gunzipSync(compressed).toString('utf8'));
  if (bundle.v !== 1 || !Array.isArray(bundle.files) || !bundle.files.length) throw new Error('Empty or invalid archive.');
  const names = new Set();
  for (const file of bundle.files) {
    if (typeof file.path !== 'string' || !file.path || file.path.startsWith('/') || file.path.includes('\\') ||
        file.path.split('/').some(part => !part || part === '.' || part === '..') || names.has(file.path)) {
      throw new Error('Unsafe or duplicate archive path.');
    }
    names.add(file.path);
    if (sha256(Buffer.from(file.data, 'base64')) !== file.sha256) throw new Error('Archived file checksum mismatch.');
  }
  return bundle;
}

function main() {
  const [command, input, output] = process.argv.slice(2);
  if (!['pack', 'unpack', 'verify'].includes(command) || !input || (command !== 'verify' && !output)) {
    throw new Error('Usage: node avatar-archive.mjs pack SOURCE_DIR ARCHIVE.json | unpack ARCHIVE.json NEW_DIR | verify ARCHIVE.json');
  }
  const password = getPassword();
  if (command === 'pack') {
    const root = path.resolve(input);
    const target = path.resolve(output);
    if (target === root || target.startsWith(root + path.sep)) throw new Error('Write the archive outside its source directory.');
    const files = listFiles(root);
    if (!files.length) throw new Error('Source directory is empty.');
    const compressed = zlib.gzipSync(Buffer.from(JSON.stringify({ v: 1, files })), { level: 9 });
    const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
    const key = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([cipher.update(compressed), cipher.final(), cipher.getAuthTag()]);
    const envelope = {
      format, v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iter: iterations, content_encoding: 'gzip',
      salt: salt.toString('base64'), iv: iv.toString('base64'), ct: ciphertext.toString('base64'),
    };
    fs.writeFileSync(target, JSON.stringify(envelope) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ command, files: files.length, archive_sha256: sha256(fs.readFileSync(target)) }));
    return;
  }
  const bundle = decodeArchive(input, password);
  if (command === 'verify') {
    console.log(JSON.stringify({ command, authenticated: true, file_checksums_valid: true, files: bundle.files.length }));
    return;
  }
  const root = path.resolve(output);
  if (fs.existsSync(root)) throw new Error('Choose a new extraction directory; existing files are never overwritten.');
  fs.mkdirSync(root, { recursive: true });
  for (const file of bundle.files) {
    const target = path.resolve(root, file.path);
    if (!target.startsWith(root + path.sep)) throw new Error('Archive path escapes the destination.');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.from(file.data, 'base64'), { flag: 'wx' });
  }
  console.log(JSON.stringify({ command, files: bundle.files.length, verified: true }));
}

try { main(); } catch (error) {
  console.error(`Archive operation failed: ${error.message}`);
  process.exitCode = 1;
}
