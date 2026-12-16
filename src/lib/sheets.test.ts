import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAppsScriptText,
  DEFAULT_ACCESS_PIN,
  isValidScriptUrl,
  validateAccessPin,
} from './sheets.ts';

test('isValidScriptUrl valida URLs oficiales /exec y rechaza dominios no permitidos', () => {
  assert.equal(
    isValidScriptUrl(
      'https://script.google.com/macros/s/AKfycb_EJEMPLO_PRUEBA_1234567890/exec'
    ),
    true
  );
  assert.equal(isValidScriptUrl('http://localhost:3005/api/sheets'), false);
  assert.equal(isValidScriptUrl('https://evil.example.com/exec'), false);
});

test('classifyAppsScriptText interpreta JSON válido y HTML de login/error de Google', () => {
  const ok = classifyAppsScriptText('{"ok":true,"sheetName":"Modas Reyna","revision":3}', 200);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.ok, true);
  assert.equal(ok.body.sheetName, 'Modas Reyna');

  const loginHtml = classifyAppsScriptText(
    '<html><title>Sign in - Google Accounts</title><form action="https://accounts.google.com/ServiceLogin"></form></html>',
    200
  );
  assert.equal(loginHtml.status, 403);
  assert.equal(loginHtml.body.ok, false);
  assert.ok(String(loginHtml.body.error).includes('Cualquier usuario'));

  const scriptErr = classifyAppsScriptText(
    '<div>Exception: Cannot read properties of null</div>',
    200
  );
  assert.equal(scriptErr.status, 502);
  assert.ok(String(scriptErr.body.error).includes('Google Apps Script'));
});

test('validateAccessPin valida el PIN predeterminado 76935 y rechaza entradas inválidas', () => {
  assert.equal(DEFAULT_ACCESS_PIN, '76935');
  assert.deepEqual(validateAccessPin('76935'), { ok: true });
  assert.deepEqual(validateAccessPin(' 76935 '), { ok: true });
  assert.equal(validateAccessPin('').ok, false);
  assert.equal(validateAccessPin('12345').ok, false);
});
