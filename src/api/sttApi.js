/**
 * Real Server-Side Speech-to-Text client (/api/stt -> Groq Whisper)
 * Converts recorded Blob audio into accurate Hindi / English / multilingual text.
 */

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf('base64,');
      if (idx === -1) return reject(new Error('Failed to encode audio recording.'));
      resolve(result.slice(idx + 7));
    };
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.readAsDataURL(blob);
  });

export const transcribeAudioWithWhisper = async ({ audioBlob, language = 'auto', apiKey = '' }) => {
  if (!audioBlob || audioBlob.size < 500) {
    throw new Error('Recording was too short. Please tap the mic and speak clearly for at least 1 second.');
  }

  const audioBase64 = await blobToBase64(audioBlob);
  const mimeType = audioBlob.type || 'audio/webm';

  let res;
  try {
    res = await fetch('/api/stt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType,
        language,
        apiKey: apiKey || undefined,
      }),
    });
  } catch {
    throw new Error('Network error during speech recognition. Please check your connection and try again.');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Speech service returned an unexpected response. Please try again.');
  }

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Could not recognize speech. Please try speaking clearly again.');
  }

  return data;
};
