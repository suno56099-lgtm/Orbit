import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function readCmapCodepoints(path: string): Set<number> {
  const data = fs.readFileSync(path);
  const numTables = data.readUInt16BE(4);
  let cmapOffset = -1;
  for (let i = 0; i < numTables; i++) {
    const recOff = 12 + i * 16;
    const tag = data.toString('ascii', recOff, recOff + 4);
    if (tag === 'cmap') {
      cmapOffset = data.readUInt32BE(recOff + 8);
      break;
    }
  }
  if (cmapOffset === -1) return new Set();

  const numSubtables = data.readUInt16BE(cmapOffset + 2);
  const cps = new Set<number>();

  for (let i = 0; i < numSubtables; i++) {
    const subOff = data.readUInt32BE(cmapOffset + 4 + i * 8 + 4);
    const absOff = cmapOffset + subOff;
    const fmt = data.readUInt16BE(absOff);

    if (fmt === 4) {
      const segCount = data.readUInt16BE(absOff + 6) / 2;
      const endStart = absOff + 14;
      const startStart = endStart + segCount * 2 + 2;
      for (let s = 0; s < segCount; s++) {
        const endCode = data.readUInt16BE(endStart + s * 2);
        const startCode = data.readUInt16BE(startStart + s * 2);
        if (startCode !== 0xffff) {
          for (let cp = startCode; cp <= Math.min(endCode, 0x0700); cp++) {
            cps.add(cp);
          }
        }
      }
    } else if (fmt === 12) {
      const nGroups = data.readUInt32BE(absOff + 12);
      for (let g = 0; g < nGroups; g++) {
        const gOff = absOff + 16 + g * 12;
        const startCode = data.readUInt32BE(gOff);
        const endCode = data.readUInt32BE(gOff + 4);
        for (let cp = startCode; cp <= Math.min(endCode, 0x0700); cp++) {
          cps.add(cp);
        }
      }
    }
  }
  return cps;
}

test('full unsubsetted IBM Plex Sans Arabic TTFs support Arabic (0x0600..0x06FF) and Latin', () => {
  const weights = ['Regular', 'Medium', 'SemiBold', 'Bold'];
  for (const w of weights) {
    const path = `public/fonts/IBMPlexSansArabic-${w}.ttf`;
    assert.ok(fs.existsSync(path), `Missing ${path}`);
    const cps = readCmapCodepoints(path);
    const hasArabic = Array.from(cps).some((cp) => cp >= 0x0600 && cp <= 0x06ff);
    const hasLatin = Array.from(cps).some((cp) => cp >= 0x0041 && cp <= 0x005a);
    assert.equal(hasArabic, true, `${path} missing Arabic cmap glyphs`);
    assert.equal(hasLatin, true, `${path} missing Latin cmap glyphs`);
  }
});

test('IBM Plex Mono TTF exists and index.css binds all font weights locally', () => {
  const monoPath = 'public/fonts/IBMPlexMono-Regular.ttf';
  assert.ok(fs.existsSync(monoPath));
  const cps = readCmapCodepoints(monoPath);
  const hasDigits = cps.has(0x0030) && cps.has(0x0039);
  assert.equal(hasDigits, true);

  const css = fs.readFileSync('src/index.css', 'utf8');
  assert.match(css, /IBMPlexSansArabic-Regular\.ttf/);
  assert.match(css, /IBMPlexSansArabic-Medium\.ttf/);
  assert.match(css, /IBMPlexSansArabic-SemiBold\.ttf/);
  assert.match(css, /IBMPlexSansArabic-Bold\.ttf/);
  assert.match(css, /IBMPlexMono-Regular\.ttf/);
});
