// Ortak çizer: verilen WebGL2 bağlamında three.js'i açar, sahneyi ara kareye çizer, son geçişle ekrana basar.
// expo-gl'in eksikleri burada karşılanır: çoklu örnekleme yok (kenarı son geçiş yumuşatır), tuval nesnesi yok, bazı pixelStorei ayarları yok.
import { BufferAttribute, BufferGeometry, Camera, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoColorSpace, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Texture, UnsignedByteType, WebGLRenderer, WebGLRenderTarget, type PerspectiveCamera } from "three";
import { SON_F, SON_V } from "./diyar-golge";

export type GL = WebGL2RenderingContext & { endFrameEXP?: () => void };
export interface SonAyar { uOdak: number; uBulanik: number }
export interface DokuKaynak { localUri: string; width: number; height: number }

/** Dosyadan doku: expo-gl `{ localUri }` nesnesini kendisi çözer (yalnız PNG ve JPG). */
export function dokuYap(k: DokuKaynak, tekrar = false, keskin = false): Texture {
  const t = new Texture(); (t as { image: unknown }).image = { data: k, width: k.width, height: k.height }; (t as unknown as { isDataTexture: boolean }).isDataTexture = true;
  t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = NoColorSpace; t.flipY = false; t.unpackAlignment = 1; t.generateMipmaps = !keskin;
  t.magFilter = keskin ? NearestFilter : LinearFilter; t.minFilter = keskin ? NearestFilter : LinearMipmapLinearFilter; t.wrapS = t.wrapT = tekrar ? RepeatWrapping : ClampToEdgeWrapping; if (!keskin) t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function ciziciKur(gl: GL, en: number, boy: number, olcek: number) {
  const ps = gl.pixelStorei.bind(gl); gl.pixelStorei = (ad: number, d: number | boolean) => { if (ad === gl.UNPACK_FLIP_Y_WEBGL || ad === gl.UNPACK_ALIGNMENT) ps(ad, d); };
  const tuval = { width: en, height: boy, style: {}, addEventListener() {}, removeEventListener() {}, clientWidth: en, clientHeight: boy } as unknown as HTMLCanvasElement;
  const r = new WebGLRenderer({ canvas: tuval, context: gl, antialias: false, alpha: true, powerPreference: "default" });
  r.debug.checkShaderErrors = __DEV__; r.autoClear = true; r.setPixelRatio(1); r.setSize(en, boy, false); r.setClearColor(0x0e0a06, 1); r.info.autoReset = false;
  let k = olcek; const kare = new WebGLRenderTarget(Math.round(en * k), Math.round(boy * k), { depthBuffer: true, stencilBuffer: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, type: UnsignedByteType, format: RGBAFormat });
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const u = { tKare: { value: kare.texture }, uPx: { value: { x: 1 / kare.width, y: 1 / kare.height } }, uT: { value: 0 }, uOdak: { value: 0.5 }, uBulanik: { value: 0 }, uAlt: { value: 0.16 } };
  const m = new ShaderMaterial({ vertexShader: SON_V, fragmentShader: SON_F, uniforms: u, depthTest: false, depthWrite: false }); const p = new Mesh(g, m); p.frustumCulled = false; const s2 = new Scene(); s2.add(p); const k2 = new Camera();
  return {
    renderer: r, bilgi: r.info,
    ciz(sahne: Scene, kamera: PerspectiveCamera, son: SonAyar, t: number) {
      r.info.reset(); u.uOdak.value = son.uOdak; u.uBulanik.value = son.uBulanik; u.uT.value = t; r.setRenderTarget(kare); r.render(sahne, kamera); r.setRenderTarget(null); r.render(s2, k2); gl.endFrameEXP?.();
    },
    olcekle(yeni: number) { k = yeni; kare.setSize(Math.round(en * k), Math.round(boy * k)); u.uPx.value = { x: 1 / kare.width, y: 1 / kare.height }; },
    olcek: () => k,
    birak() { kare.dispose(); g.dispose(); m.dispose(); r.dispose(); r.renderLists.dispose(); },
  };
}
export type Cizici = ReturnType<typeof ciziciKur>;
