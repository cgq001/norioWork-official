import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../assets/platform-downloads.js', import.meta.url), 'utf8');
const { DOWNLOADS, classifyPlatform, detectPlatform } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const mac = { platform: 'MacIntel', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 };

test('Windows browsers get the x64 installer without relying on the browser brand', async () => {
  for (const brand of ['Chrome/143', 'Firefox/145', 'Edg/143']) {
    const result = await detectPlatform({ platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ' + brand });
    assert.equal(result.key, 'windows-x64');
  }
});

test('MacIntel and Intel UA text alone do not misclassify Apple Silicon', () => {
  assert.deepEqual(classifyPlatform(mac), { key: null, reason: 'mac-unknown' });
});

test('Chromium architecture hints distinguish both Mac installers', async () => {
  for (const [architecture, expected] of [['arm', 'macos-arm64'], ['arm64', 'macos-arm64'], ['x86', 'macos-x64'], ['x86_64', 'macos-x64']]) {
    const nav = { ...mac, userAgentData: { platform: 'macOS', getHighEntropyValues: async () => ({ architecture }) } };
    const result = await detectPlatform(nav, { readRenderer: () => { throw new Error('Hints should be sufficient'); } });
    assert.equal(result.key, expected);
  }
});

test('Safari/Firefox GPU fallback recognizes explicit Apple M chips and Intel Mac GPUs', async () => {
  for (const [renderer, expected] of [
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Pro, Unspecified Version)', 'macos-arm64'],
    ['Apple M2', 'macos-arm64'],
    ['Intel Iris Pro OpenGL Engine', 'macos-x64'],
    ['AMD Radeon Pro 5500M OpenGL Engine', 'macos-x64']
  ]) assert.equal((await detectPlatform(mac, { readRenderer: () => renderer })).key, expected);
});

test('Denied hints still allow local renderer fallback', async () => {
  const nav = { ...mac, userAgentData: { platform: 'macOS', getHighEntropyValues: async () => { throw new Error('Denied'); } } };
  assert.equal((await detectPlatform(nav, { readRenderer: () => 'Apple M3' })).key, 'macos-arm64');
});

test('A hanging hint API is bounded and does not block download selection', async () => {
  const nav = { ...mac, userAgentData: { platform: 'macOS', getHighEntropyValues: () => new Promise(() => {}) } };
  assert.equal((await detectPlatform(nav, { timeoutMs: 5, readRenderer: () => 'Intel UHD Graphics 630' })).key, 'macos-x64');
});

test('Privacy-reduced, unavailable or throwing renderer data leads to manual selection', async () => {
  for (const renderer of ['', 'Apple GPU', 'WebKit WebGL', 'Google SwiftShader']) {
    assert.equal((await detectPlatform(mac, { readRenderer: () => renderer })).key, null);
  }
  assert.equal((await detectPlatform(mac, { readRenderer: () => { throw new Error('Blocked'); } })).reason, 'mac-unknown');
});

test('Mobile devices, iPad desktop UA and Linux never silently get Windows or Mac installers', async () => {
  for (const nav of [
    { platform: 'Linux armv8', userAgent: 'Mozilla/5.0 (Linux; Android 15)' },
    { platform: 'iPhone', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)' },
    { ...mac, maxTouchPoints: 5 },
    { platform: 'Linux x86_64', userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' },
    { platform: '', userAgent: '' }
  ]) assert.deepEqual(await detectPlatform(nav), { key: null, reason: 'unsupported' });
});

test('Both manual areas retain all three exact supplied package links, even without JavaScript', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const [key, value] of Object.entries(DOWNLOADS)) {
    const matches = [...html.matchAll(new RegExp('data-platform-download="' + key + '" href="([^"]+)"', 'g'))];
    assert.equal(matches.length, 2);
    assert(matches.every(match => match[1] === value.url));
  }
  assert.equal((html.match(/data-auto-download/g) || []).length, 3);
  assert(!html.includes('macOS 和 Linux 安装包尚未发布'));
});
