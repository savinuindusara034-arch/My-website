import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules enforces rules_version 2 and default-deny catch-all', () => {
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has an explicit match block in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore);
  for (const path of paths) {
    const collectionName = path.split('/')[1];
    assert.ok(
      rules.includes(`match /${collectionName}/`),
      `Missing match block for collection ${collectionName}`
    );
  }
});

test('admin checks require verified email and protect PII collections', () => {
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /match \/adminAllowlist\/\{adminId\}[\s\S]*allow list:\s*if isAdmin\(\);/);
  assert.match(rules, /match \/newsletterSubscribers\/\{subscriberId\}[\s\S]*allow list:\s*if isAdmin\(\);/);
});

test('all write operations validate schema helpers and server timestamps', () => {
  assert.match(rules, /isValidProduct\(incoming\(\), productId\)/);
  assert.match(rules, /isValidCategory\(incoming\(\), categoryId\)/);
  assert.match(rules, /isValidSiteSettings\(incoming\(\), settingId\)/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
});
