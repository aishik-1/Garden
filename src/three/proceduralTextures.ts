import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface GardenTextureSet {
  grassColor: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  stoneColor: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  soilColor: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createGardenTextures(maxAnisotropy: number): GardenTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Botanical Meadow Grass Texture
  const [grassC, gCtx] = makeCanvas(256);
  gCtx.fillStyle = '#567c44';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 19341.123) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    const shade = i % 3 === 0 ? '#658d4d' : i % 3 === 1 ? '#486b37' : '#719858';
    gCtx.fillStyle = shade;
    gCtx.fillRect(px, py, 2 + (i % 3), 5 + (i % 4));
  }
  const grassColor = finalizeTexture(grassC, true, 16, 16, aniso);

  const [grassB, gbCtx] = makeCanvas(256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const px = Math.abs((Math.sin(i * 31.7) * 9123.4) % 1) * 256;
    const py = Math.abs((Math.cos(i * 17.3) * 5321.8) % 1) * 256;
    gbCtx.fillStyle = i % 2 === 0 ? '#9e9e9e' : '#646464';
    gbCtx.fillRect(px, py, 2, 4);
  }
  const grassBump = finalizeTexture(grassB, false, 16, 16, aniso);

  // 2. Warm Cedar Wood Texture
  const [woodC, wCtx] = makeCanvas(256);
  wCtx.fillStyle = '#8a5d3b';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.22) * 14;
    wCtx.fillStyle = y % 6 === 0 ? '#744b2d' : '#966844';
    wCtx.fillRect(0, y, 256, 1);
    if (y % 32 === 0) {
      wCtx.fillStyle = '#5a3820';
      wCtx.fillRect(0, y, 256, 2);
    }
    wCtx.fillStyle = 'rgba(60, 34, 18, 0.14)';
    wCtx.fillRect((128 + wave) % 256, y, 64, 1);
  }
  const woodColor = finalizeTexture(woodC, true, 2, 2, aniso);

  const [woodB, wbCtx] = makeCanvas(256);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    wbCtx.fillStyle = y % 32 === 0 ? '#404040' : y % 4 === 0 ? '#989898' : '#747474';
    wbCtx.fillRect(0, y, 256, 1);
  }
  const woodBump = finalizeTexture(woodB, false, 2, 2, aniso);

  // 3. Weathered Limestone / Flagstone Texture
  const [stoneC, sCtx] = makeCanvas(256);
  sCtx.fillStyle = '#a8a296';
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const px = Math.abs((Math.sin(i * 45.12) * 12345.6) % 1) * 256;
    const py = Math.abs((Math.cos(i * 29.87) * 67890.1) % 1) * 256;
    sCtx.fillStyle = i % 4 === 0 ? '#928c80' : i % 4 === 1 ? '#b8b2a6' : '#858875';
    sCtx.fillRect(px, py, 3 + (i % 4), 3 + (i % 3));
  }
  const stoneColor = finalizeTexture(stoneC, true, 2, 2, aniso);

  const [stoneB, sbCtx] = makeCanvas(256);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1000; i++) {
    const px = Math.abs((Math.sin(i * 19.4) * 32145.9) % 1) * 256;
    const py = Math.abs((Math.cos(i * 63.1) * 98712.3) % 1) * 256;
    sbCtx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#636363';
    sbCtx.fillRect(px, py, 4, 4);
  }
  const stoneBump = finalizeTexture(stoneB, false, 2, 2, aniso);

  // 4. Rich Garden Loam Soil
  const [soilC, soCtx] = makeCanvas(256);
  soCtx.fillStyle = '#473424';
  soCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const px = Math.abs((Math.sin(i * 51.3) * 44123.7) % 1) * 256;
    const py = Math.abs((Math.cos(i * 22.9) * 19234.2) % 1) * 256;
    soCtx.fillStyle = i % 3 === 0 ? '#3a291b' : i % 3 === 1 ? '#57412e' : '#624b35';
    soCtx.fillRect(px, py, 3, 3);
  }
  const soilColor = finalizeTexture(soilC, true, 3, 3, aniso);

  // 5. Tree Bark Texture
  const [barkC, bCtx] = makeCanvas(256);
  bCtx.fillStyle = '#523e31';
  bCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 4) {
    bCtx.fillStyle = x % 8 === 0 ? '#3e2d23' : '#644c3c';
    bCtx.fillRect(x, 0, 2, 256);
  }
  for (let i = 0; i < 300; i++) {
    const px = Math.abs((Math.sin(i * 14.2) * 12451.1) % 1) * 256;
    const py = Math.abs((Math.cos(i * 33.7) * 51234.9) % 1) * 256;
    bCtx.fillStyle = '#33241b';
    bCtx.fillRect(px, py, 3, 18);
  }
  const barkColor = finalizeTexture(barkC, true, 2, 3, aniso);

  // 6. Seamless Water Ripple Bump/Roughness Map
  const [waterC, waCtx] = makeCanvas(256);
  waCtx.fillStyle = '#808080';
  waCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const v =
        128 +
        Math.sin((x / 256) * Math.PI * 6 + Math.cos((y / 256) * Math.PI * 4)) * 28 +
        Math.cos((y / 256) * Math.PI * 8 - Math.sin((x / 256) * Math.PI * 4)) * 24;
      const c = Math.max(0, Math.min(255, Math.round(v)));
      waCtx.fillStyle = `rgb(${c},${c},${c})`;
      waCtx.fillRect(x, y, 2, 2);
    }
  }
  const waterNormal = finalizeTexture(waterC, false, 3, 3, aniso);

  // 7. Radial Soft Contact Shadow Texture
  const [shC, shCtx] = makeCanvas(128);
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(12, 20, 14, 0.52)');
  grad.addColorStop(0.55, 'rgba(12, 20, 14, 0.22)');
  grad.addColorStop(1, 'rgba(12, 20, 14, 0.0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    grassColor,
    grassBump,
    woodColor,
    woodBump,
    stoneColor,
    stoneBump,
    soilColor,
    barkColor,
    waterNormal,
    contactShadow,
    dispose: () => {
      grassColor.dispose();
      grassBump.dispose();
      woodColor.dispose();
      woodBump.dispose();
      stoneColor.dispose();
      stoneBump.dispose();
      soilColor.dispose();
      barkColor.dispose();
      waterNormal.dispose();
      contactShadow.dispose();
    },
  };
}
