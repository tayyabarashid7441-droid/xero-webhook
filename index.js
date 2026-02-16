// index.js
const express = require('express');
const crypto = require('crypto');
const fetch = require('node-fetch');

const app = express();

// Capture raw body for HMAC verification
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

// Your Xero webhook key
const WEBHOOK_KEY = "2VH6zR51ml3AIn0o8z8jqLUnvouZzgrspbAMWsZI4NcGdSZptJd+julbDMLviyNXCrrYuv7Pj5wkAR+gIT5ewA==";

// Your n8n webhook URL
const N8N_WEBHOOK_URL = "https://n8n.srv976667.hstgr.cloud/webhook/3d3ee496-358e-4600-be57-bb09193c7e75";

app.post('/axeo-webhook', async (req, res) => {
  const signature = req.headers['x-xero-signature'];

  // 1️⃣ Handle Xero handshake (no signature)
  if (!signature) {
    console.log('🤝 Handshake received');
    return res.status(200).send('OK'); // Must return 200 for Xero
  }

  // 2️⃣ Verify signature
  const expectedSignature = crypto
    .createHmac('sha256', WEBHOOK_KEY)
    .update(req.rawBody)
    .digest('base64');

  if (signature !== expectedSignature) {
    console.log('❌ Invalid signature:', signature);
    return res.status(401).send('Invalid signature');
  }

  console.log('✅ Valid signature received');

  // 3️⃣ Forward event to n8n
  try {
    await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    console.log('📤 Forwarded event to n8n');
  } catch (err) {
    console.error('❌ Forward to n8n failed:', err);
  }

  res.status(200).send('OK');
});

app.listen(3000, () => {
  console.log('🚀 Node server running on port 3000');
});
