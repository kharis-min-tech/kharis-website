"use client";

import { useEffect, useRef } from "react";

type RGB = [number, number, number];

type Props = {
  /** Photograph under the dither. Loaded same-origin (see `sameOrigin`) so WebGL may read it. */
  src?: string;
  className?: string;
  /** Size of one dither cell, in CSS pixels. */
  pixelSize?: number;
  /** Tones per channel after quantising (2 is pure two-colour). */
  levels?: number;
  darkColor?: RGB;
  lightColor?: RGB;
  /** The light tone inside the lens. */
  lensColor?: RGB;
  /** How much of the photo shows through (0 is a bare glow, 1 the full photograph). */
  photo?: number;
  contrast?: number;
  brightness?: number;
  /** Lens radius, in CSS pixels. */
  radius?: number;
  /** Fading ghost left behind the lens, 0 to 1. */
  trail?: number;
  /** Darkening of every other cell row, 0 to 1. */
  scanlines?: number;
  /** How quickly the lens catches up with the pointer. */
  followSpeed?: number;
  /** How much the lens lifts dark areas towards its gold, 0 to 1. */
  lensBoost?: number;
};

export const hex = (value: string): RGB => {
  const n = parseInt(value.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Routes an images.kharis.org photo through the site's own image server, so it is same-origin. */
export function sameOrigin(src: string, width = 1200) {
  return `/kp2/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=70`;
}

const TRAIL = 16;

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// One fragment = one dither cell (the canvas is drawn at cell resolution and scaled up).
const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform sampler2D uTex;
uniform float uHasTex;
uniform vec2 uTexSize;
uniform float uTime;
uniform vec2 uLens;
uniform float uRadius;
uniform float uRipple;
uniform vec2 uRippleAt;
uniform vec3 uTrail[${TRAIL}];
uniform float uTrailAmount;
uniform float uLevels;
uniform float uContrast;
uniform float uBright;
uniform float uPhoto;
uniform float uScan;
uniform float uLensBoost;
uniform vec3 uDark;
uniform vec3 uLight;
uniform vec3 uLensLight;

// Ordered (Bayer 4x4) threshold for a cell, in [0, 1).
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

vec3 scene(vec2 uv) {
  vec3 col = vec3(0.0);
  if (uHasTex > 0.5) {
    // Cover-fit the photograph, with a slow drift so the dither crawls like an old screen.
    float canvasAspect = uRes.x / uRes.y;
    float texAspect = uTexSize.x / uTexSize.y;
    vec2 scale = canvasAspect > texAspect ? vec2(1.0, texAspect / canvasAspect) : vec2(canvasAspect / texAspect, 1.0);
    float zoom = 1.08 + 0.04 * sin(uTime * 0.07);
    vec2 drift = vec2(sin(uTime * 0.05), cos(uTime * 0.04)) * 0.02;
    vec2 st = (uv - 0.5) * scale / zoom + 0.5 + drift;
    col = texture2D(uTex, st).rgb * uPhoto;
  }
  // The purple glow the book sits in.
  vec2 d = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float glow = exp(-dot(d, d) * 2.6);
  return col + glow * vec3(0.42, 0.24, 0.78) * 0.75;
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uRes;
  uv.y = 1.0 - uv.y;
  vec3 src = scene(uv);
  float lum = dot(src, vec3(0.299, 0.587, 0.114));
  float threshold = bayer4(cell);

  // Lens, ghost trail and degauss ripple, all in cell units.
  float r = uRadius;
  float dist = distance(cell + 0.5, uLens);
  float mask = 1.0 - smoothstep(r * 0.55, r, dist);
  for (int i = 0; i < ${TRAIL}; i++) {
    vec3 p = uTrail[i];
    float dp = distance(cell + 0.5, p.xy);
    mask = max(mask, (1.0 - smoothstep(r * 0.2, r * 0.6, dp)) * p.z * uTrailAmount);
  }
  if (uRipple > 0.0) {
    float ring = abs(distance(cell + 0.5, uRippleAt) - uRipple * r * 3.0);
    mask = max(mask, (1.0 - smoothstep(0.0, r * 0.35, ring)) * (1.0 - uRipple));
  }
  // The lens edge is dithered too, so it fades cell by cell rather than blurring.
  float lens = mask > threshold ? 1.0 : 0.0; // strict: a zero threshold must not count as covered

  // Inside the lens the photograph is lifted and punched up, so the gold reads as a spotlight
  // even over the darkest parts of the scene.
  float lifted = mix(lum, sqrt(lum) * 1.15 + 0.12, lens * uLensBoost);
  float contrast = mix(uContrast, uContrast * 1.5, lens);
  lum = clamp((lifted - 0.5) * contrast + 0.5 + uBright, 0.0, 1.0);
  float steps = uLevels - 1.0;
  float q = clamp(floor(lum * steps + threshold) / steps, 0.0, 1.0);
  vec3 light = mix(uLight, uLensLight, lens);
  vec3 col = mix(uDark, light, q);

  // Scanlines: every other cell row a little darker.
  col *= 1.0 - uScan * mod(cell.y, 2.0);
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
  return shader;
}

/**
 * A retro dithered backdrop: a photograph and glow rendered as an ordered (Bayer 4x4) dither in
 * a few tones, like an old CRT game. A lens follows the pointer and turns the cells under it
 * gold and punchier, leaving a fading ghost; a press sends a degauss ripple. With no pointer
 * (phones) the lens drifts round the edges on its own. Inspired by Canvas UI's Retro Dither,
 * which filters live DOM; this draws its own scene, so it needs no experimental browser APIs.
 *
 * The canvas is drawn at one pixel per cell and scaled up with `image-rendering: pixelated`.
 * It pauses off screen and in hidden tabs, and draws a single still frame under reduced motion.
 * Without WebGL it renders nothing and the CSS background behind it shows.
 */
export function RetroDither({
  src,
  className = "",
  pixelSize = 3,
  levels = 4,
  darkColor = hex("#12062a"),
  lightColor = hex("#6a3fd0"),
  lensColor = hex("#f7be1d"),
  photo = 0.55,
  contrast = 1.05,
  brightness = -0.06,
  radius = 150,
  trail = 0.45,
  scanlines = 0.12,
  followSpeed = 6,
  lensBoost = 1,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Colours arrive as fresh arrays each render; compare them by value.
  const darkKey = darkColor.join(",");
  const lightKey = lightColor.join(",");
  const lensKey = lensColor.join(",");

  useEffect(() => {
    const rgb = (key: string) => key.split(",").map(Number) as RGB;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
    } catch {
      return;
    }
    gl.useProgram(program);
    canvas.dataset.ready = "";

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1f(u("uLevels"), Math.max(2, levels));
    gl.uniform1f(u("uContrast"), contrast);
    gl.uniform1f(u("uBright"), brightness);
    gl.uniform1f(u("uPhoto"), photo);
    gl.uniform1f(u("uScan"), scanlines);
    gl.uniform1f(u("uLensBoost"), lensBoost);
    gl.uniform1f(u("uTrailAmount"), still ? 0 : trail);
    gl.uniform3fv(u("uDark"), rgb(darkKey));
    gl.uniform3fv(u("uLight"), rgb(lightKey));
    gl.uniform3fv(u("uLensLight"), rgb(lensKey));
    gl.uniform1f(u("uHasTex"), 0);
    const uRes = u("uRes");
    const uTime = u("uTime");
    const uLens = u("uLens");
    const uRadius = u("uRadius");
    const uRipple = u("uRipple");
    const uRippleAt = u("uRippleAt");
    const uTrail = u("uTrail");

    let cols = 1;
    let rows = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cols = Math.max(1, Math.round(rect.width / pixelSize));
      rows = Math.max(1, Math.round(rect.height / pixelSize));
      canvas.width = cols;
      canvas.height = rows;
      gl.viewport(0, 0, cols, rows);
      gl.uniform2f(uRes, cols, rows);
      gl.uniform1f(uRadius, radius / pixelSize);
      draw();
    };

    // Photograph texture, once it arrives.
    if (src) {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          gl.uniform2f(u("uTexSize"), image.naturalWidth, image.naturalHeight);
          gl.uniform1f(u("uHasTex"), 1);
          draw();
        } catch {
          /* cross-origin or decode failure: the glow alone still dithers */
        }
      };
      image.src = src;
    }

    // Lens state, in cell units (y up, as gl_FragCoord is).
    const lens = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false, lastMove: 0 };
    const trailPoints: { x: number; y: number; t: number }[] = [];
    const trailData = new Float32Array(TRAIL * 3);
    let ripple = { x: 0, y: 0, start: -1 };
    const start = performance.now();

    const toCells = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * cols,
        y: (1 - (clientY - rect.top) / rect.height) * rows,
        inside:
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom,
      };
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return; // touch is for the book; the lens wanders instead
      const p = toCells(event.clientX, event.clientY);
      lens.active = p.inside;
      lens.lastMove = performance.now();
      if (p.inside) {
        lens.tx = p.x;
        lens.ty = p.y;
      }
      wake();
    };
    const onDown = (event: PointerEvent) => {
      const p = toCells(event.clientX, event.clientY);
      if (!p.inside || still) return;
      ripple = { x: p.x, y: p.y, start: performance.now() };
      wake();
    };

    function draw(now = performance.now()) {
      const t = (now - start) / 1000;
      gl!.uniform1f(uTime, still ? 0 : t);
      gl!.uniform2f(uLens, still ? -9999 : lens.x, still ? -9999 : lens.y);
      const age = (now - ripple.start) / 900;
      gl!.uniform1f(uRipple, ripple.start > 0 && age < 1 ? age : 0);
      gl!.uniform2f(uRippleAt, ripple.x, ripple.y);
      for (let i = 0; i < TRAIL; i++) {
        const p = trailPoints[i];
        const fade = p ? Math.max(0, 1 - (now - p.t) / 650) : 0;
        trailData[i * 3] = p?.x ?? -9999;
        trailData[i * 3 + 1] = p?.y ?? -9999;
        trailData[i * 3 + 2] = fade;
      }
      gl!.uniform3fv(uTrail, trailData);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }

    let frame = 0;
    let running = false;
    let visible = false;
    let last = performance.now();
    let lastTrail = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // No pointer over the backdrop (or a touch screen): drift round the edges of the book.
      if (!lens.active || now - lens.lastMove > 4000) {
        const w = (now - start) / 1000;
        lens.tx = cols * (0.5 + 0.44 * Math.cos(w * 0.32));
        lens.ty = rows * (0.5 + 0.4 * Math.sin(w * 0.47));
      }
      if (lens.x < -999) {
        lens.x = lens.tx;
        lens.y = lens.ty;
      }
      const k = 1 - Math.exp(-dt * followSpeed);
      lens.x += (lens.tx - lens.x) * k;
      lens.y += (lens.ty - lens.y) * k;
      if (now - lastTrail > 40) {
        lastTrail = now;
        trailPoints.unshift({ x: lens.x, y: lens.y, t: now });
        trailPoints.length = Math.min(trailPoints.length, TRAIL);
      }
      draw(now);
      frame = running ? requestAnimationFrame(loop) : 0;
    };
    function wake() {
      if (still || running || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
    const sleep = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) wake();
      else sleep();
    });
    seen.observe(canvas);
    const onVisibility = () => (document.hidden ? sleep() : wake());
    const sizer = new ResizeObserver(resize);
    sizer.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    resize();

    return () => {
      sleep();
      seen.disconnect();
      sizer.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    };
  }, [
    src,
    pixelSize,
    levels,
    darkKey,
    lightKey,
    lensKey,
    photo,
    contrast,
    brightness,
    radius,
    trail,
    scanlines,
    followSpeed,
    lensBoost,
  ]);

  return <canvas ref={canvasRef} className={`lb-dither ${className}`} aria-hidden="true" />;
}
