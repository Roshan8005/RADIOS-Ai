import type { ImageAdjustments } from '../types/radiology';

export interface LoadedSourceImage {
  dataUrl: string;
  width: number;
  height: number;
  sourceLabel: string;
}

const MAX_DIMENSION = 1400;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode the selected scan image.'));
    img.src = src;
  });
}

export async function loadImageFromFile(file: File): Promise<LoadedSourceImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    return normalizeToCanvasDataUrl(img, file.name || 'Captured Film');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function loadImageFromUrl(
  url: string,
  sourceLabel: string
): Promise<LoadedSourceImage> {
  const img = await loadImageElement(url);
  return normalizeToCanvasDataUrl(img, sourceLabel);
}

function normalizeToCanvasDataUrl(
  img: HTMLImageElement,
  sourceLabel: string
): LoadedSourceImage {
  let { naturalWidth: width, naturalHeight: height } = img;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    width,
    height,
    sourceLabel,
  };
}

/**
 * Tile-based CLAHE (Contrast Limited Adaptive Histogram Equalization)
 * operating on an 8-bit luminance buffer with bilinear interpolation between tiles.
 */
function applyClaheLuminance(
  lum: Uint8Array,
  width: number,
  height: number,
  gridSize = 8,
  clipFactor = 2.4
): Uint8Array {
  const numBins = 256;
  const tilesX = Math.max(2, Math.min(gridSize, Math.floor(width / 32)));
  const tilesY = Math.max(2, Math.min(gridSize, Math.floor(height / 32)));
  const tileW = width / tilesX;
  const tileH = height / tilesY;

  const luts: Uint8Array[] = new Array(tilesX * tilesY);

  for (let ty = 0; ty < tilesY; ty++) {
    const yStart = Math.floor(ty * tileH);
    const yEnd = ty === tilesY - 1 ? height : Math.floor((ty + 1) * tileH);

    for (let tx = 0; tx < tilesX; tx++) {
      const xStart = Math.floor(tx * tileW);
      const xEnd = tx === tilesX - 1 ? width : Math.floor((tx + 1) * tileW);

      const hist = new Uint32Array(numBins);
      let count = 0;
      for (let y = yStart; y < yEnd; y++) {
        const rowOffset = y * width;
        for (let x = xStart; x < xEnd; x++) {
          hist[lum[rowOffset + x]]++;
          count++;
        }
      }

      const clipLimit = Math.max(1, Math.floor((count / numBins) * clipFactor));
      let excess = 0;
      for (let i = 0; i < numBins; i++) {
        if (hist[i] > clipLimit) {
          excess += hist[i] - clipLimit;
          hist[i] = clipLimit;
        }
      }

      const avgInc = Math.floor(excess / numBins);
      let remainder = excess - avgInc * numBins;
      for (let i = 0; i < numBins; i++) {
        hist[i] += avgInc;
        if (remainder > 0) {
          hist[i]++;
          remainder--;
        }
      }

      const lut = new Uint8Array(numBins);
      let cdf = 0;
      const scale = count > 0 ? 255 / count : 0;
      for (let i = 0; i < numBins; i++) {
        cdf += hist[i];
        lut[i] = Math.min(255, Math.round(cdf * scale));
      }
      luts[ty * tilesX + tx] = lut;
    }
  }

  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const fy = (y + 0.5) / tileH - 0.5;
    const ty0 = Math.max(0, Math.min(tilesY - 1, Math.floor(fy)));
    const ty1 = Math.max(0, Math.min(tilesY - 1, ty0 + 1));
    const wy = Math.max(0, Math.min(1, fy - ty0));
    const rowOffset = y * width;

    for (let x = 0; x < width; x++) {
      const fx = (x + 0.5) / tileW - 0.5;
      const tx0 = Math.max(0, Math.min(tilesX - 1, Math.floor(fx)));
      const tx1 = Math.max(0, Math.min(tilesX - 1, tx0 + 1));
      const wx = Math.max(0, Math.min(1, fx - tx0));

      const v = lum[rowOffset + x];
      const c00 = luts[ty0 * tilesX + tx0][v];
      const c10 = luts[ty0 * tilesX + tx1][v];
      const c01 = luts[ty1 * tilesX + tx0][v];
      const c11 = luts[ty1 * tilesX + tx1][v];

      const top = c00 + (c10 - c00) * wx;
      const bottom = c01 + (c11 - c01) * wx;
      out[rowOffset + x] = Math.min(255, Math.max(0, Math.round(top + (bottom - top) * wy)));
    }
  }

  return out;
}

export async function processMedicalScanImage(
  sourceDataUrl: string,
  adjustments: ImageAdjustments
): Promise<string> {
  if (!adjustments.grayscale && !adjustments.contrastBoost && !adjustments.invert) {
    return sourceDataUrl;
  }

  const img = await loadImageElement(sourceDataUrl);
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return sourceDataUrl;
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const totalPixels = width * height;

  const lum = new Uint8Array(totalPixels);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    lum[p] = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }

  const enhancedLum = adjustments.contrastBoost
    ? applyClaheLuminance(lum, width, height, 8, 2.3)
    : lum;

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (adjustments.grayscale) {
      const v = enhancedLum[p];
      r = v;
      g = v;
      b = v;
    } else if (adjustments.contrastBoost) {
      const origL = lum[p];
      const newL = enhancedLum[p];
      if (origL > 0) {
        const ratio = newL / origL;
        r = Math.min(255, Math.round(r * ratio));
        g = Math.min(255, Math.round(g * ratio));
        b = Math.min(255, Math.round(b * ratio));
      } else {
        r = newL;
        g = newL;
        b = newL;
      }
    }

    if (adjustments.invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.92);
}
