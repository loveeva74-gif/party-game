const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const questions = fs.readFileSync(path.join(root, 'questions.js'), 'utf8');
const context = vm.createContext({});
const banks = vm.runInContext(`${questions}\n;({words, undercoverPairs, truths, dares, passTopics, fortunes})`, context);
const draw = vm.runInContext('drawQuestion', context);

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
