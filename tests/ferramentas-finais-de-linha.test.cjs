const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const addProfessionalTools = require('../scripts/qf-tools-integration.cjs');

for (const file of ['index.html', 'admin.html']) {
  test('a integração aceita os finais de linha do Windows em ' + file, () => {
    const source = readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
    const fromLinux = addProfessionalTools(source, file);
    const fromWindows = addProfessionalTools(source.replace(/\n/g, '\r\n'), file);
    assert.equal(fromWindows, fromLinux);
  });
}
