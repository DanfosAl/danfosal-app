const functions = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const express = require('express');

admin.initializeApp();
const db = admin.firestore();
const app = express();
app.use(express.json());

// Instagram Webhook Verification
app.get('/webhook', (req, res) => {
  const VERIFY_TOKEN = 'your_custom_verify_token'; // Replace with the one used in Meta dashboard
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token && mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('✅ Webhook verified');
    return res.status(200).send(challenge);
  } else {
    console.warn('❌ Webhook verification failed');
    return res.sendStatus(403);
  }
});

// Instagram Webhook Event Handler
app.post('/webhook', async (req, res) => {
  try {
    const entries = req.body.entry;

    for (const entry of entries) {
      const changes = entry.changes || [];

      for (const change of changes) {
        const { field, value } = change;

        if (field === 'conversations') {
          const message = value?.messages?.[0]?.text?.trim() || '';
          const senderName = value?.participants?.[0]?.name || 'Unknown';

          if (message === '/.') {
            console.log(`📥 Command received from: ${senderName}`);

            await db.collection('onlineOrders').add({
              clientName: senderName,
              telephone: '',
              address: '',
              status: 'Ordered',
              price: '0',
              createdAt: new Date(),
              items: [
                {
                  name: 'Manual entry',
                  quantity: 1
                }
              ]
            });
          }
        }
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error('❌ Webhook error:', error);
    res.sendStatus(500);
  }
});


// =================================================================
// **NEW ENDPOINT FOR YOUR INTELLIGENT CHATBOT**
// This is the "hook" your new chatbot will send structured lead data to.
// =================================================================
app.post('/api/new-lead', async (req, res) => {
  try {
    const leadData = req.body;

    // Basic validation to make sure we have the data we need
    if (!leadData || !leadData.contact || !leadData.product) {
      console.warn('⚠️ Received incomplete lead data from chatbot:', leadData);
      return res.status(400).send('Incomplete lead data');
    }

    console.log('✅ Received new lead from chatbot:', leadData);

    // Create a new order in your Firestore database from the chatbot's data
    await db.collection('onlineOrders').add({
      clientName: leadData.name || 'Unknown',
      telephone: leadData.contact,
      address: '', // Address can be filled in later by a human agent
      status: 'New Lead', // Set a specific status for chatbot leads
      price: '0', // Price can be confirmed by a human agent
      createdAt: new Date(),
      items: [
        {
          name: leadData.product,
          quantity: 1
        }
      ]
    });

    return res.status(201).send('Lead created successfully');

  } catch (error) {
    console.error('❌ Error creating new lead from chatbot:', error);
    return res.sendStatus(500);
  }
});


// =================================================================
// Website orders (owner, 2 Dec 2026): POST /website-order. WooCommerce on danfosal.com sends every
// order here the moment it is placed or changes (WooCommerce › Settings › Advanced › Webhooks:
// "Order created" and "Order updated", signed with a shared secret). website-order.js makes it the
// online order - every detail filled in, items taken from stock - and follows cancellations. The
// shop PC's morning website sync uses the same module and catches anything this missed.
// It lives on this already-public function because the Firebase account may not make a NEW
// function public, nor grant Secret Manager access; so the secret is a function setting,
// WOO_WEBHOOK_SECRET, read from functions/.env.danfosal-app at deploy (git-ignored, never in the
// app) - owner's choice, 2 Dec 2026.
// Deploy: firebase deploy --only functions:instagramWebhook
// =================================================================
const logger = require('firebase-functions/logger');
const { FieldValue } = require('firebase-admin/firestore');
const websiteOrder = require('./website-order');

app.post('/website-order', async (req, res) => {
  const raw = req.rawBody || Buffer.from('');
  const signature = req.get('X-WC-Webhook-Signature') || '';
  // WooCommerce's ping when a webhook is saved: an unsigned "webhook_id=<n>". Nothing to do.
  if (!signature && /^webhook_id=\d+$/.test(raw.toString('utf8').trim())) return res.status(200).send('ok');
  if (!websiteOrder.verifyWooSignature(raw, signature, process.env.WOO_WEBHOOK_SECRET || '')) {
    logger.warn('website order: bad signature');
    return res.status(401).send('bad signature');
  }
  const topic = req.get('X-WC-Webhook-Topic') || '';
  if (!/^order\.(created|updated)$/.test(topic)) return res.status(200).send('ignored');
  let order;
  try { order = JSON.parse(raw.toString('utf8')); } catch { return res.status(400).send('bad json'); }
  if (!order || !order.id) return res.status(200).send('ignored');
  try {
    const [productsSnap, linksSnap] = await Promise.all([db.collection('products').get(), db.collection('websiteSync').doc('links').get()]);
    const products = productsSnap.docs.map(d => ({ _id: d.id, ...d.data() }));
    const w = websiteOrder.fromWoo(order, (linksSnap.exists && linksSnap.data().byWooId) || {});
    const plan = await websiteOrder.applyWebOrder(db, FieldValue, w, { products, by: 'webhook', maxAgeDays: websiteOrder.NEW_ORDER_DAYS });
    // No customer details in the log: the order number, what happened, stock lines moved.
    logger.info('website order', { number: w.number, topic, kind: plan.kind, why: plan.why || null, stockLines: (plan.stock || []).length });
    return res.status(200).json({ ok: true, kind: plan.kind });
  } catch (error) {
    logger.error('website order failed', { number: order.number || order.id, error: String(error && error.message || error) });
    return res.status(500).send('error');
  }
});


// Deploy the Express app as a single Firebase Function
exports.instagramWebhook = functions.onRequest({
  region: 'us-central1',
  cpu: 1,
  memory: '256MiB',
}, app);
