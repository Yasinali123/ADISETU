import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { normalize_kurukh_for_tts } from '../services/kurukh/ttsNormalizer.js';
import { normalizeAudioTo16kMonoWav, parseWavHeader } from '../services/kurukh/audioNormalizer.js';
import { loadAgriGlossary } from '../services/kurukh/translateBridge.js';

test('normalize_kurukh_for_tts handles NPK 20-20-0 cleanly', () => {
  const out = normalize_kurukh_for_tts('NPK 20-20-0 डालें।');
  assert.ok(out.includes('एन पी के'), `Expected एन पी के, got: ${out}`);
  assert.ok(out.includes('बीस बीस शून्य'), `Expected बीस बीस शून्य, got: ${out}`);
  assert.ok(!out.includes('।'), `Danda should be stripped, got: ${out}`);
  assert.ok(!/[0-9०-९A-Za-z]/.test(out), `No digits or Latin letters should remain, got: ${out}`);
});

test('normalize_kurukh_for_tts converts Devanagari digits, units, and strips punctuation', () => {
  const out = normalize_kurukh_for_tts('२५ kg DAP और 5 ml/L नीम तेल (सुबह)!');
  assert.ok(out.includes('पच्चीस'), `Expected पच्चीस, got: ${out}`);
  assert.ok(out.includes('किलो'), `Expected किलो, got: ${out}`);
  assert.ok(out.includes('डी ए पी'), `Expected डी ए पी, got: ${out}`);
  assert.ok(out.includes('पांच'), `Expected पांच, got: ${out}`);
  assert.ok(out.includes('मिलीलीटर प्रति लीटर'), `Expected मिलीलीटर प्रति लीटर, got: ${out}`);
  assert.ok(!/[0-9०-९A-Za-z।()!/]/.test(out), `Unexpected characters left in: ${out}`);
});

test('agri_glossary.json loads with 30-50 terms across en/hi/kru', () => {
  const glossary = loadAgriGlossary();
  assert.ok(Array.isArray(glossary.terms));
  assert.ok(glossary.terms.length >= 30, `Expected >=30 terms, got ${glossary.terms.length}`);
  for (const term of glossary.terms) {
    assert.ok(term.en && term.hi && term.kru, `Incomplete glossary entry: ${JSON.stringify(term)}`);
  }
});

test('audioNormalizer converts synthetic webm and m4a into 16 kHz, 16-bit, mono WAV', async (t) => {
  let ffmpegPath = null;
  try {
    const mod = await import('ffmpeg-static');
    const p = mod.default || mod;
    if (p && fs.existsSync(p)) ffmpegPath = p;
  } catch {
    ffmpegPath = null;
  }

  if (!ffmpegPath) {
    t.skip('ffmpeg-static binary not available; run node node_modules/ffmpeg-static/install.js to enable binary test.');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'adisetu-kru-test-'));
  try {
    const webmFile = path.join(tmpDir, 'sample.webm');
    const m4aFile = path.join(tmpDir, 'sample.m4a');

    // Generate 0.5s 440Hz stereo 44.1kHz test tone in webm and m4a formats
    const genWebm = spawnSync(
      ffmpegPath,
      ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100:duration=0.5', '-ac', '2', '-c:a', 'libopus', webmFile],
      { windowsHide: true }
    );
    const genM4a = spawnSync(
      ffmpegPath,
      ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=0.5', '-ac', '2', '-c:a', 'aac', m4aFile],
      { windowsHide: true }
    );

    assert.equal(genWebm.status, 0, `Failed to generate sample.webm: ${genWebm.stderr?.toString()}`);
    assert.equal(genM4a.status, 0, `Failed to generate sample.m4a: ${genM4a.stderr?.toString()}`);

    const webmWav = await normalizeAudioTo16kMonoWav(fs.readFileSync(webmFile), 'audio/webm');
    const webmHeader = parseWavHeader(webmWav);
    assert.ok(webmHeader, 'webm output must be valid RIFF/WAVE');
    assert.equal(webmHeader.audioFormat, 1);
    assert.equal(webmHeader.numChannels, 1);
    assert.equal(webmHeader.sampleRate, 16000);
    assert.equal(webmHeader.bitsPerSample, 16);

    const m4aWav = await normalizeAudioTo16kMonoWav(fs.readFileSync(m4aFile), 'audio/m4a');
    const m4aHeader = parseWavHeader(m4aWav);
    assert.ok(m4aHeader, 'm4a output must be valid RIFF/WAVE');
    assert.equal(m4aHeader.audioFormat, 1);
    assert.equal(m4aHeader.numChannels, 1);
    assert.equal(m4aHeader.sampleRate, 16000);
    assert.equal(m4aHeader.bitsPerSample, 16);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

