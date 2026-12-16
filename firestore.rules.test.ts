import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match\s*\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
});

test('every blueprint collection has a hardened match block', () => {
  assert.match(rules, /match\s+\/admins\/\{uid\}/);
  assert.match(rules, /match\s+\/apps\/\{appId\}/);
  assert.match(rules, /match\s+\/versions\/\{versionId\}/);
  assert.ok(blueprint.firestore['/apps/{appId}']);
  assert.ok(blueprint.firestore['/apps/{appId}/versions/{versionId}']);
  assert.ok(blueprint.firestore['/admins/{uid}']);
});

test('rules enforce email_verified, strict download +1 increment, and key allowlisting', () => {
  assert.match(rules, /email_verified\s*==\s*true/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['downloads'\]\)/);
  assert.match(rules, /incoming\(\)\.downloads\s*==\s*existing\(\)\.downloads\s*\+\s*1/);
  assert.match(rules, /isValidApp\(incoming\(\)\)/);
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/apps\/\$\(appId\)\)/);
});
