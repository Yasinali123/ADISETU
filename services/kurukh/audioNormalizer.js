/**
 * Audio Normalizer for Kurukh Voice Pipeline.
 * Converts Web (webm/ogg) and Mobile (m4a/aac/3gp/wav) audio buffers
 * into 16 kHz, 16-bit, mono PCM WAV before ASR.
 */

import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

let cachedFfmpegPath = null;

async function resolveFfmpegPath() {
  if (cachedFfmpegPath) return cachedFfmpegPath;

  // Prefer optional ffmpeg-static package if installed
  try {
    const mod = await import('ffmpeg-static');
    const staticPath = mod.default || mod;
    if (staticPath && fs.existsSync(staticPath)) {
      cachedFfmpegPath = staticPath;
      return cachedFfmpegPath;
    }
  } catch {
    // ffmpeg-static not installed; fall back to system ffmpeg
  }

  cachedFfmpegPath = 'ffmpeg';
  return cachedFfmpegPath;
}

/**
 * Inspects a RIFF/WAV header for quick verification in tests and runtime.
 */
export function parseWavHeader(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) return null;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') return null;
  if (buffer.toString('ascii', 8, 12) !== 'WAVE') return null;

  const audioFormat = buffer.readUInt16LE(20);
  const numChannels = buffer.readUInt16LE(22);
  const sampleRate = buffer.readUInt32LE(24);
  const byteRate = buffer.readUInt32LE(28);
  const blockAlign = buffer.readUInt16LE(32);
  const bitsPerSample = buffer.readUInt16LE(34);

  return { audioFormat, numChannels, sampleRate, byteRate, blockAlign, bitsPerSample };
}

/**
 * Normalizes any supported input audio buffer into 16 kHz, 16-bit, mono PCM WAV.
 */
export async function normalizeAudioTo16kMonoWav(inputBuffer, mimeType = 'audio/webm') {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new Error('Audio buffer is empty.');
  }

  // Fast path: if already 16 kHz, 16-bit, mono PCM WAV, return as-is
  const header = parseWavHeader(inputBuffer);
  if (
    header &&
    header.audioFormat === 1 &&
    header.numChannels === 1 &&
    header.sampleRate === 16000 &&
    header.bitsPerSample === 16
  ) {
    return inputBuffer;
  }

  const ffmpegBin = await resolveFfmpegPath();
  const cleanMime = String(mimeType).toLowerCase().split(';')[0].trim();
  const ext = cleanMime.includes('m4a') || cleanMime.includes('mp4')
    ? 'm4a'
    : cleanMime.includes('aac')
    ? 'aac'
    : cleanMime.includes('3gp')
    ? '3gp'
    : cleanMime.includes('ogg')
    ? 'ogg'
    : cleanMime.includes('wav')
    ? 'wav'
    : 'webm';

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'adisetu-kru-'));
  const inFile = path.join(tmpDir, `input.${ext}`);
  const outFile = path.join(tmpDir, 'output_16k.wav');

  try {
    fs.writeFileSync(inFile, inputBuffer);

    await new Promise((resolve, reject) => {
      const proc = spawn(
        ffmpegBin,
        [
          '-y',
          '-hide_banner',
          '-loglevel', 'error',
          '-i', inFile,
          '-ac', '1',
          '-ar', '16000',
          '-sample_fmt', 's16',
          '-f', 'wav',
          outFile,
        ],
        { windowsHide: true }
      );

      let stderr = '';
      proc.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      proc.on('error', (err) => {
        reject(new Error(`ffmpeg unavailable: ${err.message}`));
      });

      proc.on('close', (code) => {
        if (code === 0 && fs.existsSync(outFile)) {
          resolve();
        } else {
          reject(new Error(`Audio normalization failed (exit ${code}): ${stderr || 'unknown error'}`));
        }
      });
    });

    return fs.readFileSync(outFile);
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
}

