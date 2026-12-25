const crypto = require('crypto');
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function hashIp(ip) {
  return crypto.createHash('sha256').update(String(ip || 'unknown')).digest('hex').slice(0, 24);
}

function verifyPassword(submitted, storedHash, salt) {
  if (!submitted || !storedHash || !salt) return false;
  const derived = crypto.scryptSync(String(submitted), String(salt), 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(storedHash, 'hex'));
}

exports.adminLogin = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';
  const ipKey = hashIp(clientIp);
  const limitRef = db.collection('adminRateLimits').doc(ipKey);
  const now = Date.now();

  try {
    const limitSnap = await limitRef.get();
    const limitData = limitSnap.exists ? limitSnap.data() : { attempts: 0, windowStart: now, lockedUntil: 0 };

    if (limitData.lockedUntil && limitData.lockedUntil > now) {
      const retryAfterSec = Math.ceil((limitData.lockedUntil - now) / 1000);
      res.status(429).json({
        error: `Too many attempts. Try again in ${Math.ceil(retryAfterSec / 60)} minute(s).`,
        retryAfterSec,
      });
      return;
    }

    const password = req.body?.password;
    const configuredHash = process.env.ADMIN_PASSWORD_HASH;
    const configuredSalt = process.env.ADMIN_PASSWORD_SALT;

    if (!configuredHash || !configuredSalt) {
      res.status(503).json({ error: 'Admin authentication is not configured on the server.' });
      return;
    }

    const isValid = verifyPassword(password, configuredHash, configuredSalt);
    if (!isValid) {
      const withinWindow = now - (limitData.windowStart || 0) < WINDOW_MS;
      const nextAttempts = withinWindow ? (limitData.attempts || 0) + 1 : 1;
      const lockedUntil = nextAttempts >= MAX_ATTEMPTS ? now + WINDOW_MS : 0;

      await limitRef.set({
        attempts: nextAttempts,
        windowStart: withinWindow ? limitData.windowStart : now,
        lockedUntil,
        updatedAt: now,
      });

      if (lockedUntil > now) {
        res.status(429).json({
          error: 'Too many failed attempts. Please wait 15 minutes.',
          retryAfterSec: Math.ceil(WINDOW_MS / 1000),
        });
        return;
      }

      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    // Reset rate limit on success
    await limitRef.delete().catch(() => {});

    const customToken = await admin.auth().createCustomToken('admin-owner', {
      admin: true,
    });

    res.status(200).json({ token: customToken });
  } catch {
    res.status(500).json({ error: 'Authentication service error.' });
  }
});
