export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const info = (name) => {
    const v = process.env[name];
    return { set: Boolean(v && String(v).trim().length > 0), length: v ? String(v).trim().length : 0 };
  };
  return res.status(200).json({
    ok: true,
    env: process.env.VERCEL_ENV || 'local',
    commit: (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7) || 'local',
    keys: {
      GROQ_API_KEY: info('GROQ_API_KEY'),
      GROQ_API_KEY_1: info('GROQ_API_KEY_1'),
      GEMINI_API_KEY: info('GEMINI_API_KEY'),
      SARVAM_API_KEY: info('SARVAM_API_KEY'),
      DATA_GOV_API_KEY: info('DATA_GOV_API_KEY'),
    },
  });
}
