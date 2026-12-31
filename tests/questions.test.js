const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const questions = fs.readFileSync(path.join(root, 'questions.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const context = vm.createContext({});
const banks = vm.runInContext(`${questions}\n;({words, undercoverPairs, truths, dares, passTopics, fortunes, neverHave, kingCommands})`, context);
const adultExtras = vm.runInContext('({smallPenalties, waterTips})', context);
const draw = vm.runInContext('drawQuestion', context);

test('adult content avoids toasting, forced drinking and speed drinking', () => {
  const banned = ['乾杯', '灌酒', '一口氣', '喝光', '喝完', '整杯', '比賽', '拚酒', '拼酒', '最快', '誰先喝', '續杯', '喝醉'];
  const adultText = [...banks.neverHave, ...banks.kingCommands, ...adultExtras.smallPenalties, ...adultExtras.waterTips, html].join('\n');
  for (const phrase of banned) assert.ok(!adultText.includes(phrase), `found banned phrase: ${phrase}`);
});

test('king commands use only known placeholders and always target a numbered player', () => {
  for (const command of banks.kingCommands) {
    assert.ok(command.includes('{a}'), command);
    assert.deepEqual(command.match(/\{[^}]*\}/g).filter(token => !['{a}', '{b}', '{penalty}'].includes(token)), [], command);
  }
});

test('never-have-I-ever prompts omit the shared prefix', () => {
  for (const prompt of banks.neverHave) assert.ok(!prompt.startsWith('我從來沒有'), prompt);
});

test('water reminders all ask players to drink some water', () => {
  assert.ok(adultExtras.waterTips.length >= 3);
  for (const tip of adultExtras.waterTips) assert.ok(tip.includes('喝點水'), tip);
});

for (const [name, items] of Object.entries(banks)) {
  test(`${name} contains more than 100 distinct entries`, () => {
    assert.ok(items.length > 100, `${name} has only ${items.length} entries`);
    const keys = items.map(item => {
      if (Array.isArray(item)) {
        assert.equal(item.length, 2);
        assert.ok(item.every(word => typeof word === 'string' && word.trim()));
        assert.notEqual(item[0], item[1]);
        return [...item].sort().join('｜');
      }
      assert.ok(typeof item === 'string' && item.trim());
      return item.trim();
    });
    assert.equal(new Set(keys).size, items.length);
  });

  test(`${name} draws every entry before repeating`, () => {
    const first = Array.from({length: items.length}, () => draw(items));
    assert.equal(new Set(first).size, items.length);
    const next = draw(items);
    assert.notEqual(next, first.at(-1), 'a new cycle should not immediately repeat');
    const second = [next, ...Array.from({length: items.length - 1}, () => draw(items))];
    assert.equal(new Set(second).size, items.length);
  });
}
