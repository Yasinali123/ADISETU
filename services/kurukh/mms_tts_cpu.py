"""
Optional lazy-loaded CPU-only Kurukh TTS helper using facebook/mms-tts-kru.
Only executed when ENABLE_KURUKH=true AND KURUKH_TTS_PROVIDER=local_cpu.
Requires: pip install torch transformers scipy
"""

import io
import sys
import wave
import numpy as np

_MODEL = None
_TOKENIZER = None


def _load_model():
    global _MODEL, _TOKENIZER
    if _MODEL is None or _TOKENIZER is None:
        from transformers import VitsModel, AutoTokenizer

        _TOKENIZER = AutoTokenizer.from_pretrained("facebook/mms-tts-kru")
        _MODEL = VitsModel.from_pretrained("facebook/mms-tts-kru")
        _MODEL.to("cpu")
        _MODEL.eval()
    return _MODEL, _TOKENIZER


def synthesize_to_wav_bytes(text: str) -> bytes:
    import torch

    model, tokenizer = _load_model()
    inputs = tokenizer(text, return_tensors="pt")
    with torch.no_grad():
        output = model(**inputs).waveform
    audio = output.squeeze().cpu().numpy()
    audio = np.clip(audio, -1.0, 1.0)
    pcm16 = (audio * 32767.0).astype(np.int16)

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(int(model.config.sampling_rate))
        wf.writeframes(pcm16.tobytes())
    return buf.getvalue()


if __name__ == "__main__":
    if len(sys.argv) < 2 or not sys.argv[1].strip():
        sys.stderr.write("Usage: mms_tts_cpu.py <normalized_devanagari_text>\n")
        sys.exit(1)
    wav_bytes = synthesize_to_wav_bytes(sys.argv[1].strip())
    sys.stdout.buffer.write(wav_bytes)

