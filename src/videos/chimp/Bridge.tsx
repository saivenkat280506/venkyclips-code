// "He Raised a Chimp Next to His Own Baby": our original short in the flat-characters-in-a-3D-toon-world style (from the planes template).
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, FPS, F, T_WON } from "./story";
import { WORDS } from "./timing";

export const CHIMP_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bridge kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  // Own composer, rendered synchronously in useFrame: the R3F <EffectComposer> wrapper mounts too late for Remotion's
  // single advance() per frame, which left every still blank on this machine.
  const { gl } = useThree();
  const post = useMemo(() => {
    gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true;
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    const sz = gl.getDrawingBufferSize(new THREE.Vector2()); c.setSize(sz.x / gl.getPixelRatio(), sz.y / gl.getPixelRatio(), false);
    c.addPass(new RenderPass(scene, camera));
    if (on.ink) c.addPass(fx.ink);
    if (on.lens && on.pre) c.addPass(new EffectPass(camera, fx.lens.pre));
    if (on.lens) c.addPass(new EffectPass(camera, fx.lens.main));
    const tail = [...(on.bloom ? [fx.bloom] : []), fx.tone, ...(on.grade ? [fx.grade] : []), ...(on.grain ? [fx.grain] : [])];
    c.addPass(new EffectPass(camera, ...tail));
    return c;
  }, [gl, scene, camera, fx, on]);
  useEffect(() => () => post.dispose(), [post]);
  useFrame(() => post.render(1 / 30), 1);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** one bold white word mid-frame (as the reference), popping in on its onset; CSS px scale with --scale */
const Caption: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  let i = -1;
  for (let k = 0; k < WORDS.length; k++) if (t >= WORDS[k][0] - 0.03) i = k; else break;
  if (i < 0) return null;
  const [w0, w1, text] = WORDS[i];
  const next = WORDS[i + 1]?.[0] ?? Infinity;
  if (t > Math.min(next, w1 + 0.6)) return null;
  const age = f - Math.round((w0 - 0.03) * FPS), pop = age < 0 ? 1 : [0.82, 1.08, 1.03, 1][Math.min(3, age)];
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 1180, width: "100%", textAlign: "center", fontFamily: "'Arial Black', 'Helvetica Neue', Arial, sans-serif",
        fontWeight: 900, fontSize: 84, color: "#ffffff", letterSpacing: 1, transform: `scale(${pop})`,
        WebkitTextStroke: "3px rgba(20,16,22,0.9)", textShadow: "0 5px 0 rgba(20,16,22,0.55), 0 0 18px rgba(0,0,0,0.35)" }}>{text}</div>
    </AbsoluteFill>
  );
};

/** the closing question as a nursery quiz card: a cream card with a gingham border and a ribbon tab, "So who won?", and two
 *  alphabet-block buttons CHIMP / BABY that press in turn. It drops in small on "won?" and grows to full size for the last 2 s;
 *  always above the caption line (top 90..~900 of 1920). */
const Question: React.FC<{ f: number }> = ({ f }) => {
  const f0 = F(T_WON) - 3;
  if (f < f0) return null;
  const a = f - f0, u = Math.min(1, a / 10), drop = u < 1 ? 1 - Math.cos(u * Math.PI * 1.25) * Math.exp(-u * 2.4) : 1;
  const grow = 0.62 + 0.38 * (1 - Math.exp(-Math.max(0, f - (TOTAL - 75)) / 8)), sc = grow * Math.min(1.05, drop);
  const sway = 1.0 * Math.sin(a * 0.08);
  const T: React.CSSProperties = { fontFamily: "'Arial Black', 'Helvetica Neue', Arial, sans-serif", fontWeight: 900, WebkitTextStroke: "3px #241726", lineHeight: 1.0, textAlign: "center" };
  const press = (k: number) => { const p = (a * 0.06 + k) % 2; return p < 0.15 ? 8 * Math.sin((p / 0.15) * Math.PI) : 0; };
  const block = (label: string, col: string, face: React.ReactNode, k: number) => (
    <div style={{ width: 380, transform: `translateY(${press(k)}px)` }}>
      <div style={{ height: 300, borderRadius: 34, background: col, border: "12px solid #241726", boxShadow: `0 ${18 - press(k)}px 0 #241726`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <div style={{ position: "absolute", inset: 14, border: "6px solid rgba(255,250,235,.85)", borderRadius: 22 }} />
        {face}
        <div style={{ ...T, fontSize: 92, color: "#fffaf0", marginTop: 6, WebkitTextStroke: "4px #241726" }}>{label}</div>
      </div>
    </div>);
  const chimpFace = (
    <svg width="120" height="96" viewBox="-60 -48 120 96"><circle cx="-44" cy="-4" r="16" fill="#7a4e30" stroke="#241726" strokeWidth="5" /><circle cx="44" cy="-4" r="16" fill="#7a4e30" stroke="#241726" strokeWidth="5" />
      <circle cx="0" cy="0" r="42" fill="#7a4e30" stroke="#241726" strokeWidth="6" /><ellipse cx="0" cy="10" rx="32" ry="30" fill="#f0c8a8" stroke="#241726" strokeWidth="4" /><circle cx="-13" cy="-4" r="6" fill="#241726" /><circle cx="13" cy="-4" r="6" fill="#241726" /><path d="M-14 20Q0 30 14 20" stroke="#241726" strokeWidth="5" fill="none" /></svg>);
  const babyFace = (
    <svg width="120" height="96" viewBox="-60 -48 120 96"><circle cx="0" cy="0" r="42" fill="#ffe2c8" stroke="#241726" strokeWidth="6" /><path d="M-6 -42Q6 -56 14 -40" stroke="#241726" strokeWidth="5" fill="#d8a848" /><circle cx="-14" cy="-2" r="6" fill="#241726" /><circle cx="14" cy="-2" r="6" fill="#241726" /><path d="M-14 16Q0 28 14 16" stroke="#241726" strokeWidth="5" fill="none" /><circle cx="-26" cy="12" r="7" fill="#f4a0a0" /><circle cx="26" cy="12" r="7" fill="#f4a0a0" /></svg>);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 80, left: 40, right: 40, transform: `scale(${sc}) rotate(${sway}deg)`, transformOrigin: "50% 0%" }}>
        <div style={{ position: "relative", margin: "0 auto", width: 960, height: 760, borderRadius: 40, background: "repeating-linear-gradient(0deg, #8ab8e8 0 26px, #cfe2f6 26px 52px), #cfe2f6", border: "12px solid #241726", boxShadow: "0 20px 0 rgba(20,16,24,.35)" }}>
          <div style={{ position: "absolute", inset: 30, borderRadius: 26, background: "radial-gradient(ellipse at 50% 30%, #fffaf0, #f4e8cc 85%)", border: "8px solid #241726" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 70, ...T, fontSize: 118, color: "#241726", WebkitTextStroke: "0px" }}>So who <span style={{ color: "#e0a420", WebkitTextStroke: "4px #241726" }}>won?</span></div>
          <div style={{ position: "absolute", left: 56, right: 56, top: 290, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {block("CHIMP", "#8a5a36", chimpFace, 0)}
            <div style={{ ...T, fontSize: 70, color: "#c8282e", WebkitTextStroke: "3px #241726" }}>or</div>
            {block("BABY", "#2a6ad8", babyFace, 1)}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const ChimpShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Caption f={f} />
      <Question f={f} />
    </AbsoluteFill>
  );
};
