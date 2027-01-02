import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const pngSize = (file: string) => {
  const png = readFileSync(`public/${file}`);
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

describe('app icon', () => {
  const { icons } = JSON.parse(readFileSync('public/manifest.json', 'utf8')) as {
    icons: { src: string; sizes: string; type: string; purpose?: string }[];
  };

  it('has every icon of the manifest, in the size it names', () => {
    for (const icon of icons) {
      expect(existsSync(`public/${icon.src}`), icon.src).toBe(true);
      if (icon.type === 'image/png') expect(pngSize(icon.src)).toBe(icon.sizes);
    }
    expect(icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });

  it('has the icon that an iPhone puts on the home screen', () => {
    expect(readFileSync('index.html', 'utf8')).toContain('rel="apple-touch-icon" href="/apple-touch-icon.png"');
    expect(pngSize('apple-touch-icon.png')).toBe('180x180');
  });
});
