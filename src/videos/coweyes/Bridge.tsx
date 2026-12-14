// "Why He Painted Eyes on Cow Butts": our short in the flat-characters-in-a-3D-toon-world style (from the planes template).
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
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, FPS, F, T_WOULD, T_HOLD0, T_HOLD1, COVER_END } from "./story";
import { WORDS } from "./timing";

export const COWEYES_FRAMES = TOTAL;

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
  if (t >= T_HOLD0 && t < T_HOLD1) return null; // the silent hold: the board speaks
  if (f < COVER_END) return null; // the cover headline is on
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

/** the closing question: a deep red card with a gold border and YES / NO, dropping in on "Would" and fully on
 *  screen for the last 2 s; top of the frame, well above her face and the caption line */
const Question: React.FC<{ f: number }> = ({ f }) => {
  const f0 = Math.min(F(T_WOULD) - 2, TOTAL - 72);
  if (f < f0) return null;
  const a = f - f0, u = Math.min(1, a / 10), sc = u < 1 ? 1 - Math.cos(u * Math.PI * 1.25) * Math.exp(-u * 2.4) : 1;
  const T: React.CSSProperties = { fontFamily: "'Arial Black', 'Helvetica Neue', Arial, sans-serif", fontWeight: 900, lineHeight: 1.05, textAlign: "center" };
  const press = (k: number) => { const p = (a * 0.055 + k) % 2; return p < 0.2 ? 0.07 * Math.sin((p / 0.2) * Math.PI) : 0; };
  const button = (label: string, col: string, k: number) => (
    <div style={{ ...T, width: 330, height: 130, borderRadius: 30, background: col, border: "10px solid #241726", boxShadow: "0 12px 0 #241726", fontSize: 88, color: "#fffaf0",
      WebkitTextStroke: "4px #241726", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 + press(k)})` }}>{label}</div>);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 90, left: 70, right: 70, height: 430, borderRadius: 40, background: "linear-gradient(#7a2a1e, #4a1a20)", border: "14px solid #f2c040",
        boxShadow: "0 18px 0 rgba(20,16,24,.4)", transform: `scale(${sc})`, transformOrigin: "50% 0%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36 }}>
        <div style={{ ...T, fontSize: 70, color: "#fff4dc" }}>Would you have painted<br />the <span style={{ color: "#ffc861" }}>first cow</span>?</div>
        <div style={{ display: "flex", gap: 70 }}>{button("YES", "#2a8a62", 0)}{button("NO", "#c4453a", 1)}</div>
      </div>
    </AbsoluteFill>
  );
};

/** the cover headline (user decision 14 Dec: a real thumbnail): "WHY EYES?!" in the top third, frames 0 .. COVER_END */
const Headline: React.FC<{ f: number }> = ({ f }) => {
  if (f >= COVER_END) return null;
  const out = f > COVER_END - 5 ? (COVER_END - f) / 5 : 1;
  const T: React.CSSProperties = { fontFamily: "'Arial Black', 'Helvetica Neue', Arial, sans-serif", fontWeight: 900, fontSize: 230, lineHeight: 1, letterSpacing: 2,
    WebkitTextStroke: "16px #120c10", paintOrder: "stroke fill", textShadow: "0 14px 0 #120c10" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center", top: 150, opacity: out }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}><span style={{ ...T, color: "#ffffff" }}>WHY</span><span style={{ ...T, color: "#ffd21e" }}>EYES?!</span></div>
    </AbsoluteFill>
  );
};

export const CoweyesShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#f0b080" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {!(getInputProps() as { noCaption?: boolean }).noCaption && <Caption f={f} />}
      <Question f={f} />
      <Headline f={f} />
    </AbsoluteFill>
  );
};
