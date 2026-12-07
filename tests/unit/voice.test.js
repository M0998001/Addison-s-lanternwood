const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');
const G = load();
const V = (name, lang = 'en-US', extra = {}) => ({ name, lang, voiceURI: extra.uri || name, localService: extra.local !== false });

test('the most natural English voice wins; novelty and non-English voices are never picked', () => {
  const voices = [V('Fred'), V('Zarvox'), V('Samantha'), V('Thomas', 'fr-FR'), V('Ava (Premium)', 'en-US', { uri: 'com.apple.voice.premium.en-US.Ava' }), V('Daniel', 'en-GB'), V('Zoe (Enhanced)', 'en-US', { uri: 'com.apple.voice.enhanced.en-US.Zoe' })];
  const r = G.rankVoices(voices).map(v => v.name);
  assert.deepStrictEqual(r.slice(0, 3), ['Ava (Premium)', 'Zoe (Enhanced)', 'Samantha']);
  assert.ok(!r.includes('Fred') && !r.includes('Zarvox') && !r.includes('Thomas'));
  assert.strictEqual(G.voiceQuality(voices[4]), 'premium');
});

test('online-only voices are skipped when offline', () => {
  const voices = [V('Microsoft Aria Online (Natural) - English (United States)', 'en-US', { local: false }), V('Samantha')];
  assert.strictEqual(G.rankVoices(voices, true)[0].name.startsWith('Microsoft Aria'), true);
  assert.deepStrictEqual(G.rankVoices(voices, false).map(v => v.name), ['Samantha']);
});
