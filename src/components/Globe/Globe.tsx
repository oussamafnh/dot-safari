import { useEffect, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import places from '../../data/places.json';
import type { Place } from '../../types/place';
import { buildDots } from './dots';
import './Globe.css';

type Props = {
  autoRotate: boolean;
  onSelect: (place: Place) => void;
};

const START_LON = 10;
const START_LAT = 30;
const SPEED = 0.0016;
const INTRO_SPIN = 0.09;
const INTRO_DECAY = 0.975;
const INTRO_TOTAL = INTRO_SPIN / (1 - INTRO_DECAY);
const CAM_Z = 4;
const CANVAS_RATIO = 1.12;
const FOV = (2 * Math.atan(Math.tan(Math.asin(1 / CAM_Z)) * CANVAS_RATIO) * 180) / Math.PI;

const cssColor = (name: string) =>
  new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());

function circleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.beginPath();
  ctx.arc(32, 32, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  return new CanvasTexture(c);
}

export default function Globe({ autoRotate, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const autoRef = useRef(autoRotate);
  onSelectRef.current = onSelect;
  autoRef.current = autoRotate;

  useEffect(() => {
    const el = host.current!;
    let disposed = false;
    let raf = 0;

    const bg = cssColor('--bg');
    const accent = cssColor('--accent');
    const accent2 = cssColor('--accent-2');
    const dotColor = accent.clone().lerp(bg, 0.45);

    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 20);
    camera.position.z = CAM_Z;

    const tilt = new Group();
    const spin = new Group();
    tilt.rotation.x = ((START_LAT * Math.PI) / 180) * 0.55;
    spin.rotation.y = (-START_LON * Math.PI) / 180 - INTRO_TOTAL;
    tilt.add(spin);
    scene.add(tilt);

    const core = new Mesh(new SphereGeometry(0.992, 64, 64), new MeshBasicMaterial({ color: bg }));
    spin.add(core);

    const atmosphere = new Mesh(
      new SphereGeometry(1.05, 64, 64),
      new ShaderMaterial({
        side: BackSide,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        uniforms: { uColor: { value: accent2 } },
        vertexShader: `
          varying vec3 vN;
          void main() {
            vN = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec3 vN;
          void main() {
            float i = pow(0.62 - dot(vN, vec3(0.0, 0.0, 1.0)), 3.0);
            gl_FragColor = vec4(uColor, 1.0) * i * 0.4;
          }`,
      }),
    );
    scene.add(atmosphere);

    const texture = circleTexture();
    let dots: Points | null = null;
    let markers: Points | null = null;
    const markerPlaces: Place[] = [];
    const markerPositions: Vector3[] = [];

    buildDots().then((positions) => {
      if (disposed) return;
      const count = positions.length / 3;
      const colors = new Float32Array(positions.length);
      for (let i = 0; i < count; i++) colors.set([dotColor.r, dotColor.g, dotColor.b], i * 3);
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(positions, 3));
      geo.setAttribute('color', new BufferAttribute(colors, 3));
      dots = new Points(
        geo,
        new PointsMaterial({ size: 0.02, map: texture, vertexColors: true, alphaTest: 0.5, transparent: true }),
      );
      dots.scale.setScalar(1.002);
      spin.add(dots);

      const flat: number[] = [];
      (places as Place[]).forEach((place) => {
        const la = (place.lat * Math.PI) / 180;
        const lo = (place.lon * Math.PI) / 180;
        const tx = Math.cos(la) * Math.sin(lo);
        const ty = Math.sin(la);
        const tz = Math.cos(la) * Math.cos(lo);
        let best = 0;
        let bestDot = -2;
        for (let i = 0; i < count; i++) {
          const d = positions[i * 3] * tx + positions[i * 3 + 1] * ty + positions[i * 3 + 2] * tz;
          if (d > bestDot) {
            bestDot = d;
            best = i;
          }
        }
        const p = new Vector3(positions[best * 3], positions[best * 3 + 1], positions[best * 3 + 2]);
        flat.push(p.x, p.y, p.z);
        markerPlaces.push(place);
        markerPositions.push(p.multiplyScalar(1.004));
      });

      if (flat.length) {
        const mGeo = new BufferGeometry();
        mGeo.setAttribute('position', new BufferAttribute(new Float32Array(flat), 3));
        markers = new Points(
          mGeo,
          new PointsMaterial({ size: 0.05, map: texture, color: accent2, alphaTest: 0.5, transparent: true }),
        );
        markers.scale.setScalar(1.004);
        spin.add(markers);
      }
    });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const tmp = new Vector3();
    const pickPlace = (cx: number, cy: number) => {
      const r = renderer.domElement.getBoundingClientRect();
      let best: Place | null = null;
      let bestDist = 14;
      for (let i = 0; i < markerPlaces.length; i++) {
        tmp.copy(markerPositions[i]);
        spin.localToWorld(tmp);
        if (tmp.dot(camera.position) < 1.05) continue;
        tmp.project(camera);
        const sx = r.left + ((tmp.x + 1) / 2) * r.width;
        const sy = r.top + ((1 - tmp.y) / 2) * r.height;
        const d = Math.hypot(sx - cx, sy - cy);
        if (d < bestDist) {
          bestDist = d;
          best = markerPlaces[i];
        }
      }
      return best;
    };

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let startX = 0;
    let startY = 0;
    let velocity = 0;

    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = startX = e.clientX;
      lastY = startY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) {
        el.style.cursor = pickPlace(e.clientX, e.clientY) ? 'pointer' : 'grab';
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velocity = dx * 0.004;
      spin.rotation.y += velocity;
      tilt.rotation.x = Math.max(-0.9, Math.min(0.9, tilt.rotation.x + dy * 0.003));
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      if (e.type !== 'pointerup') return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) >= 5) return;
      const place = pickPlace(e.clientX, e.clientY);
      if (place) onSelectRef.current(place);
    };
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    let intro = INTRO_SPIN;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(50, now - last) / 16.667;
      last = now;
      if (intro > 0.0005) {
        spin.rotation.y += intro * dt;
        intro *= Math.pow(INTRO_DECAY, dt);
      }
      if (!dragging) {
        velocity *= 0.95;
        spin.rotation.y += velocity + (autoRef.current ? SPEED * dt : 0);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      [dots, markers].forEach((p) => {
        p?.geometry.dispose();
        (p?.material as PointsMaterial | undefined)?.dispose();
      });
      core.geometry.dispose();
      (core.material as MeshBasicMaterial).dispose();
      atmosphere.geometry.dispose();
      (atmosphere.material as ShaderMaterial).dispose();
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="globe" />;
}
