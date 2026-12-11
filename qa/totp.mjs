#!/usr/bin/env node
// Prints the current 6-digit authenticator code for a demo account.
// Usage: node qa/totp.mjs            (QA agent account)
//        node qa/totp.mjs demo.admin (your demo account)
import * as OTPAuth from 'otpauth';
import { CONFIG } from '../app/js/config.js';

const username = process.argv[2] || process.env.QA_USERNAME || 'qa.agent';
const fromEnv = username === (process.env.QA_USERNAME || 'qa.agent') ? process.env.QA_TOTP_SECRET : '';
const user = CONFIG.users.find((u) => u.username === username);
const secret = fromEnv || user?.totpSecret;
if (!secret) {
  console.error(`No authenticator key for "${username}". Known accounts: ${CONFIG.users.map((u) => u.username).join(', ')}`);
  process.exit(1);
}
const totp = new OTPAuth.TOTP({ secret });
const left = 30 - (Math.floor(Date.now() / 1000) % 30);
console.log(totp.generate());
console.error(`(${username}; valid for about ${left} more seconds)`);
