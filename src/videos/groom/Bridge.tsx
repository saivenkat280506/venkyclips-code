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

export const GROOM_FRAMES = TOTAL;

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

/** the closing question as a Tudor royal proclamation: a parchment scroll with wooden rollers top and bottom, a gold crown, the
 *  question in red + ink, two wax seals hanging on ribbons (AYE / NAY); unrolls downward with an overshoot, then sways, clear of
 *  the caption (top 110..800 of 1920) */
const Question: React.FC<{ f: number }> = ({ f }) => {
  const f0 = F(T_WOULD) - 3;
  if (f < f0) return null;
  const a = f - f0, u = Math.min(1, a / 12), open = u < 1 ? 1 - Math.cos(u * Math.PI * 1.25) * Math.exp(-u * 2.4) : 1;
  const sway = 1.2 * Math.sin(a * 0.07), H = 560 * Math.min(1.04, open);
  const T: React.CSSProperties = { fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 900, WebkitTextStroke: "3px #241726", lineHeight: 1.0, textAlign: "center" };
  const roller = (top: number) => <div style={{ position: "absolute", left: -30, right: -30, top, height: 46, background: "linear-gradient(#a8743e,#6a3e1c)", border: "8px solid #241726", borderRadius: 26 }} />;
  const seal = (label: string, col: string, sw: number) => (
    <div style={{ width: 190, transform: `rotate(${sw}deg)`, transformOrigin: "50% 0%" }}>
      <div style={{ margin: "0 auto", width: 26, height: 80, background: col, border: "6px solid #241726" }} />
      <div style={{ ...T, margin: "-6px auto 0", width: 170, height: 170, borderRadius: 85, background: "radial-gradient(circle at 38% 34%, #e8505a, #a81c24 70%)", border: "10px solid #241726", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, color: "#fbe7b0" }}>{label}</div>
    </div>);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 90, left: 70, right: 70, transform: `scale(0.74) rotate(${sway}deg)`, transformOrigin: "50% 0%" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 20, height: H, overflow: "hidden", background: "radial-gradient(ellipse at 50% 40%, #fbf0d0, #ecd6a0 80%)", border: "10px solid #241726", borderTop: "none", borderBottom: "none", boxShadow: "0 18px 0 rgba(20,16,24,.35)" }}>
          <div style={{ position: "absolute", inset: 22, border: "8px double #8a1a22" }} />
          <div style={{ textAlign: "center", paddingTop: 70 }}>
            <div style={{ ...T, fontSize: 78, color: "#241726" }}>Would YOU take</div>
            <div style={{ ...T, fontSize: 78, color: "#241726", marginTop: 6 }}>the job for</div>
            <div style={{ ...T, fontSize: 104, color: "#c8282e", marginTop: 18 }}>THAT MUCH</div>
            <div style={{ ...T, fontSize: 150, color: "#1e3a8a", marginTop: 6, WebkitTextStroke: "5px #241726" }}>POWER?</div>
          </div>
        </div>
        {roller(0)}{roller(20 + H - 20)}
        <div style={{ position: "absolute", left: "50%", top: -52, width: 120, marginLeft: -60, height: 80, background: "#f0c040", border: "8px solid #241726", clipPath: "polygon(0 100%,4% 20%,26% 60%,50% 0,74% 60%,96% 20%,100% 100%)" }} />
        {open > 0.9 && <div style={{ position: "absolute", left: -150, right: -150, top: H - 260, display: "flex", justifyContent: "space-between" }}>
          {seal("AYE", "#2e6a3a", 5 * Math.sin(a * 0.11))}{seal("NAY", "#2a3a8a", -5 * Math.sin(a * 0.11 + 1))}
        </div>}
      </div>
    </AbsoluteFill>
  );
};

export const GroomShort: React.FC = () => {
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
