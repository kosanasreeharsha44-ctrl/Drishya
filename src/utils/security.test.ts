import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('firestore.rules enforces global deny, zero-trust admin auth, PII isolation, and immutable audit trail', () => {
  const rulesPath = path.join(ROOT, 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  // Master gate
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // Email verification required on owner & active admin checks
  assert.match(rules, /request\.auth\.token\.email_verified == true/);

  // PII collections never permit public get/list
  for (const piiCol of ['customers', 'bookings', 'payment_records', 'payment_verifications', 'inquiries', 'creative_concepts']) {
    const matchRegex = new RegExp(`match \\/${piiCol}\\/\\{[^}]+\\}[\\s\\S]*?allow get:[^;]*isOwner\\(\\);[\\s\\S]*?allow list: if isOwner\\(\\);`);
    assert.match(rules, matchRegex, `${piiCol} must restrict get/list to verified owner`);
  }

  // Immutable status_history audit trail
  assert.match(rules, /match \/status_history\/\{historyId\}[\s\S]*allow update: if false;/);

  // Public booking create cannot self-verify payment
  assert.match(rules, /incoming\(\)\.bookingStatus == 'Pending Verification'/);
  assert.match(rules, /incoming\(\)\.paymentStatus in \['Pending Verification', 'Not Paid Yet'\]/);
});

test('firebase-blueprint.json documents all 12 core studio collections', () => {
  const blueprint = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf-8'));
  const expectedCollections = [
    '/admins/{adminId}',
    '/customers/{customerId}',
    '/services/{serviceId}',
    '/available_slots/{slotId}',
    '/slot_reservations/{reservationId}',
    '/bookings/{bookingId}',
    '/payment_records/{paymentId}',
    '/payment_verifications/{verificationId}',
    '/portfolio/{portfolioId}',
    '/portfolio_media/{mediaId}',
    '/inquiries/{inquiryId}',
    '/status_history/{historyId}',
    '/studio_config/{configId}',
  ];

  for (const colPath of expectedCollections) {
    assert.ok(blueprint.firestore[colPath], `Missing blueprint collection ${colPath}`);
  }
});

test('source code contains zero hardcoded admin passwords, PINs, or localStorage auth flags', () => {
  const contextCode = fs.readFileSync(path.join(ROOT, 'src/context/StudioContext.tsx'), 'utf-8');
  assert.doesNotMatch(contextCode, /Harsha@Drishya2026!/);
  assert.doesNotMatch(contextCode, /drishya2026/);
  assert.doesNotMatch(contextCode, /editor123/);
  assert.doesNotMatch(contextCode, /admin@drishya\.studio/);
  assert.doesNotMatch(contextCode, /team@drishya\.studio/);
  assert.doesNotMatch(contextCode, /localStorage\.setItem/);
  assert.doesNotMatch(contextCode, /BroadcastChannel/);
});
