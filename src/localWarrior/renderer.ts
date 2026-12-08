import type { CharacterClassId } from '../types/game';
import type { HeroSceneAttachments } from '../utils/combatAnchorRegistry';
export type AnchorKey = Exclude<keyof HeroSceneAttachments, 'updatedAt' | 'classId' | 'clipId' | 'animState' | 'canvasRect'>;
type Pair = [number, number];
export interface Clip {
  id: string;
  animState: string;
  durationMs: number;
  loop: boolean;
  offset: number;
  events: {
    contactMs: number;
  };
  frames: Pair[];
}
interface Manifest {
  uv: Pair[];
  indices: number[];
  head: number[];
  faceUV: Pair[][];
  bones: string[];
  anchors: AnchorKey[];
  clips: Record<string, Clip>;
  atlas: Pair;
}
async function load(classId: CharacterClassId) {
  // Atlas, manifest and packed samples must come from the same revision.
  const asset = (file: string) => './' + classId + '-lab/' + file + '?v=combat-v371-preview';
  async function get(file: string) {
    const response = await fetch(asset(file));
    if (!response.ok) throw new Error(file + ' ' + response.status);
    return response;
  }
  const image = new Image();
  image.src = asset('atlas.png');
  const [rig, buffer] = await Promise.all([get('rig.json').then(r => r.json() as Promise<Manifest>), get('poses.bin').then(r => r.arrayBuffer()), image.decode()]);
  return {
    rig,
    tracks: new Int16Array(buffer),
    image
  };
}
const pending = new Map<CharacterClassId, ReturnType<typeof load>>();
export function loadCharacterRig(classId: CharacterClassId) {
  const cached = pending.get(classId);
  if (cached) return cached;
  const request = load(classId).catch(error => {
    pending.delete(classId);
    throw error;
  });
  pending.set(classId, request);
  return request;
}
export type Assets = Awaited<ReturnType<typeof load>>;
export function clipTime(clip: Clip, elapsed: number, duration?: number, contact?: number) {
  if (clip.loop) return elapsed % clip.durationMs;
  const end = clip.id.startsWith('attack_') && duration ? duration : clip.durationMs;
  const t = Math.min(end, elapsed),
    hit = clip.events.contactMs;
  if (clip.id.startsWith('attack_') && contact && contact < end) return t <= contact ? t * hit / contact : hit + (t - contact) * (clip.durationMs - hit) / (end - contact);
  return t * clip.durationMs / end;
}
export function sample(data: Assets, clip: Clip, t: number, out: Float32Array) {
  const frames = clip.frames;
  let j = frames.findIndex(f => f[0] >= t);
  if (j < 0) j = frames.length - 1;
  const i = Math.max(0, j - 1),
    u = i === j ? 0 : (t - frames[i][0]) / (frames[j][0] - frames[i][0]);
  const a = (clip.offset + i) * out.length,
    b = (clip.offset + j) * out.length;
  for (let n = 0; n < out.length; n++) out[n] = (data.tracks[a + n] + (data.tracks[b + n] - data.tracks[a + n]) * u) / 16;
  return frames[u < .5 ? i : j][1];
}
// A padded square accommodates the sword tip during its horizontal follow-through.
export const extent = 1792,
  margin = (extent - 1024) / 2;
export function createPainter(canvas: HTMLCanvasElement, {
  rig,
  image
}: Assets) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true
  });
  if (!gl) throw new Error('WebGL을 사용할 수 없습니다.');
  function shader(kind: number, source: string) {
    const s = gl!.createShader(kind)!;
    gl!.shaderSource(s, source);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(String(gl!.getShaderInfoLog(s)));
    return s;
  }
  const vs = shader(gl.VERTEX_SHADER, `attribute vec2 p,uv; varying vec2 tex;
    void main(){vec2 q=(p+384.0)/1792.0;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);tex=uv;}`);
  const fs = shader(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec2 tex; uniform sampler2D atlas; void main(){gl_FragColor=texture2D(atlas,tex);}');
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('셰이더 연결 실패');
  gl.useProgram(prog);
  const coords = new Float32Array(rig.uv.flat()),
    buffers: WebGLBuffer[] = [];
  function attribute(name: string, values: Float32Array) {
    const buf = gl!.createBuffer()!;
    buffers.push(buf);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
    gl!.bufferData(gl!.ARRAY_BUFFER, values, gl!.DYNAMIC_DRAW);
    const loc = gl!.getAttribLocation(prog, name);
    gl!.enableVertexAttribArray(loc);
    gl!.vertexAttribPointer(loc, 2, gl!.FLOAT, false, 0, 0);
    return buf;
  }
  const pos = attribute('p', new Float32Array(coords.length)),
    uv = attribute('uv', coords);
  const indices = gl.createBuffer()!;
  buffers.push(indices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(rig.indices), gl.STATIC_DRAW);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const target of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, target, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let last = -1;
  let poseSource: Float32Array | undefined;
  let vertices: Float32Array;
  return {
    draw(points: Float32Array, face: number, size: number) {
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      if (last !== face) {
        rig.head.forEach((index, j) => coords.set(rig.faceUV[face][j], index * 2));
        gl.bindBuffer(gl.ARRAY_BUFFER, uv);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, coords);
        last = face;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, pos);
      if (poseSource !== points) {
        poseSource = points;
        vertices = points.subarray(0, coords.length);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, rig.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      buffers.forEach(b => gl.deleteBuffer(b));
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  };
}
