"use client";

import { useEffect, useRef } from "react";
import { FRAGMENT, VERTEX } from "./shaders";
import { stageProgress } from "./stage-progress";

const POINTS = 220; // along each thread
const THREADS = { wide: 340, narrow: 190 };

/**
 * The gold threads behind the landing page. It is decoration: with no WebGL, or
 * no JavaScript, the page reads the same without it.
 *
 * It takes its cues from the page itself. Each section with data-scene says which
 * shape to draw, and the element with data-anchor inside it says where. So moving
 * a thread to another place on the screen is a CSS change, not a graphics change.
 */
export function TrailCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
    if (!gl) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const sections = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
    const threads = innerWidth < 720 ? THREADS.narrow : THREADS.wide;
    const program = createProgram(gl);
    if (!program) return;
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const locations = {
      aspect: uniform("uAspect"), pixel: uniform("uPixel"), time: uniform("uTime"), scene: uniform("uScene"),
      lit: uniform("uLit"), grow: uniform("uGrow"), width: uniform("uWidth"), strength: uniform("uStrength"),
      box: uniform("uBox"),
    };
    uploadThreads(gl, program, threads);

    const boxes = new Float32Array(16);
    let scene = readScene(sections);
    let lit = 0;
    let previous = performance.now();
    const start = previous;
    let frame = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);

      // Glide towards the scroll position, so a mouse wheel doesn't make the threads jump.
      const ease = still.matches ? 1 : 1 - Math.exp(-(now - previous) / 140);
      previous = now;
      scene += (readScene(sections) - scene) * ease;
      const stageSection = sections.find((section) => section.dataset.scene === "1");
      if (stageSection) lit += (stageProgress(stageSection) - lit) * ease;

      const scale = Math.min(devicePixelRatio, 1.75);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      readBoxes(sections, boxes);

      gl.viewport(0, 0, width, height);
      gl.clearColor(14 / 255, 9 / 255, 4 / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(locations.aspect, width / height);
      gl.uniform1f(locations.pixel, 2 / canvas.clientHeight);
      gl.uniform1f(locations.time, still.matches ? 0 : now / 1000);
      gl.uniform1f(locations.scene, scene);
      gl.uniform1f(locations.lit, lit);
      gl.uniform1f(locations.grow, still.matches ? 1 : 1 - Math.pow(1 - Math.min((now - start) / 2600, 1), 3));
      gl.uniform4fv(locations.box, boxes);

      // Each thread twice: a wide, faint pass for the glow, then the thread itself.
      for (const [threadWidth, strength] of [[13, 0.055], [1.25, 1]] as const) {
        gl.uniform1f(locations.width, threadWidth);
        gl.uniform1f(locations.strength, strength);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, POINTS * 2, threads);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="trail" aria-hidden="true" />;
}

/** 0 on the first scene, 1 on the second, and in between while one scrolls over the other. */
function readScene(sections: HTMLElement[]): number {
  const first = Number(sections[0]?.dataset.scene ?? 0);
  return sections.slice(1).reduce((total, section) => {
    const entered = (innerHeight - section.getBoundingClientRect().top) / innerHeight;
    return total + Math.min(Math.max(entered, 0), 1);
  }, first);
}

/** Where each scene's anchor is right now, in the shader's units. */
function readBoxes(sections: HTMLElement[], boxes: Float32Array) {
  const unit = 2 / innerHeight;
  for (const section of sections) {
    const box = section.querySelector("[data-anchor]")!.getBoundingClientRect();
    boxes.set(
      [
        (box.left + box.width / 2 - innerWidth / 2) * unit,
        (innerHeight / 2 - box.top - box.height / 2) * unit,
        (box.width / 2) * unit,
        (box.height / 2) * unit,
      ],
      Number(section.dataset.scene) * 4,
    );
  }
}

/** Null if the graphics card can't run it. The page is fine without the threads. */
function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("The background threads can't be drawn:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE); // light adds up, so crossing threads get brighter
  return program;
}

function uploadThreads(gl: WebGL2RenderingContext, program: WebGLProgram, count: number) {
  const points = Array.from({ length: POINTS }, (_, i) => [i / (POINTS - 1), -1, i / (POINTS - 1), 1]).flat();
  // Lanes are evenly spread, so the seal comes out regular. The rest is chance.
  const random = Array.from({ length: count }, (_, i) => [
    (i / (count - 1)) * 2 - 1, Math.random(), Math.random(), Math.random(),
  ]).flat();

  const upload = (name: string, size: number, data: number[], perThread: number) => {
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(location, perThread);
  };
  upload("aPoint", 2, points, 0);
  upload("aRandom", 4, random, 1);
}
