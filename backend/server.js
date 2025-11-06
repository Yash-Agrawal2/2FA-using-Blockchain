// backend/server.js
import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.log("Warning: EMAIL_USER / EMAIL_PASS not set. Sending will fail.");
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

app.post('/send-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ message:'email and otp required' });
  const mail = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Your Two-Factor Auth OTP (Demo)',
    text: `Your OTP is: ${otp}. It is valid for 5 minutes (demo).`
  };
  try {
    await transporter.sendMail(mail);
    res.json({ message: `OTP sent to ${email}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'failed to send', error: err.message });
  }
});

app.listen(PORT, ()=>console.log(`OTP backend running on http://localhost:${PORT}`));
