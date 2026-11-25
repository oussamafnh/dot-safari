import { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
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
  space: boolean;
  dotOpacity: MotionValue<number>;
  focus: Place | null;
  onSelect: (place: Place) => void;
  onBlank: () => void;
};

const START_LON = 10;
const START_LAT = 30;
const SPEED = 0.0016;
const INTRO_SPIN = 0.09;
const INTRO_DECAY = 0.975;
const INTRO_TOTAL = INTRO_SPIN / (1 - INTRO_DECAY);
const SPACE_TINT = new Color('#79b0ff');
const SPACE_GLOW = new Color('#3f7dff');
const SPACE_GLASS = new Color('#a9ccff');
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

export default function Globe({ autoRotate, space, dotOpacity, focus, onSelect, onBlank }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const onBlankRef = useRef(onBlank);
  const autoRef = useRef(autoRotate);
  onSelectRef.current = onSelect;
  onBlankRef.current = onBlank;
  const dotOpacityRef = useRef(dotOpacity);
  const spaceRef = useRef(space);
  const focusRef = useRef(focus);
  autoRef.current = autoRotate;
  spaceRef.current = space;
  dotOpacityRef.current = dotOpacity;
  focusRef.current = focus;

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
        uniforms: { uColor: { value: accent2.clone() } },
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

    const glass = new Mesh(
      new SphereGeometry(1.014, 96, 96),
      new ShaderMaterial({
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        uniforms: { uColor: { value: accent.clone() }, uTime: { value: 0 }, uStrength: { value: 1 } },
        vertexShader: `
          varying vec3 vN;
          varying vec3 vP;
          void main() {
            vN = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vP = mv.xyz;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uTime;
          uniform float uStrength;
          varying vec3 vN;
          varying vec3 vP;
          void main() {
            vec3 n = normalize(vN);
            vec3 v = normalize(-vP);
            float f = 1.0 - clamp(dot(n, v), 0.0, 1.0);
            f *= 1.0 + 0.1 * sin(uTime * 0.9 + n.x * 7.0 + n.y * 5.0);
            vec3 rim = vec3(pow(f, 2.6), pow(f, 3.1), pow(f, 3.7));
            float edge = smoothstep(0.78, 1.0, f);
            vec3 l1 = normalize(vec3(-0.55, 0.65, 0.65));
            vec3 l2 = normalize(vec3(0.6, -0.5, 0.55));
            float lip = smoothstep(0.45, 0.85, f);
            float s1 = pow(max(dot(reflect(-l1, n), v), 0.0), 90.0) * lip;
            float s2 = pow(max(dot(reflect(-l2, n), v), 0.0), 120.0) * lip;
            vec3 col = uColor * (rim * 0.26 + edge * 0.16 + s1 * 0.5 + s2 * 0.2);
            
            gl_FragColor = vec4(col * uStrength, 1.0);
          }`,
      }),
    );
    scene.add(glass);

    const texture = circleTexture();
    const whiteTint = new Color('#ffffff');
    const warmGlow = accent2.clone();
    let dots: Points | null = null;
    let markers: Points | null = null;
    let picked: Points | null = null;
    let halo: Points | null = null;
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
          new PointsMaterial({ size: 0.034, map: texture, color: accent2, alphaTest: 0.5, transparent: true }),
        );
        markers.scale.setScalar(1.004);
        spin.add(markers);

        const sGeo = new BufferGeometry();
        sGeo.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
        picked = new Points(
          sGeo,
          new PointsMaterial({ size: 0.058, map: texture, color: accent2, alphaTest: 0.5, transparent: true }),
        );
        picked.scale.setScalar(1.004);
        picked.visible = false;
        picked.frustumCulled = false;
        spin.add(picked);

        halo = new Points(
          sGeo,
          new PointsMaterial({ size: 0.1, map: texture, color: accent2, opacity: 0.35, depthWrite: false, transparent: true }),
        );
        halo.scale.setScalar(1.004);
        halo.visible = false;
        halo.frustumCulled = false;
        spin.add(halo);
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

    let target = null as { y: number; x: number } | null;
    const down = (e: PointerEvent) => {
      target = null;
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
      else onBlankRef.current();
    };
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    let focused: Place | null = null;
    let intro = INTRO_SPIN;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(50, now - last) / 16.667;
      last = now;
      const wanted = focusRef.current;
      if (wanted?.id !== focused?.id) {
        if (wanted) {
          const at = markerPlaces.findIndex((m) => m.id === wanted.id);
          if (picked && halo && at >= 0) {
            focused = wanted;
            const lo = (wanted.lon * Math.PI) / 180;
            const la = (wanted.lat * Math.PI) / 180;
            const turns = Math.round((spin.rotation.y + lo) / (Math.PI * 2));
            const attr = picked.geometry.getAttribute('position') as BufferAttribute;
            attr.set([markerPositions[at].x / 1.004, markerPositions[at].y / 1.004, markerPositions[at].z / 1.004]);
            attr.needsUpdate = true;
            picked.visible = true;
            halo.visible = true;
            target = { y: -lo + turns * Math.PI * 2, x: Math.max(-0.9, Math.min(0.9, la)) };
            velocity = 0;
          }
        } else {
          focused = null;
          target = null;
          if (picked) picked.visible = false;
          if (halo) halo.visible = false;
        }
      }
      if (halo?.visible) {
        const pulse = (now % 1600) / 1600;
        const hm = halo.material as PointsMaterial;
        hm.size = 0.07 + pulse * 0.1;
        hm.opacity = 0.45 * (1 - pulse);
      }
      if (markers) {
        const mat = markers.material as PointsMaterial;
        mat.opacity += ((focusRef.current ? 0 : dotOpacityRef.current.get()) - mat.opacity) * Math.min(1, 0.1 * dt);
        mat.alphaTest = mat.opacity > 0.98 ? 0.5 : 0.02;
        markers.visible = mat.opacity > 0.02;
      }
      if (target && !dragging) {
        spin.rotation.y += (target.y - spin.rotation.y) * Math.min(1, 0.1 * dt);
        tilt.rotation.x += (target.x - tilt.rotation.x) * Math.min(1, 0.1 * dt);
        velocity = 0;
      }
      if (dots) {
        const tint = spaceRef.current ? SPACE_TINT : whiteTint;
        const dm = dots.material as PointsMaterial;
        dm.color.lerp(tint, Math.min(1, 0.06 * dt));
        dm.opacity = dotOpacityRef.current.get();
        dm.alphaTest = dm.opacity > 0.98 ? 0.5 : 0.02;
        const glow = (atmosphere.material as ShaderMaterial).uniforms.uColor.value as Color;
        glow.lerp(spaceRef.current ? SPACE_GLOW : warmGlow, Math.min(1, 0.06 * dt));
      }
      const glassMat = glass.material as ShaderMaterial;
      glassMat.uniforms.uTime.value = now * 0.001;
      const strength = glassMat.uniforms.uStrength.value as number;
      const nextStrength = strength + ((spaceRef.current ? 1 : 0) - strength) * Math.min(1, 0.06 * dt);
      glassMat.uniforms.uStrength.value = nextStrength;
      glass.visible = nextStrength > 0.01;
      (glassMat.uniforms.uColor.value as Color).lerp(spaceRef.current ? SPACE_GLASS : accent, Math.min(1, 0.06 * dt));
      if (intro > 0.0005) {
        spin.rotation.y += intro * dt;
        intro *= Math.pow(INTRO_DECAY, dt);
      }
      if (!dragging) {
        velocity *= 0.95;
        spin.rotation.y += velocity + (autoRef.current && !target ? SPEED * dt : 0);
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
      [dots, markers, picked, halo].forEach((p) => {
        p?.geometry.dispose();
        (p?.material as PointsMaterial | undefined)?.dispose();
      });
      core.geometry.dispose();
      (core.material as MeshBasicMaterial).dispose();
      glass.geometry.dispose();
      (glass.material as ShaderMaterial).dispose();
      atmosphere.geometry.dispose();
      (atmosphere.material as ShaderMaterial).dispose();
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="globe" />;
}
