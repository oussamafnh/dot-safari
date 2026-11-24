import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { FeatureCollection } from 'geojson';

const W = 2048;
const H = 1024;

export async function buildDots(candidates = 46000): Promise<Float32Array> {
  const topology = await import('world-atlas/land-50m.json').then((m) => m.default as unknown as Topology);
  const land = feature(topology, topology.objects.land as GeometryCollection) as unknown as FeatureCollection;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const projection = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
  const path = geoPath(projection, ctx);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  path(land as never);
  ctx.fill();
  const mask = ctx.getImageData(0, 0, W, H).data;

  const positions: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < candidates; i++) {
    const y = 1 - (i / (candidates - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    const lat = Math.asin(y);
    const lon = Math.atan2(x, z);
    const px = Math.min(W - 1, Math.max(0, Math.floor((((lon * 180) / Math.PI + 180) / 360) * W)));
    const py = Math.min(H - 1, Math.max(0, Math.floor(((90 - (lat * 180) / Math.PI) / 180) * H)));

    if (mask[(py * W + px) * 4 + 3] > 127) positions.push(x, y, z);
  }

  return new Float32Array(positions);
}
