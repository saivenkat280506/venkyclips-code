// "They Moved a Building Without Dropping a Call": our original short in the flat-characters-in-a-3D-toon-world style (from the planes template).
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
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, FPS, F, T_WOULD } from "./story";
import { WORDS } from "./timing";

export const BELLMOVE_FRAMES = TOTAL;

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

/** the closing question as a 1930 switchboard call ticket: navy card in a gold frame, a jack-field strip on top with two lamps lit,
 *  a candlestick phone on its corner, YES / NO plug tags hanging below; pops in with an overshoot, then breathes, clear of the
 *  caption (top 120..760 of 1920) */
const Question: React.FC<{ f: number }> = ({ f }) => {
  const f0 = F(T_WOULD) - 3;
  if (f < f0) return null;
  const u = Math.min(1, (f - f0) / 12), pop = u < 1 ? 0.3 + 0.7 * (1 - Math.cos(u * Math.PI * 1.25) * Math.exp(-u * 2.2)) / (1 - Math.cos(Math.PI * 1.25) * Math.exp(-2.2)) : 1;
  const br = 1 + 0.012 * Math.sin((f - f0) * 0.18), rot = 1.6 * Math.sin((f - f0) * 0.08);
  const T: React.CSSProperties = { fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900, WebkitTextStroke: "4px #141018", textShadow: "0 6px 0 rgba(20,16,24,.55)", lineHeight: 1.0 };
  const lamp = (on: boolean, i: number) => <div key={i} style={{ width: 34, height: 34, borderRadius: 20, background: on ? "#ffd84a" : "#5a4a3a", border: "6px solid #141018", boxShadow: on ? "0 0 22px #ffd84a" : "none" }} />;
  const blink = Math.floor((f - f0) / 8) % 2 === 0;
  const tag = (label: string, col: string, sw: number) => (
    <div style={{ width: 170, transform: `rotate(${sw}deg)`, transformOrigin: "50% 0%" }}>
      <div style={{ margin: "0 auto", width: 12, height: 70, background: "#141018" }} />
      <div style={{ margin: "0 auto", width: 54, height: 40, background: "#c8ccd2", border: "7px solid #141018", borderRadius: 8 }} />
      <div style={{ ...T, fontSize: 64, color: "#fbf6e8", background: col, border: "9px solid #141018", borderRadius: 22, padding: "10px 0 14px", textAlign: "center" }}>{label}</div>
    </div>);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 120, left: 60, right: 60, height: 520, transform: `scale(${pop * br}) rotate(${rot}deg)`, transformOrigin: "50% 40%" }}>
        <div style={{ position: "absolute", inset: 0, background: "#1e2a44", border: "14px solid #141018", outline: "10px solid #d8b048", outlineOffset: -30, borderRadius: 30, boxShadow: "0 16px 0 rgba(20,16,24,0.45)" }}>
          <div style={{ display: "flex", gap: 22, justifyContent: "center", padding: "36px 0 0" }}>{[0, 1, 2, 3, 4, 5, 6].map((i) => lamp(i === 2 ? blink : i === 5 ? !blink : false, i))}</div>
          <div style={{ textAlign: "center", paddingTop: 22 }}>
            <div style={{ ...T, fontSize: 74, color: "#fbf6e8" }}>Would YOU keep</div>
            <div style={{ ...T, fontSize: 124, color: "#ffd84a", margin: "8px 0 2px" }}>WORKING</div>
            <div style={{ ...T, fontSize: 124, color: "#ff6a5a" }}>INSIDE?</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: -26, top: -64, width: 120, height: 200, transform: "rotate(-14deg)" }}>
          <div style={{ position: "absolute", left: 30, top: 0, width: 60, height: 42, background: "#2a2630", border: "8px solid #141018", borderRadius: "30px 30px 8px 8px" }} />
          <div style={{ position: "absolute", left: 50, top: 40, width: 20, height: 110, background: "#2a2630", border: "7px solid #141018" }} />
          <div style={{ position: "absolute", left: 14, top: 146, width: 92, height: 36, background: "#2a2630", border: "8px solid #141018", borderRadius: "40px 40px 10px 10px" }} />
        </div>
        <div style={{ position: "absolute", left: 150, right: 150, top: 492, display: "flex", justifyContent: "space-between" }}>
          {tag("YES", "#2e8a4a", 4 * Math.sin((f - f0) * 0.11))}{tag("NO", "#c8282e", -4 * Math.sin((f - f0) * 0.11 + 1))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const BellmoveShort: React.FC = () => {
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
