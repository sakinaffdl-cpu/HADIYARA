import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getRazorpayCredentials(): { keyId: string; keySecret: string } | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    return null;
  }
  return { keyId, keySecret };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public payment gateway configuration check (never exposes keySecret)
  app.get('/api/payments/config', (_req, res) => {
    const creds = getRazorpayCredentials();
    res.json({
      razorpayConfigured: Boolean(creds),
      keyId: creds ? creds.keyId : null,
    });
  });

  // Create Razorpay order securely on the server
  app.post('/api/payments/razorpay/order', async (req, res) => {
    try {
      const creds = getRazorpayCredentials();
      if (!creds) {
        res.status(503).json({
          error: 'Razorpay credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
        });
        return;
      }

      const body = req.body as { amount?: unknown; currency?: unknown; receipt?: unknown };
      const amount = Number(body.amount);
      const currency = typeof body.currency === 'string' && body.currency.trim() ? body.currency.trim().toUpperCase() : 'INR';
      const receipt =
        typeof body.receipt === 'string' && body.receipt.trim()
          ? body.receipt.trim().slice(0, 40)
          : `rcpt_${Date.now()}`;

      if (!Number.isFinite(amount) || amount < 100 || amount > 100000000) {
        res.status(400).json({ error: 'Invalid payment amount.' });
        return;
      }

      const authHeader = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(amount),
          currency,
          receipt,
        }),
      });

      const rzpData = (await rzpResponse.json()) as Record<string, unknown>;
      if (!rzpResponse.ok) {
        res.status(rzpResponse.status).json({
          error: 'Failed to create Razorpay order.',
          details: rzpData.error || rzpData,
        });
        return;
      }

      res.json({
        id: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        receipt: rzpData.receipt,
      });
    } catch (error) {
      console.error('Razorpay order creation error:', error);
      res.status(500).json({ error: 'Internal payment gateway error.' });
    }
  });

  // Verify Razorpay payment signature using HMAC-SHA256 on the server
  app.post('/api/payments/razorpay/verify', (req, res) => {
    try {
      const creds = getRazorpayCredentials();
      if (!creds) {
        res.status(503).json({ verified: false, error: 'Razorpay credentials are not configured.' });
        return;
      }

      const body = req.body as {
        razorpay_order_id?: unknown;
        razorpay_payment_id?: unknown;
        razorpay_signature?: unknown;
      };

      const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
      const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
      const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

      if (!orderId || !paymentId || !signature) {
        res.status(400).json({ verified: false, error: 'Missing payment verification parameters.' });
        return;
      }

      const expectedSignature = crypto
        .createHmac('sha256', creds.keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const sigBuf = Buffer.from(signature, 'utf8');
      const expBuf = Buffer.from(expectedSignature, 'utf8');
      const isValid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

      if (!isValid) {
        res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
        return;
      }

      res.json({ verified: true, orderId, paymentId });
    } catch (error) {
      console.error('Razorpay verification error:', error);
      res.status(500).json({ verified: false, error: 'Verification error.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison Solene server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
