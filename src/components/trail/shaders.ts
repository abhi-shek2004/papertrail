/**
 * Every thread is one strip of triangles, bent into shape on the graphics card.
 *
 * A thread knows how far along itself each point is (0 to 1) and has four random
 * numbers of its own. Four functions turn that into a place on the screen, one
 * per scene, and scrolling blends from each to the next:
 *
 *   gather  loose threads come together into one trail
 *   stages  the trail pinches at each of the five stages
 *   hold    the trail loops away and comes back to where it left
 *   seal    the threads weave a guilloché, the engraved pattern on certificates
 *
 * Units: the screen is 2 high (y from -1 to 1) and 2 * uAspect wide.
 */
export const VERTEX = `#version 300 es
precision highp float;

in vec2 aPoint;            // x: how far along the thread, y: which edge (-1 or 1)
in vec4 aRandom;           // x: lane from -1 to 1, the rest: 0 to 1
uniform float uAspect, uPixel, uTime, uScene, uLit, uGrow, uWidth, uStrength;
uniform vec4 uBox[4];      // centre and half size of the element each scene is drawn around
out vec4 vColour;
out float vSide;

const float PI = 3.14159265;

vec2 gather(float along) {
  vec2 knot = uBox[0].xy;
  if (along < 0.3) return vec2(mix(-uAspect - 0.3, knot.x, along / 0.3), knot.y + aRandom.x * 0.006);
  float t = (along - 0.3) / 0.7;
  float angle = aRandom.x * 1.75;
  float reach = uAspect * mix(0.75, 1.75, aRandom.y);
  vec2 end = knot + reach * vec2(cos(angle), sin(angle));
  vec2 bend = knot + vec2(reach * 0.42, 0.0);
  vec2 point = mix(mix(knot, bend, t), mix(bend, end, t), t);      // a quadratic Bezier curve
  return point + t * 0.035 * vec2(0.0, sin(t * 7.0 + aRandom.w * 6.28 - uTime * 0.5));
}

// The five stages sit in the middle of five equal columns. This is 0 at the first and 4 at the last.
float stageAt(float x) { return (x - uBox[1].x) / (0.4 * uBox[1].z) + 2.0; }

vec2 stages(float along) {
  float x = mix(-uAspect - 0.3, uAspect + 0.3, along);
  float t = stageAt(x);
  float open = t < 0.0 ? min(-t * 2.2, 2.0) : t > 4.0 ? (t - 4.0) * 0.12 : abs(sin(PI * t));
  float wave = sin(aRandom.x * PI + t * 2.2 - uTime * 0.25);
  return vec2(x, uBox[1].y + uBox[1].w * open * wave + aRandom.x * 0.006);
}

vec2 hold(float along) {
  vec2 centre = uBox[2].xy;
  float radius = uBox[2].w;
  float twist = 0.09 * aRandom.x * sin(along * 9.0 + 0.6 + uTime * 0.2);
  float turn = 2.0 * PI * clamp((along - 0.3) / 0.45, 0.0, 1.0);
  float x = along < 0.3 ? mix(-uAspect - 0.3, centre.x, along / 0.3)
          : along > 0.75 ? mix(centre.x, uAspect + 0.3, (along - 0.75) / 0.25)
          : centre.x;
  return vec2(x, centre.y) + (radius + twist) * vec2(sin(turn), -cos(turn));
}

vec2 seal(float along) {
  float angle = along * 2.0 * PI;
  bool outer = aRandom.y > 0.4;
  float petals = outer ? 12.0 : 8.0;
  float lines = outer ? 10.0 : 6.0;                                // threads share a few lines, like an engraving
  float line = floor((aRandom.x * 0.5 + 0.5) * lines * 0.999) / lines;
  float size = (outer ? 0.76 : 0.38) + 0.012 * (aRandom.z - 0.5);
  float ripple = (outer ? 0.22 : 0.17) * cos(petals * angle + line * 2.0 * PI);
  angle += uTime * (outer ? 0.02 : -0.03);
  return uBox[3].xy + uBox[3].w * (size + ripple) * vec2(cos(angle), sin(angle));
}

vec2 shape(int scene, float along) {
  if (scene == 0) return gather(along);
  if (scene == 1) return stages(along);
  if (scene == 2) return hold(along);
  return seal(along);
}

// Threads leave one shape at slightly different times, so they flow instead of snapping.
float blend() { return smoothstep(0.0, 1.0, clamp((fract(uScene) - aRandom.y * 0.3) / 0.7, 0.0, 1.0)); }

vec2 place(float along) {
  int scene = int(uScene);
  float k = blend();
  vec2 from = shape(scene, along);
  return k > 0.0 ? mix(from, shape(min(scene + 1, 3), along), k) : from;
}

// How bright a thread is in each scene. Bundled threads add up, so they start dimmer.
float brightness(int scene, float along, vec2 at) {
  if (scene == 0) return along < 0.3 ? mix(0.008, 0.06, along / 0.3) : mix(0.06, 0.62, smoothstep(0.3, 0.5, along)) * (1.0 - 0.75 * smoothstep(0.7, 1.0, along));
  if (scene == 1) {
    float t = stageAt(at.x);
    float reached = 1.0 - smoothstep(uLit - 0.08, uLit + 0.08, t);
    float light = mix(0.07, 0.36, reached) + 0.45 * exp(-18.0 * (t - uLit) * (t - uLit));
    return light * (t > 4.0 ? 0.12 : 1.0);                         // one tight bundle after the last stage
  }
  if (scene == 2) return 0.15;
  return 0.16;
}

void main() {
  float along = aPoint.x;
  vec2 here = place(along);
  vec2 ahead = place(along + 0.004);
  vec2 direction = normalize(ahead - here + vec2(1e-6, 0.0));
  vec2 across = vec2(-direction.y, direction.x);

  float width = uWidth * mix(0.6, 1.4, aRandom.z) * uPixel;
  vec2 at = here + across * aPoint.y * width;
  gl_Position = vec4(at.x / uAspect, at.y, 0.0, 1.0);

  int scene = int(uScene);
  float light = mix(brightness(scene, along, here), brightness(min(scene + 1, 3), along, here), blend());
  light *= 1.0 - 2.6 * fract(uScene) * (1.0 - fract(uScene));    // dimmer between scenes, while text scrolls past
  light *= 0.35 + 0.95 * aRandom.w * aRandom.w;
  light *= smoothstep(0.0, 0.1, uGrow * 1.4 - (1.0 - along) - aRandom.y * 0.3);   // threads arrive from the far end

  vec3 deep = vec3(0.62, 0.32, 0.11), gold = vec3(0.94, 0.65, 0.29), pale = vec3(1.0, 0.87, 0.65);
  vec3 colour = mix(mix(deep, gold, smoothstep(0.0, 0.5, aRandom.z)), pale, smoothstep(0.75, 1.0, aRandom.z));
  vColour = vec4(colour * light * uStrength, 1.0);
  vSide = aPoint.y;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec4 vColour;
in float vSide;
out vec4 colour;
void main() { colour = vColour * exp(-vSide * vSide * 4.0); }`;
