// Goks AI: وسيط آمن لـ Gemini. المفتاح في متغير البيئة GEMINI_API_KEY (Vercel) ومش بيظهر للمتصفح.
// لازم المستخدم يكون مسجل دخول في Firebase (بنتحقق من الـ ID token) عشان محدش يستهلك الحصة المجانية.
const WEB_API_KEY = 'AIzaSyDyAkSDtQ64UIOKUc-k8dGHQTdoHNXkk30'; // مفتاح الويب العام لمشروع Firebase (مش سر)
const SYSTEM =
  'أنت "Goks AI" مساعد داخل تطبيق دردشة اسمه واتساب الذهبي. رد بنفس لغة المستخدم، وبالعامية المصرية لو كتب بالعامية. ' +
  'خليك مختصر وواضح ومنطقي ومفيد (فقرة أو اتنين على الأكثر)، ولو مش متأكد قول ده بصراحة بدل ما تخترع معلومة. ' +
  'اكتب نص عادي بدون أي تنسيق Markdown: ممنوع النجوم ** و* والعناوين # والرموز `، واستخدم شرطة أو • للقوائم.';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'MISSING_KEY' });

  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok) return res.status(401).json({ error: 'unauthorized' });
  try {
    const v = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + WEB_API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: tok }),
    });
    if (!v.ok) return res.status(401).json({ error: 'unauthorized' });
  } catch (e) {
    return res.status(502).json({ error: 'auth_check_failed' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  let msgs = Array.isArray(body && body.messages) ? body.messages : [];
  msgs = msgs
    .filter((m) => m && typeof m.text === 'string' && m.text.trim() && (m.role === 'user' || m.role === 'model'))
    .slice(-14)
    .map((m) => ({ role: m.role, parts: [{ text: m.text.slice(0, 2000) }] }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length) return res.status(400).json({ error: 'empty' });

  const models = [process.env.GEMINI_MODEL || 'gemini-flash-latest', 'gemini-flash-lite-latest'];
  const clean = (t) =>
    t.replace(/\*\*(.+?)\*\*/gs, '$1').replace(/__(.+?)__/gs, '$1').replace(/`([^`]+)`/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s*/gm, '').replace(/^\s*[*-]\s+/gm, '• ').replace(/\*/g, '').trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let lastStatus = 0;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM }] },
            contents: msgs,
            generationConfig: { maxOutputTokens: 700, temperature: 0.7 },
          }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok) {
          const parts = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
          const text = parts ? clean(parts.map((p) => p.text || '').join('')) : '';
          if (text) return res.status(200).json({ reply: text });
          console.error('gemini_empty', model, JSON.stringify(j).slice(0, 300));
          break;
        }
        lastStatus = r.status;
        console.error('gemini_error', model, r.status, (j && j.error && j.error.message) ? String(j.error.message).slice(0, 300) : '');
        if (![429, 500, 502, 503, 504].includes(r.status)) break;
        await sleep(800);
      } catch (e) {
        console.error('gemini_unreachable', model, String(e).slice(0, 200));
        await sleep(500);
      }
    }
  }
  return res.status(503).json({ error: 'busy', status: lastStatus });
}
