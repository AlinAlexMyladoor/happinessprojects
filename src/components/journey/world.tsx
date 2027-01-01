"use client";
import { Suspense, memo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraRig } from "./rig";
import { type Control } from "./satin";
import { Landscape, Veranda } from "./landscape";
import { Coach, Reception, preloadReception } from "./subjects";

type WorldProps = Control & { loaded: () => void; failed: () => void; still: boolean };
function Stage({ rig, loaded, failed, still, software, compact }: WorldProps & { software: boolean; compact: boolean }) {
  const gl = useThree((state) => state.gl);
  const sent = useRef(false);
  const samples = useRef({ count: 0, total: 0, last: -1, movingUntil: 0, slow: false });
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", failed);
    return () => canvas.removeEventListener("webglcontextlost", failed);
  }, [gl, failed]);
  useFrame(({ size, setDpr, invalidate }, dt) => {
    if (!sent.current) {
      sent.current = true;
      requestAnimationFrame(loaded);
    }
    const pixels = Math.max(1, size.width * size.height);
    if (compact) {
      // Avoid reallocating the framebuffer at the start and end of each swipe.
      const budget = software ? 160000 : 390000;
      const dpr = Math.min(software ? .8 : 1, window.devicePixelRatio, Math.sqrt(budget / pixels));
      if (Math.abs(gl.getPixelRatio() - dpr) > .015) setDpr(dpr);
      // Keep the renderer running through a swipe and let it settle once scrolling stops.
      if (!still && performance.now() < (rig.current.scrollingUntil ?? 0)) invalidate();
      return;
    }
    const s = samples.current;
    if (!rig.current.paused && s.count < 42) {
      s.total += Math.min(0.2, dt);
      if (++s.count === 42) s.slow = s.total > 1.65;
    }
    const mobile = size.width <= 1023;
    if (!mobile && !software && !s.slow) return;
    // Keep the HTML sharp. Temporarily lower the framebuffer budget during motion.
    const now = performance.now();
    if (s.last !== rig.current.progress) {
      if (s.last >= 0) s.movingUntil = now + 300;
      s.last = rig.current.progress;
    }
    const moving = !rig.current.paused && now < s.movingUntil;
    const budget = software ? (moving ? 125000 : 610000) : moving ? 670000 : 1250000;
    const cap = mobile && moving ? 0.85 : software ? 1 : s.slow ? 1.15 : 1.35;
    const dpr = Math.min(cap, window.devicePixelRatio, Math.sqrt(budget / pixels));
    if (Math.abs(gl.getPixelRatio() - dpr) > 0.015) setDpr(dpr);
  });
  return (
    <>
      <CameraRig rig={rig} compact={compact} />
      <Landscape rig={rig} software={software || compact} />
      <Veranda rig={rig} />
      <Coach rig={rig} />
      <Reception rig={rig} />
    </>
  );
}
export default memo(function World(props: WorldProps) {
  // Keep the same renderer and geometry through orientation and toolbar changes.
  const [compact] = useState(() => matchMedia("(max-width: 1023px)").matches);
  const [hidden, setHidden] = useState(false);
  const [software, setSoftware] = useState<boolean | null>(null);
  const { failed } = props;
  useEffect(() => {
    // A renderer creation failure happens asynchronously, outside React's boundary.
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) {
      failed();
      return;
    }
    const ext = probe.getExtension("WEBGL_debug_renderer_info");
    preloadReception();
    setSoftware(!!ext && /swiftshader|llvmpipe/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
    probe.getExtension("WEBGL_lose_context")?.loseContext();
  }, [failed]);
  useEffect(() => {
    const changed = () => setHidden(document.hidden);
    changed();
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);
  if (software === null) return null;
  // The stage provides pointer input, so the canvas only needs to observe actual resizes.
  return (
    <Canvas
      resize={{ scroll: false }}
      shadows="percentage"
      gl={{ antialias: !software && !compact, alpha: false }}
      camera={{ near: 0.065, far: 330, fov: 44 }}
      dpr={compact ? 1 : [1, 1.35]}
      frameloop={hidden ? "never" : compact || props.still ? "demand" : "always"}
    >
      <color attach="background" args={["#ead9be"]} />
      <Suspense fallback={null}>
        <Stage {...props} software={software} compact={compact} />
      </Suspense>
    </Canvas>
  );
});
