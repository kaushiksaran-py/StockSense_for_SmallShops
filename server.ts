import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Read public Firebase web config (non-secret browser key) for ID token verification
let firebaseApiKey = '';
try {
  const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf-8');
  const parsed = JSON.parse(raw) as { apiKey?: string };
  firebaseApiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
} catch {
  firebaseApiKey = '';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function cleanEnvValue(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeSmtpHost(raw: string): string {
  let host = cleanEnvValue(raw).toLowerCase();
  // Strip any accidental URL protocol or path (e.g. "https://gmail.com/" -> "gmail.com")
  host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  host = host.split('/')[0].split('?')[0].split('#')[0];
  host = host.split(':')[0].trim();

  const knownRelays: Record<string, string> = {
    'gmail.com': 'smtp.gmail.com',
    'www.gmail.com': 'smtp.gmail.com',
    'mail.google.com': 'smtp.gmail.com',
    'google.com': 'smtp.gmail.com',
    'googlemail.com': 'smtp.gmail.com',
    'outlook.com': 'smtp-mail.outlook.com',
    'hotmail.com': 'smtp-mail.outlook.com',
    'live.com': 'smtp-mail.outlook.com',
    'office365.com': 'smtp.office365.com',
    'yahoo.com': 'smtp.mail.yahoo.com',
    'mail.yahoo.com': 'smtp.mail.yahoo.com',
    'yahoo.in': 'smtp.mail.yahoo.com',
    'zoho.com': 'smtp.zoho.com',
    'zoho.in': 'smtp.zoho.in',
  };

  return knownRelays[host] || host;
}

function isSmtpConfigured(): boolean {
  return Boolean(
    cleanEnvValue(process.env.SMTP_HOST) &&
      cleanEnvValue(process.env.SMTP_USER) &&
      cleanEnvValue(process.env.SMTP_PASS),
  );
}

// Per-user simple in-memory rate limit (20 emails/hour)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(uid);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(uid, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (bucket.count >= 20) return false;
  bucket.count += 1;
  return true;
}

async function verifyFirebaseBearerToken(req: Request): Promise<{ uid: string; email?: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096 || !firebaseApiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  // Check whether SMTP credentials are present without leaking values
  app.get('/api/alerts/email-status', async (req: Request, res: Response) => {
    const verified = await verifyFirebaseBearerToken(req);
    if (!verified) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.json({ configured: isSmtpConfigured() });
  });

  // Send real out-of-stock email alert
  app.post('/api/alerts/out-of-stock-email', async (req: Request, res: Response) => {
    const verified = await verifyFirebaseBearerToken(req);
    if (!verified) {
      res.status(401).json({ sent: false, error: 'Authentication required.' });
      return;
    }

    if (!checkRateLimit(verified.uid)) {
      res.status(429).json({
        sent: false,
        configured: isSmtpConfigured(),
        error: 'Rate limit reached. Please wait before sending more alert emails.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const defaultRecipient = cleanEnvValue(process.env.ALERT_EMAIL_TO) || 'kaushiksarank@gmail.com';
    const recipient =
      typeof body.to === 'string' && body.to.trim() ? body.to.trim() : defaultRecipient;
    const isTest = Boolean(body.isTest);
    const itemName = typeof body.itemName === 'string' ? body.itemName.trim().slice(0, 120) : '';
    const sku = typeof body.sku === 'string' ? body.sku.trim().slice(0, 40) : '';
    const shopName = typeof body.shopName === 'string' ? body.shopName.trim().slice(0, 100) : 'StockSense Shop';
    const supplier = typeof body.supplier === 'string' ? body.supplier.trim().slice(0, 120) : '';
    const threshold = Number.isFinite(Number(body.threshold)) ? Math.max(0, Math.round(Number(body.threshold))) : 0;
    const currentQty = Number.isFinite(Number(body.currentQty))
      ? Math.max(0, Math.round(Number(body.currentQty)))
      : 0;
    const suggestedQty = Number.isFinite(Number(body.suggestedQty))
      ? Math.max(1, Math.round(Number(body.suggestedQty)))
      : Math.max(10, threshold * 2);

    if (!isValidEmail(recipient)) {
      res.status(400).json({ sent: false, configured: isSmtpConfigured(), error: 'Valid recipient email is required.' });
      return;
    }
    if (!isTest && (!itemName || !sku)) {
      res.status(400).json({ sent: false, configured: isSmtpConfigured(), error: 'Product name and SKU are required.' });
      return;
    }

    if (!isSmtpConfigured()) {
      res.json({
        sent: false,
        configured: false,
        message: 'SMTP secrets (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured yet on the server.',
      });
      return;
    }

    const host = normalizeSmtpHost(process.env.SMTP_HOST || '');
    const isGmail = host === 'smtp.gmail.com';
    const rawPort = Number(cleanEnvValue(process.env.SMTP_PORT));
    const port = Number.isFinite(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 465;
    const user = cleanEnvValue(process.env.SMTP_USER);
    const cleanedPass = cleanEnvValue(process.env.SMTP_PASS);
    // Remove spaces commonly copied with 16-character Gmail App Passwords
    const pass = isGmail ? cleanedPass.replace(/\s+/g, '') : cleanedPass;

    try {
      if (!host || /\s/.test(host) || !host.includes('.')) {
        res.status(400).json({
          sent: false,
          configured: true,
          errorCode: 'ENOTFOUND',
          error:
            'SMTP_HOST must be a mail server hostname like "smtp.gmail.com" (without https://).',
        });
        return;
      }

      if (isGmail && !isValidEmail(user)) {
        res.status(400).json({
          sent: false,
          configured: true,
          errorCode: 'EAUTH',
          error:
            'SMTP_USER must be your full Gmail address (for example, yourname@gmail.com).',
        });
        return;
      }

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      const fromAddr = cleanEnvValue(process.env.SMTP_FROM) || user;
      const safeShop = escapeHtml(shopName);
      const displayItem = isTest ? 'Automatic Email Alerts Active' : itemName;
      const safeItem = escapeHtml(displayItem);
      const safeSku = escapeHtml(isTest ? 'TEST-EMAIL' : sku);
      const safeSupplier = supplier ? escapeHtml(supplier) : 'Not assigned';
      const nowDisplay = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      const nowStr = escapeHtml(nowDisplay);

      const isOut = !isTest && currentQty <= 0;
      const badgeLabel = isTest ? 'Test Alert' : isOut ? 'Out of Stock Alert' : 'Low Stock Alert';
      const badgeColor = isTest ? '#10B981' : isOut ? '#EF4444' : '#F59E0B';
      const qtyColor = isTest ? '#34D399' : isOut ? '#F87171' : '#FBBF24';

      const subject = isTest
        ? `[TEST] StockSense Email Alerts Connected — ${shopName}`
        : isOut
          ? `[OUT OF STOCK] ${itemName} (${sku}) — ${shopName}`
          : `[LOW STOCK] ${itemName} (${currentQty} left) — ${shopName}`;

      const text = isTest
        ? [
            `TEST EMAIL — ${shopName}`,
            '',
            'Your StockSense automatic email alerts are working properly.',
            'You will receive emails whenever products drop to or below their reorder threshold or reach 0 stock.',
            `Sent At (IST): ${nowDisplay}`,
          ].join('\n')
        : [
            `${badgeLabel.toUpperCase()} — ${shopName}`,
            '',
            `Product: ${itemName}`,
            `SKU: ${sku}`,
            `Current Stock: ${currentQty} units`,
            `Reorder Threshold: ${threshold} units`,
            `Supplier: ${supplier || 'Not assigned'}`,
            `Suggested Restock Order: +${suggestedQty} units`,
            `Detected At (IST): ${nowDisplay}`,
            '',
            'Please reorder this item soon to avoid lost sales.',
          ].join('\n');

      const summaryHtml = isTest
        ? `Your automatic email alerts for <strong>${safeShop}</strong> are connected. You will automatically receive an email whenever an item drops to or below its reorder threshold or hits 0 stock.`
        : isOut
          ? `This item has reached <strong style="color:${qtyColor};">0 units</strong> in <strong>${safeShop}</strong> and needs immediate restocking.`
          : `This item is running low at <strong style="color:${qtyColor};">${currentQty} units</strong> in <strong>${safeShop}</strong> (reorder threshold: ${threshold} units).`;

      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#090D14; color:#F3F4F6; padding:24px;">
          <div style="max-width:560px; margin:0 auto; background:#0F1520; border:1px solid #1F2937; border-radius:12px; padding:24px;">
            <p style="margin:0 0 8px; color:${badgeColor}; font-size:12px; font-weight:600; letter-spacing:0.04em; text-transform:uppercase;">${badgeLabel}</p>
            <h1 style="margin:0 0 12px; font-size:20px; color:#FFFFFF;">${safeItem}</h1>
            <p style="margin:0 0 20px; font-size:14px; color:#9CA3AF; line-height:1.5;">${summaryHtml}</p>
            <table style="width:100%; border-collapse:collapse; font-size:13px; color:#E5E7EB;">
              <tr><td style="padding:8px 0; border-bottom:1px solid #1F2937; color:#9CA3AF;">SKU</td><td style="padding:8px 0; border-bottom:1px solid #1F2937; text-align:right; font-family:monospace;">${safeSku}</td></tr>
              ${
                isTest
                  ? ''
                  : `<tr><td style="padding:8px 0; border-bottom:1px solid #1F2937; color:#9CA3AF;">Current Stock</td><td style="padding:8px 0; border-bottom:1px solid #1F2937; text-align:right; color:${qtyColor}; font-weight:600;">${currentQty} units</td></tr>
                     <tr><td style="padding:8px 0; border-bottom:1px solid #1F2937; color:#9CA3AF;">Reorder Threshold</td><td style="padding:8px 0; border-bottom:1px solid #1F2937; text-align:right;">${threshold} units</td></tr>
                     <tr><td style="padding:8px 0; border-bottom:1px solid #1F2937; color:#9CA3AF;">Supplier</td><td style="padding:8px 0; border-bottom:1px solid #1F2937; text-align:right;">${safeSupplier}</td></tr>
                     <tr><td style="padding:8px 0; border-bottom:1px solid #1F2937; color:#9CA3AF;">Suggested Reorder Qty</td><td style="padding:8px 0; border-bottom:1px solid #1F2937; text-align:right; color:#10B981; font-weight:600;">+${suggestedQty} units</td></tr>`
              }
              <tr><td style="padding:8px 0; color:#9CA3AF;">Time (IST)</td><td style="padding:8px 0; text-align:right;">${nowStr}</td></tr>
            </table>
            <p style="margin:20px 0 0; font-size:12px; color:#6B7280;">Sent automatically by StockSense Inventory Management.</p>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: fromAddr,
        to: recipient,
        subject,
        text,
        html,
      });

      res.json({ sent: true, configured: true });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      const code = (error as { code?: string; responseCode?: number })?.code || '';
      const responseCode = (error as { responseCode?: number })?.responseCode;
      let errorCode = code || 'SMTP_ERROR';
      let statusCode = 502;
      let friendly =
        'SMTP server rejected the email. Check your SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS settings.';

      if (code === 'ENOTFOUND' || errMsg.includes('ENOTFOUND')) {
        errorCode = 'ENOTFOUND';
        statusCode = 400;
        friendly =
          'SMTP hostname could not be found. Set SMTP_HOST to "smtp.gmail.com" (without https://).';
        console.warn('SMTP host lookup failed:', errorCode);
      } else if (
        code === 'EAUTH' ||
        responseCode === 535 ||
        errMsg.includes('Invalid login') ||
        errMsg.includes('535')
      ) {
        errorCode = 'EAUTH';
        statusCode = 400;
        if (isGmail) {
          friendly =
            pass.length !== 16
              ? 'Gmail rejected login (535). SMTP_PASS must be a 16-character Gmail App Password — not your regular Gmail password. Enable 2-Step Verification and generate one in Google Account → Security → App passwords.'
              : 'Gmail rejected login (535). Verify SMTP_USER matches the exact Gmail account that created this 16-character App Password, or generate a new App Password in Google Account → Security → App passwords.';
        } else {
          friendly =
            'SMTP login failed (535). Verify your SMTP_USER and SMTP_PASS credentials (or app password) in server secrets.';
        }
        console.warn('SMTP authentication rejected:', errorCode, responseCode ?? '');
      } else if (
        code === 'ECONNECTION' ||
        code === 'ETIMEDOUT' ||
        code === 'ESOCKET' ||
        errMsg.includes('TIMEDOUT')
      ) {
        errorCode = 'ECONNECTION';
        statusCode = 502;
        friendly =
          'Could not connect to the SMTP server. Verify SMTP_HOST and SMTP_PORT (use 465 or 587 for Gmail).';
        console.warn('SMTP connection issue:', errorCode);
      } else {
        console.error('Out-of-stock email send failed:', errMsg);
      }

      res.status(statusCode).json({
        sent: false,
        configured: true,
        errorCode,
        error: friendly,
      });
    }
  });

  if (!IS_PROD) {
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
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StockSense server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StockSense server:', err);
  process.exit(1);
});
