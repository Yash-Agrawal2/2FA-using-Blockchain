require('dotenv').config();
const express = require('express');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');


const app = express();
app.use(express.json());


// Simple CORS allow for dev
app.use((req, res, next) => {
res.setHeader('Access-Control-Allow-Origin', '*');
res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
next();
});


// Create TOTP secret and return otpauth URL + base32 secret
app.post('/create-secret', (req, res) => {
const { username, issuer = 'My2FAApp' } = req.body;
if (!username) return res.status(400).json({ error: 'username required' });


const secret = speakeasy.generateSecret({ name: `${issuer}:${username}` });
// secret.base32 -> store this securely in your DB for Web2 fallback (optional)


qrcode.toDataURL(secret.otpauth_url, (err, dataUrl) => {
if (err) return res.status(500).json({ error: 'qrcode error' });
res.json({ secret: secret.base32, otpauth_url: secret.otpauth_url, qrcode: dataUrl });
});
});


// Helper to verify OTP locally (for demo only)
app.post('/verify-otp', (req, res) => {
const { token, secret } = req.body;
if (!token || !secret) return res.status(400).json({ error: 'token and secret required' });
const verified = speakeasy.totp.verify({ secret, encoding: 'base32', token, window: 1 });
res.json({ verified });
});


const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend started on ${PORT}`));