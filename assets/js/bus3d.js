/* Aasana.lk - 3D bus and 360 seat view.
   Loads three.js and the photo textures only when the viewer is opened, so the normal pages stay light.
   Units are metres. The front of the bus is -z, the passenger door is on the left (-x). */
window.AasanaBus3D = (function () {
  "use strict";

  const THREE_URLS = ["https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js", "https://unpkg.com/three@0.160.0/build/three.min.js"];
  const THREE_SRI = "sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O";
  const BASE = (document.currentScript && document.currentScript.src || "assets/js/bus3d.js").replace(/[^/]*$/, "");
  const COLORS = { free: "#4a515c", sel: "#1a73ff", m: "#a9b1bb", f: "#dd6fa6" };
  const SPEC = {
    normal: { sw: .42, aisle: .36, pitch: .76, plush: false },
    semi: { sw: .42, aisle: .36, pitch: .80, plush: false },
    lux: { sw: .50, aisle: .44, pitch: .86, plush: true },
    super: { sw: .58, aisle: .62, pitch: .86, plush: true }
  };
  const HW = 1.32, OW = HW + .02, FLOOR_H = 1.0, WIN_Y0 = .86, WIN_Y1 = 1.74, WALL_TOP = 2.18, ROOF_R = .28, SKIRT = -.58, FRONT_LEN = 2.35, SHEAR = .06;
  const BOW_F = .42, BOW_R = .22;

  let T = null, run = null;
  const scripts = {};
  const still = () => document.documentElement.dataset.motion === "off";
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  /** which sky to use, from the departure time in minutes */
  const timeOfDay = (m) => (m < 330 || m >= 1110 ? "night" : m < 450 || m >= 1020 ? "golden" : "day");

  /* ---------------- Loading ---------------- */
  function script(src, sri) {
    if (!scripts[src]) {
      scripts[src] = new Promise((ok, bad) => {
        const s = document.createElement("script");
        s.src = src; if (sri) { s.integrity = sri; s.crossOrigin = "anonymous"; }
        s.onload = ok;
        s.onerror = () => { delete scripts[src]; s.remove(); bad(new Error("failed to load " + src)); };
        document.head.appendChild(s);
      });
    }
    return scripts[src];
  }
  /** second address is tried when the first one fails or is too slow */
  function three() {
    if (window.THREE) return Promise.resolve();
    const first = script(THREE_URLS[0], THREE_SRI);
    const slow = new Promise((ok, bad) => setTimeout(() => bad(new Error("slow")), 9000));
    const both = () => Promise.any([script(THREE_URLS[0], THREE_SRI), script(THREE_URLS[1], THREE_SRI)]);
    return Promise.race([first, slow]).catch(both).catch(() => new Promise((ok) => setTimeout(ok, 1500)).then(both));
  }
  const image = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error("image failed")); i.src = src; });
  async function loadAll(tod) {
    await Promise.all([three(), script(BASE + "bus3d-tex.js"), script(BASE + "bus3d-sky-" + tod + ".js")]);
    T = window.THREE;
    const raw = window.AasanaBus3DAssets, names = Object.keys(raw.tex), sk = raw[tod];
    const [imgs, sky, env] = await Promise.all([Promise.all(names.map((n) => image(raw.tex[n]))), image(sk.sky), image(sk.env)]);
    const img = {}; names.forEach((n, i) => (img[n] = imgs[i]));
    return { img, sky, env, sun: sk.sun, ground: sk.ground, tod };
  }

  /* ---------------- Geometry helpers ---------------- */
  /** Rounded box with smooth normals, centred on 0,0,0. UVs are in metres. */
  function rbox(w, h, d, r, seg = 2) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const n = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed();
    const p = g.attributes.position, nm = g.attributes.normal, uv = g.attributes.uv, v = new T.Vector3(), o = new T.Vector3(), half = .5 / n;
    const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      o.fromBufferAttribute(p, i); const ax = Math.abs(nm.getX(i)), ay = Math.abs(nm.getY(i));
      v.copy(o);
      ["x", "y", "z"].forEach((a) => { v[a] = Math.abs(v[a]) <= half + 1e-6 ? 0 : v[a] - Math.sign(v[a]) * half; });
      v.normalize();
      const x = bx * Math.sign(o.x) + v.x * r, y = by * Math.sign(o.y) + v.y * r, z = bz * Math.sign(o.z) + v.z * r;
      p.setXYZ(i, x, y, z); nm.setXYZ(i, v.x, v.y, v.z);
      if (ax > .5) uv.setXY(i, z, y); else if (ay > .5) uv.setXY(i, x, z); else uv.setXY(i, x, y);
    }
    return g;
  }
  function merge(list) {
    const pos = [], nor = [], uv = [];
    const push = (out, arr) => { for (let i = 0; i < arr.length; i++) out.push(arr[i]); };
    list.forEach((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      push(pos, n.attributes.position.array); push(nor, n.attributes.normal.array); push(uv, n.attributes.uv.array);
    });
    const out = new T.BufferGeometry();
    out.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    out.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    out.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    return out;
  }
  /** Curved sheet: f(u, v) -> [x, y, z] for u, v in 0..1 */
  function sheet(nu, nv, f, flip) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function tube(points, r, seg = 24) {
    return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), seg, r, 8);
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  function photo(img, rx, ry, opt = {}) {
    const t = new T.Texture(img); t.wrapS = t.wrapT = opt.mirror ? T.MirroredRepeatWrapping : T.RepeatWrapping;
    t.repeat.set(rx, ry); t.anisotropy = 8; if (!opt.data) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true;
    return t;
  }
  const mat = (color, rough = .7, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: rough }, extra));
  /** Cabin light worked out once from the shape of the bus: bright beside the windows, dark under seats and in corners.
      The same shader adds soft creases to upholstery when soft is true. */
  let BK = null;
  function baked(m, soft) {
    const U = BK;
    m.onBeforeCompile = (x) => {
      Object.assign(x.uniforms, U);
      x.vertexShader = x.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; varying vec3 vL;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vec4 bw = vec4(transformed, 1.); vL = transformed;
          #ifdef USE_INSTANCING
            bw = instanceMatrix * bw; vL += instanceMatrix[3].xyz * 3.;
          #endif
          vB = (modelMatrix * bw).xyz;`);
      x.fragmentShader = x.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; varying vec3 vL; uniform vec2 uZ, uWin; uniform float uW, uSky, uOpen;")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>" + (soft ? `
          { vec3 w = vL; float a = sin(w.x * 31. + sin(w.y * 23. + w.z * 17.) * 1.7), b = sin(w.y * 41. + sin(w.x * 27.) * 1.3 + w.z * 19.);
            normal = normalize(normal + (viewMatrix * vec4(a, b, a * b, 0.)).xyz * .05); }` : ""))
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
          { float bx = max(uW - abs(vB.x), 0.), be = min(vB.z - uZ.x, uZ.y - vB.z), pane = smoothstep(0., .24, .5 - abs(fract((vB.z - uWin.x) / uWin.y) - .5));
            float win = exp(-pow((vB.y - 1.2) / .62, 2.)) * exp(-bx / .85) * mix(.5, 1., pane);
            float k = mix(.36, 1., smoothstep(-.05, 1., vB.y)) * mix(.62, 1., smoothstep(0., .6, be));
            if (vB.y > 1.75) k *= mix(1., mix(.62, 1., smoothstep(0., .5, bx)), smoothstep(1.75, 1.95, vB.y));
            k = mix(k + win * uSky, 1.15, uOpen);
            reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= min(1., k * k + .12); }`);
    };
    m.customProgramCacheKey = () => "cabin" + (soft ? 1 : 0);
    return m;
  }
  const inMat = (color, rough = .7, extra) => baked(mat(color, rough, Object.assign({ envMapIntensity: .78 }, extra)));
  /** Road dust on the lower body and a soft fade under the skirt */
  function dusty(m) {
    m.onBeforeCompile = (x) => {
      x.vertexShader = x.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vB = (modelMatrix * vec4(transformed, 1.)).xyz;");
      x.fragmentShader = x.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        { float n = .5 + .25 * sin(vB.z * 5.3 + sin(vB.y * 9.) * 2.) + .25 * sin(vB.z * 17. + vB.y * 13. + vB.x * 7.);
          float d = smoothstep(.25, -.62, vB.y) * mix(.55, 1., n);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .06, .04), d * .34); roughnessFactor = mix(roughnessFactor, .85, d * .7); }`);
    };
    m.customProgramCacheKey = () => "dusty";
    return m;
  }
  /** Windows reflect more at a shallow angle, as real glass does */
  function fresnel(m) {
    m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = mix(diffuseColor.a, .93, pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.5));\n#include <opaque_fragment>"); };
    m.customProgramCacheKey = () => "fresnel";
    return m;
  }
  const glow = (hex, k) => { const c = new T.Color(hex); return new T.MeshBasicMaterial({ color: c.multiplyScalar(k) }); };

  /* ---------------- Seat plan in metres ---------------- */
  function seatPlan(o) {
    const sp = SPEC[o.bus.type], ty = o.ty, rows = ty.rows;
    const len = FRONT_LEN + rows * sp.pitch + 1.14, zf = -len / 2;
    const span = (ty.left + ty.right) * sp.sw + sp.aisle, x0 = -span / 2;
    const aisleX = x0 + ty.left * sp.sw + sp.aisle / 2;
    const seats = {};
    o.layout.grid.forEach((row, r) => {
      if (r === o.layout.grid.length - 1) {
        const w = span / row.length;
        row.forEach((n, c) => { seats[n] = { n, x: x0 + (c + .5) * w, z: zf + FRONT_LEN + rows * sp.pitch + .44, w: Math.min(w, sp.sw), row: r + 1, kind: c === 0 || c === row.length - 1 ? "window" : "back", side: c < row.length / 2 ? "left" : "right" }; });
        return;
      }
      let c = 0;
      row.forEach((n, i) => {
        if (n === null) return;
        const left = i < ty.left, idx = left ? i : c++, count = left ? ty.left : ty.right;
        const x = left ? x0 + (i + .5) * sp.sw : x0 + ty.left * sp.sw + sp.aisle + (idx + .5) * sp.sw;
        const atWall = left ? idx === 0 : idx === count - 1, atAisle = left ? idx === count - 1 : idx === 0;
        seats[n] = { n, x, z: zf + FRONT_LEN + r * sp.pitch + sp.pitch / 2, w: sp.sw, row: r + 1, kind: atWall ? "window" : atAisle ? "aisle" : "middle", side: left ? "left" : "right" };
      });
    });
    return { sp, len, zf, zb: len / 2, aisleX, seats, doorZ: zf + 1.22 };
  }

  /* ---------------- Seats ---------------- */
  /** Seat parts by material, facing -z with the floor at y = 0 */
  function seatParts(P, amen) {
    const w = P.sp.sw - .03, plush = P.sp.plush, h = plush ? .68 : .62, tilt = plush ? .2 : .13;
    const cloth = [], shell = [], metal = [], cap = [], belt = [], red = [], usb = [], pipe = [];
    const back = [], backShell = [], backCap = [], backMetal = [], backUsb = [], backPipe = [];
    /* piping: a thin cord round a rounded rectangle */
    const cord = (cw, ch, r, plane) => {
      const pts = [], cx = cw / 2 - r, cy = ch / 2 - r;
      [[cx, cy, 0], [-cx, cy, 1], [-cx, -cy, 2], [cx, -cy, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= 3; i++) { const a = (q + i / 3) * Math.PI / 2; pts.push(plane(x + Math.cos(a) * r, y + Math.sin(a) * r)); } });
      return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), true), 44, .0055, 5, true);
    };
    const line = (a, b) => new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...a), new T.Vector3(...b)), 2, .004, 5);
    if (plush) {
      cloth.push(rbox(w, .1, .5, .04).translate(0, .4, 0));
      for (let i = 0; i < 4; i++) cloth.push(rbox(w * .64, .075, .122, .034).translate(0, .462, -.18 + i * .119));
      [-1, 1].forEach((s) => cloth.push(rbox(w * .19, .12, .49, .05).translate(s * w * .405, .46, 0)));
      back.push(rbox(w, h, .09, .045));
      for (let i = 0; i < 6; i++) back.push(rbox(w * .62, h * .128, .07, .032).translate(0, -h * .36 + i * h * .125, -.045));
      [-1, 1].forEach((s) => back.push(rbox(w * .2, h * .9, .13, .055).rotateY(s * .18).translate(s * w * .405, -.01, -.05), rbox(.07, .19, .12, .03).rotateY(s * .45).translate(s * w * .3, h / 2 + .05, -.06)));
      back.push(rbox(w * .6, .22, .11, .05).translate(0, h / 2 + .05, -.015));
      backCap.push(rbox(w * .5, .15, .09, .035).translate(0, h / 2 + .06, -.04));
      backShell.push(rbox(w * .92, h * .9, .045, .022).translate(0, -h * .05, .05));
      backShell.push(rbox(w * .74, .25, .022, .01, 1).translate(0, .1, .085), rbox(.07, .03, .02, .008, 1).translate(0, .235, .098));
      backMetal.push(new T.TorusGeometry(.036, .006, 6, 18).rotateX(1.3).translate(w * .27, -.06, .13), rbox(w * .7, .012, .02, .005, 1).translate(0, -.13, .085));
      for (let i = 0; i < 7; i++) backMetal.push(new T.BoxGeometry(.003, .13, .004).translate((i - 3) * w * .105, -.2, .086));
      shell.push(rbox(w * .9, .12, .46, .03, 1).translate(0, .31, 0));
      [-1, 1].forEach((s) => shell.push(rbox(.05, .05, .4, .022).translate(s * (w / 2 - .005), .63, .0), rbox(.035, .2, .07, .015, 1).translate(s * (w / 2 - .005), .53, .13)));
      metal.push(rbox(.06, .26, .06, .015, 1).translate(-w * .28, .13, .08), rbox(.06, .26, .06, .015, 1).translate(w * .28, .13, .08), rbox(w * .85, .03, .1, .012, 1).translate(0, .02, .08));
      pipe.push(cord(w * .93, .44, .06, (a, b) => [a, .455, b]));
      [-1, 1].forEach((k) => { pipe.push(line([k * w * .318, .505, -.21], [k * w * .318, .505, .22])); backPipe.push(line([k * w * .31, -h * .42, -.083], [k * w * .31, h * .44, -.083])); });
      backPipe.push(cord(w * .54, .165, .045, (a, b) => [a, b + h / 2 + .045, -.066]));
      backShell.push(rbox(w * .5, .05, .03, .012, 1).translate(0, h / 2 - .05, .075));
      if (amen.includes("recline")) metal.push(new T.CylinderGeometry(.018, .018, .03, 12).rotateZ(Math.PI / 2).translate(w / 2 + .012, .62, -.14));
    } else {
      cloth.push(rbox(w, .1, .46, .045).translate(0, .42, 0), rbox(w * .88, .05, .4, .025).translate(0, .462, -.01));
      back.push(rbox(w, h, .075, .036), rbox(w * .86, h * .36, .05, .024).translate(0, -h * .2, -.03), rbox(w * .86, h * .36, .05, .024).translate(0, h * .2, -.03));
      backShell.push(rbox(w * .98, h * .97, .03, .014).translate(0, 0, .04));
      backMetal.push(tube([[-w * .42, h * .3, .05], [-w * .42, h / 2 + .06, .05], [-w * .2, h / 2 + .1, .05], [w * .2, h / 2 + .1, .05], [w * .42, h / 2 + .06, .05], [w * .42, h * .3, .05]], .014));
      metal.push(tube([[-w * .4, .38, -.2], [-w * .4, .04, -.17], [-w * .4, .012, 0], [-w * .4, .04, .17], [-w * .4, .38, .2]], .016), tube([[w * .4, .38, -.2], [w * .4, .04, -.17], [w * .4, .012, 0], [w * .4, .04, .17], [w * .4, .38, .2]], .016));
      shell.push(rbox(w * .9, .04, .42, .015, 1).translate(0, .36, 0));
      pipe.push(cord(w * .97, .44, .05, (a, b) => [a, .462, b]));
      backPipe.push(cord(w * .97, h * .97, .05, (a, b) => [a, b, -.032]), line([-w * .42, 0, -.052], [w * .42, 0, -.052]));
      backShell.push(rbox(w * .5, .03, .02, .008, 1).translate(0, -h * .3, .06));
    }
    if (amen.includes("usb")) { backShell.push(rbox(.1, .045, .012, .005, 1).translate(-w * .25, -.08, plush ? .088 : .06)); backUsb.push(rbox(.022, .01, .006, .002, 1).translate(-w * .28, -.08, plush ? .097 : .069), rbox(.022, .01, .006, .002, 1).translate(-w * .22, -.08, plush ? .097 : .069)); }
    /* belt lying across the cushion */
    belt.push(rbox(w * .36, .008, .045, .003, 1).rotateZ(.1).translate(-w * .28, plush ? .512 : .495, .13), rbox(w * .3, .008, .045, .003, 1).rotateZ(-.12).translate(w * .3, plush ? .512 : .495, .13));
    red.push(rbox(.035, .022, .06, .008, 1).translate(w * .13, plush ? .512 : .5, .13));
    const place = (list) => (list.length ? merge(list).rotateX(tilt).translate(0, .46 + h / 2, .27) : null);
    const all = (a, b) => { const p = place(b), l = p ? a.concat(p) : a; return l.length ? merge(l) : null; };
    return { cloth: all(cloth, back), shell: all(shell, backShell), metal: all(metal, backMetal), cap: all(cap, backCap), belt: all(belt, []), red: all(red, []), usb: all(usb, backUsb), pipe: all(pipe, backPipe) };
  }

  /* ---------------- Bus ---------------- */
  function buildBus(o, P, scene, A) {
    const { len, zf, zb } = P, root = new T.Group(), roof = new T.Group(), plush = P.sp.plush, amen = o.bus.amen, night = A.tod === "night", lit = night ? 1 : A.tod === "golden" ? .6 : .3;
    scene.add(root); root.add(roof);
    BK = { uZ: { value: new T.Vector2(zf + .3, zb) }, uWin: { value: new T.Vector2() }, uW: { value: HW - .06 }, uSky: { value: night ? 0 : A.tod === "golden" ? .75 : .85 }, uOpen: { value: 0 } };
    const light = BK;
    /* small parts are collected per material and merged, so detail stays cheap to draw */
    const heap = new Map();
    const put = (m, g, x = 0, y = 0, z = 0, parent = root) => { const k = m.uuid + parent.uuid; if (!heap.has(k)) heap.set(k, { m, parent, list: [] }); heap.get(k).list.push(g.translate(x, y, z)); };
    const add = (geo, m, x = 0, y = 0, z = 0, parent = root, shadow = true) => {
      const me = new T.Mesh(geo, m); me.position.set(x, y, z);
      me.castShadow = shadow; me.receiveShadow = shadow; parent.add(me); return me;
    };
    const paint = dusty(new T.MeshPhysicalMaterial({ color: o.bus.op.color, roughness: .34, metalness: .28, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide }));
    const white = new T.MeshPhysicalMaterial({ color: "#eef1f3", roughness: .4, clearcoat: .8, clearcoatRoughness: .1 });
    const gloss = new T.MeshPhysicalMaterial({ color: "#0a0d10", roughness: .2, clearcoat: 1, clearcoatRoughness: .03 });
    const rubber = mat("#15171a", .85), dark = mat("#1c2126", .6), chrome = mat("#d5dade", .16, { metalness: 1 }), alu = mat("#aeb4ba", .32, { metalness: .9 });
    const liner = inMat("#d9d5cb", .8), trim = inMat("#8f8a80", .85), plastic = inMat("#2a2f35", .55), seam = mat("#05070a", .8);
    const glassOut = fresnel(new T.MeshPhysicalMaterial({ color: "#0b151b", roughness: .02, metalness: 0, transparent: true, opacity: .3, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.4 }));
    const glassIn = new T.MeshStandardMaterial({ color: "#ffffff", roughness: .02, transparent: true, opacity: .04, depthWrite: false });

    /* curved outline of the body */
    const bow = (x, d, n) => { const k = Math.min(1, Math.abs(x) / OW); return d * (1 - Math.pow(Math.max(0, 1 - Math.pow(k, n)), 1 / n)); };
    const topY = (x) => { const e = Math.abs(x) - (OW - ROOF_R); return WALL_TOP + (e <= 0 ? ROOF_R + .05 * (1 - Math.pow(x / (OW - ROOF_R), 2)) : Math.sqrt(Math.max(0, ROOF_R * ROOF_R - e * e))); };
    const nose = (y, d) => { const k = clamp((y - 1.95) / (WALL_TOP + ROOF_R - 1.95), 0, .995); return d * (1 - Math.sqrt(1 - k * k)); };
    const frontZ = (x, y) => zf + bow(x, BOW_F, 3) + (y - SKIRT) * SHEAR + nose(y, .3);
    const rearZ = (x, y) => zb - bow(x, BOW_R, 3.4) - nose(y, .22);

    /* side walls: outline with wheel arches, window and door cut-outs */
    const axF = zf + 2.62, axR = zb - 2.6;
    const winStart = zf + 1.86, winEnd = zb - .42, nWin = Math.max(4, Math.round((winEnd - winStart) / 1.5)), winW = (winEnd - winStart) / nWin;
    light.uWin.value.set(winStart, winW);
    const hole = (s, z0, z1, y0, y1, r = .09) => {
      const p = new T.Path(), a = -z1, b = -z0;
      p.moveTo(a + r, y0); p.lineTo(b - r, y0); p.quadraticCurveTo(b, y0, b, y0 + r); p.lineTo(b, y1 - r); p.quadraticCurveTo(b, y1, b - r, y1);
      p.lineTo(a + r, y1); p.quadraticCurveTo(a, y1, a, y1 - r); p.lineTo(a, y0 + r); p.quadraticCurveTo(a, y0, a + r, y0);
      s.holes.push(p);
    };
    const windows = (s, isLeft) => {
      for (let i = 0; i < nWin; i++) hole(s, winStart + i * winW + .045, winStart + (i + 1) * winW - .045, WIN_Y0, WIN_Y1);
      if (!isLeft) hole(s, zf + .84, zf + 1.72, .75, WIN_Y1);
    };
    const sideShape = (isLeft, ex = OW) => {
      const s = new T.Shape(), R = .6;
      s.moveTo(-rearZ(ex, SKIRT), SKIRT); s.lineTo(-axR - R, SKIRT); s.absarc(-axR, SKIRT, R, Math.PI, 0, true);
      s.lineTo(-axF - R, SKIRT); s.absarc(-axF, SKIRT, R, Math.PI, 0, true);
      s.lineTo(-frontZ(ex, SKIRT), SKIRT);
      for (let i = 1; i <= 8; i++) { const y = mix(SKIRT, WALL_TOP, i / 8); s.lineTo(-frontZ(ex, y), y); }
      for (let i = 8; i >= 0; i--) { const y = mix(SKIRT, WALL_TOP, i / 8); s.lineTo(-rearZ(ex, y), y); }
      windows(s, isLeft);
      if (isLeft) hole(s, P.doorZ - .47, P.doorZ + .47, -.4, 1.98, .06);
      return s;
    };
    const belt = (isLeft) => {
      const s = new T.Shape(), a = -(winEnd + .07), b = -(isLeft ? winStart - .06 : zf + .72), y0 = WIN_Y0 - .07, y1 = WIN_Y1 + .1;
      s.moveTo(a, y0); s.lineTo(b, y0); s.lineTo(b, y1); s.lineTo(a, y1); s.lineTo(a, y0);
      windows(s, isLeft); return s;
    };
    const mid = (axF + axR) / 2, decalLen = axR - axF - 1.36;
    const livery = (sd) => canvasTex(2048, Math.round(2048 * 1.3 / decalLen), (c, w, h) => {
      const base = new T.Color(o.bus.op.color), hi = base.clone().lerp(new T.Color("#ffffff"), .45).getStyle(), lo = base.clone().multiplyScalar(.35).getStyle();
      if (sd > 0) { c.translate(w, 0); c.scale(-1, 1); }
      const swoosh = (color, y0, th) => { c.fillStyle = color; c.beginPath(); c.moveTo(0, h * y0); c.bezierCurveTo(w * .35, h * (y0 + .3), w * .6, h * (y0 - .35), w, h * (y0 - .42)); c.lineTo(w, h * (y0 - .42 + th)); c.bezierCurveTo(w * .62, h * (y0 - .33 + th), w * .35, h * (y0 + .34 + th * .2), 0, h * (y0 + .01)); c.fill(); };
      swoosh(lo, .74, .34); swoosh(hi, .82, .2); swoosh("#ffffff", .9, .1);
      if (sd > 0) { c.setTransform(1, 0, 0, 1, 0, 0); }
      c.fillStyle = "#fff"; c.font = `800 ${h * .27}px 'Plus Jakarta Sans', sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = h * .03; c.shadowOffsetY = h * .012; c.fillText(o.bus.op.name, w / 2, h * .34, w * .7);
    });
    const gy = (WIN_Y0 + WIN_Y1) / 2;
    const curtainM = inMat("#7d3a43", .95, { side: T.DoubleSide });
    const tyre = new T.LatheGeometry([[.29, -.14], [.44, -.155], [.49, -.13], [.505, -.08], [.505, .08], [.49, .13], [.44, .155], [.29, .14]].map((p) => new T.Vector2(...p)), 40).rotateZ(Math.PI / 2);
    const rim = merge([new T.LatheGeometry([[.02, .07], [.11, .075], [.13, .03], [.2, .01], [.26, .05], [.295, .13], [.3, .145]].map((p) => new T.Vector2(...p)), 32).rotateZ(-Math.PI / 2)].concat(Array.from({ length: 10 }, (_, i) => new T.CylinderGeometry(.014, .014, .03, 6).rotateZ(Math.PI / 2).translate(.06, Math.cos(i * .6283) * .165, Math.sin(i * .6283) * .165))));
    [-1, 1].forEach((sd) => {
      const left = sd < 0, shape = sideShape(left);
      add(new T.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: false, curveSegments: 14 }).rotateY(Math.PI / 2), [paint, rubber], sd > 0 ? HW - .02 : -HW - .02);
      add(new T.ExtrudeGeometry(sideShape(left, HW - .02), { depth: .05, bevelEnabled: false, curveSegments: 8 }).rotateY(Math.PI / 2), liner, sd > 0 ? HW - .075 : -HW + .025);
      add(new T.ExtrudeGeometry(belt(left), { depth: .006, bevelEnabled: false, curveSegments: 8 }).rotateY(Math.PI / 2), gloss, sd > 0 ? HW + .02 : -HW - .026, 0, 0, root, false);
      const g0 = left ? winStart - .06 : zf + .72, g1 = winEnd + .07, pl = new T.PlaneGeometry(g1 - g0, WIN_Y1 - WIN_Y0 + .17);
      add(pl, glassOut, sd * (HW + .03), gy + .015, (g0 + g1) / 2, root, false).rotation.y = sd * Math.PI / 2;
      add(pl, glassIn, sd * (HW - .08), gy + .015, (g0 + g1) / 2, root, false).rotation.y = -sd * Math.PI / 2;
      /* livery, luggage doors, trim */
      add(new T.PlaneGeometry(decalLen, 1.3), new T.MeshPhysicalMaterial({ map: livery(sd), transparent: true, depthWrite: false, roughness: .34, clearcoat: 1, clearcoatRoughness: .05 }), sd * (HW + .024), .12, mid, root, false).rotation.y = sd * Math.PI / 2;
      for (let i = 0; i <= 3; i++) add(new T.BoxGeometry(.004, .56, .008), seam, sd * (HW + .022), -.23, mix(axF + .72, axR - .72, i / 3), root, false);
      add(new T.BoxGeometry(.004, .008, decalLen), seam, sd * (HW + .022), .05, mid, root, false);
      for (let i = 0; i < 3; i++) add(rbox(.02, .03, .12, .008, 1), chrome, sd * (HW + .026), -.06, mix(axF + .72, axR - .72, (i + .5) / 3));
      add(new T.BoxGeometry(.03, .07, axR - axF - 1.22), rubber, sd * (HW + .012), SKIRT + .035, mid);
      add(rbox(.02, .05, .12, .01, 1), glow("#ff9b21", 1.2), sd * (HW + .02), .55, axF - .9, root, false);
      [axF, axR].forEach((z) => {
        add(tyre, rubber, sd * (HW - .17), -FLOOR_H + .505, z); add(rim, alu, sd * (HW - .17), -FLOOR_H + .505, z).rotation.y = sd > 0 ? 0 : Math.PI;
        const arch = new T.TorusGeometry(.6, .022, 8, 30, Math.PI).rotateY(Math.PI / 2); add(arch, rubber, sd * (HW + .015), SKIRT, z);
        add(sheet(16, 1, (u, v) => [mix(HW - .5, HW - .01, v) * sd, SKIRT + Math.sin(u * Math.PI) * .62, z + Math.cos(u * Math.PI) * .62]), mat("#0c0e10", .95, { side: T.DoubleSide }), 0, 0, 0, root, false);
      });
      /* window rubbers, sill and curtains seen from inside */
      add(rbox(.05, .035, winEnd - winStart, .015, 1), trim, sd * (HW - .1), WIN_Y0 - .03, (winStart + winEnd) / 2);
      add(rbox(.03, .6, winEnd - winStart, .012, 1), inMat("#6f747c", .95), sd * (HW - .085), .36, (winStart + winEnd) / 2);
      if (plush) {
        for (let i = 0; i <= nWin; i++) {
          const z0 = winStart + i * winW, wd = i === 0 || i === nWin ? .12 : .2;
          add(sheet(24, 1, (u, v) => [sd * (HW - .12 + Math.sin(u * 34) * .016), mix(WIN_Y0 - .05, WIN_Y1 + .06, v), z0 + (u - .5) * wd]), curtainM);
        }
        add(rbox(.05, .07, winEnd - winStart, .015, 1), curtainM, sd * (HW - .115), WIN_Y1 + .06, (winStart + winEnd) / 2);
      }
      /* mirrors */
      add(tube([[sd * (HW - .25), 2.1, zf + .28], [sd * (HW + .1), 2.12, zf + .02], [sd * (HW + .2), 1.98, zf - .1], [sd * (HW + .2), 1.8, zf - .1]], .022), gloss);
      add(rbox(.2, .4, .11, .05), gloss, sd * (HW + .2), 1.6, zf - .1);
      add(new T.PlaneGeometry(.16, .33), mat("#c8d4dc", .03, { metalness: 1 }), sd * (HW + .2), 1.6, zf - .043, root, false);
    });

    /* front */
    /* more points towards the rounded corners */
    const bend = (x0, x1, u) => OW * Math.sin(mix(Math.asin(clamp(x0 / OW, -1, 1)), Math.asin(clamp(x1 / OW, -1, 1)), u)), IN = OW - .012;
    const span = (x0, x1, y0, y1, off) => (u, v) => { const x = bend(x0, x1, u), top = y1 === "top" ? topY(x) : y1, y = mix(y0, top, v); return [x, y, frontZ(x, y) + off]; };
    add(sheet(40, 10, span(-OW, OW, SKIRT, .62, 0), true), paint);
    [[-OW, -1.12], [1.12, OW]].forEach(([a, b]) => add(sheet(12, 8, span(a, b, .62, 1.98, 0), true), gloss));
    add(sheet(40, 10, span(-OW, OW, 1.98, "top", 0), true), gloss);
    add(sheet(30, 8, span(-1.13, 1.13, .6, 2, .004), true), glassOut, 0, 0, 0, root, false);
    add(sheet(30, 6, span(-IN, IN, SKIRT + .1, .64, .06)), liner);
    add(sheet(40, 6, (u, v) => { const x = bend(-IN, IN, u), y = mix(1.97, Math.min(2.42, topY(x) - .01), v); return [x, y, frontZ(x, y) + .05]; }), liner);
    [[-IN, -1.1], [1.1, IN]].forEach(([a, b]) => add(sheet(14, 6, span(a, b, .6, 2, .05)), liner));
    /* grille, lamps, bumper, badge, wipers */
    add(sheet(30, 4, span(-.62, .62, -.02, .3, -.012), true), gloss);
    for (let i = 0; i < 4; i++) add(sheet(24, 1, span(-.56, .56, .03 + i * .065, .045 + i * .065, -.02), true), chrome);
    add(sheet(30, 3, span(-OW + .02, OW - .02, SKIRT - .02, -.22, -.035), true), dark);
    add(sheet(30, 1, span(-.9, .9, -.2, -.185, -.04), true), chrome);
    const lampGlass = new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: .02, transparent: true, opacity: .16, depthWrite: false, clearcoat: 1 });
    const beam = glow("#fff4df", night ? 9 : 2.2), drl = glow("#f3f8ff", night ? 5 : 2.6), amber = glow("#ff8a1a", .8);
    [-1, 1].forEach((sd) => {
      const a = sd > 0 ? .66 : -1.24, b = sd > 0 ? 1.24 : -.66;
      add(sheet(20, 4, span(a, b, -.14, .2, -.01), true), gloss);
      add(sheet(20, 1, span(a + .03, b - .03, .165, .185, -.018), true), drl, 0, 0, 0, root, false);
      add(sheet(20, 1, span(a + .05, b - .05, -.12, -.1, -.018), true), amber, 0, 0, 0, root, false);
      [.8, 1.0].forEach((x) => {
        const y = .035, z = frontZ(x, y) - .02;
        add(new T.TorusGeometry(.078, .014, 10, 28), chrome, sd * x, y, z); add(new T.SphereGeometry(.066, 20, 12).scale(1, 1, .5), beam, sd * x, y, z, root, false);
      });
      add(sheet(20, 4, span(a, b, -.15, .21, -.045), true), lampGlass, 0, 0, 0, root, false);
      add(new T.TorusGeometry(.05, .01, 8, 20), chrome, sd * .86, -.36, frontZ(.86, -.36) - .045); add(new T.CircleGeometry(.045, 20).rotateY(Math.PI), glow("#fff1d0", night ? 3 : .9), sd * .86, -.36, frontZ(.86, -.36) - .042, root, false);
      add(tube([[sd * .1, .62, frontZ(.1, .62) - .03], [sd * .5, .78, frontZ(.5, .78) - .035], [sd * .85, .95, frontZ(.85, .95) - .03]], .01), rubber);
    });
    const plate = canvasTex(512, 128, (c, w, h) => { c.fillStyle = "#f6f6f2"; c.fillRect(0, 0, w, h); c.strokeStyle = "#222"; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = "#111"; c.font = "700 84px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.bus.busNo, w / 2, h / 2 + 4); });
    add(new T.PlaneGeometry(.52, .13).rotateY(Math.PI), mat("#fff", .5, { map: plate }), 0, -.36, frontZ(0, -.36) - .045, root, false);
    add(new T.PlaneGeometry(.52, .13), mat("#fff", .5, { map: plate }), 0, .42, zb + .012, root, false);
    const sign = canvasTex(1024, 128, (c, w, h) => {
      c.fillStyle = "#070809"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffad26"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "800 78px 'Plus Jakarta Sans', 'Noto Sans Sinhala', sans-serif"; c.fillText(o.route, w / 2, h / 2 + 4, w - 40);
      c.fillStyle = "rgba(0,0,0,.45)"; for (let i = 0; i < w; i += 5) c.fillRect(i, 0, 1.4, h); for (let j = 0; j < h; j += 5) c.fillRect(0, j, w, 1.4);
    });
    const signM = new T.MeshBasicMaterial({ map: sign }); signM.color.multiplyScalar(night ? 2 : 1.5);
    add(sheet(24, 2, (u, v) => { const x = mix(.95, -.95, u), y = mix(2.03, 2.27, v); return [x, y, frontZ(x, y) - .006]; }), signM, 0, 0, 0, root, false);

    /* rear */
    const rspan = (x0, x1, y0, y1, off) => (u, v) => { const x = bend(x0, x1, u), top = y1 === "top" ? topY(x) : y1, y = mix(y0, top, v); return [x, y, rearZ(x, y) + off]; };
    add(sheet(40, 8, rspan(-OW, OW, SKIRT, 1.0, 0)), paint);
    [[-OW, -1.0], [1.0, OW]].forEach(([a, b]) => add(sheet(12, 4, rspan(a, b, 1, 1.8, 0)), gloss));
    add(sheet(40, 10, rspan(-OW, OW, 1.8, "top", 0)), paint);
    add(sheet(24, 4, rspan(-1.02, 1.02, .97, 1.83, .004)), glassOut, 0, 0, 0, root, false);
    add(sheet(30, 4, rspan(-IN, IN, SKIRT + .1, 1.01, -.05), true), liner);
    add(sheet(40, 6, (u, v) => { const x = bend(-IN, IN, u), y = mix(1.75, Math.min(2.42, topY(x) - .01), v); return [x, y, rearZ(x, y) - .05]; }, true), liner);
    [[-IN, -.99], [.99, IN]].forEach(([a, b]) => add(sheet(14, 4, rspan(a, b, 1, 1.8, -.05), true), liner));
    add(sheet(30, 3, rspan(-OW + .02, OW - .02, SKIRT - .02, -.25, .03)), dark);
    const tail = glow("#ff1a22", night ? 3 : 1.1);
    [-1, 1].forEach((sd) => {
      const a = sd > 0 ? .98 : -1.22, b = sd > 0 ? 1.22 : -.98;
      add(sheet(10, 6, rspan(a, b, -.1, .75, .008)), gloss);
      [[.45, .7, tail], [.2, .4, glow("#ff8a1a", .8)], [-.05, .15, tail]].forEach(([y0, y1, m]) => add(sheet(10, 2, rspan(a + .03, b - .03, y0, y1, .014)), m, 0, 0, 0, root, false));
    });
    for (let i = 0; i < 5; i++) add(sheet(20, 1, rspan(-.7, .7, -.1 + i * .06, -.075 + i * .06, .008)), seam, 0, 0, 0, root, false);

    /* door: slides back when the camera walks in */
    const doorG = new T.Group(); doorG.position.set(-HW - .02, 0, P.doorZ); root.add(doorG);
    const ds = new T.Shape(); ds.moveTo(-.46, -.39); ds.lineTo(.46, -.39); ds.lineTo(.46, 1.97); ds.lineTo(-.46, 1.97); ds.lineTo(-.46, -.39);
    const dh = new T.Path(); dh.moveTo(-.38, -.1); dh.lineTo(.38, -.1); dh.lineTo(.38, 1.88); dh.lineTo(-.38, 1.88); dh.lineTo(-.38, -.1); ds.holes.push(dh);
    add(new T.ExtrudeGeometry(ds, { depth: .04, bevelEnabled: false }).rotateY(Math.PI / 2), gloss, -.01, 0, 0, doorG);
    add(new T.PlaneGeometry(.78, 2).rotateY(-Math.PI / 2), glassOut, -.012, .89, 0, doorG, false);
    add(tube([[.05, .5, .3], [.09, .55, .3], [.09, 1.35, .3], [.05, 1.4, .3]], .014), chrome, 0, 0, 0, doorG);
    add(rbox(.42, .07, .9, .02, 1), plastic, -HW + .14, -.36, P.doorZ); add(rbox(.5, .07, .9, .02, 1), plastic, -HW + .34, -.17, P.doorZ);
    [[-HW - .05, -.325], [-HW + .1, -.135]].forEach(([x, y]) => add(new T.BoxGeometry(.03, .008, .86), mat("#f4c321", .6), x, y, P.doorZ, root, false));
    add(tube([[-HW + .12, -.1, P.doorZ + .53], [-HW + .14, .9, P.doorZ + .53], [-HW + .14, 1.9, P.doorZ + .53]], .017), chrome);

    /* floor */
    const floorM = inMat("#b5aca2", .5, { map: photo(A.img.floor, 1.6, len / 1.5), envMapIntensity: .5 });
    add(new T.BoxGeometry(2 * HW - .06, .06, len - BOW_F * 2), [plastic, plastic, floorM, dark, dark, dark], 0, -.03, .06);
    add(new T.BoxGeometry(1.5, .34, len - 1.2), rubber, 0, -.36, .1);
    add(new T.PlaneGeometry(P.sp.aisle - .06, len - FRONT_LEN - 1).rotateX(-Math.PI / 2), inMat("#3a4048", .95, { map: photo(A.img.fabric, 2, 60, { mirror: true }) }), P.aisleX, .004, (FRONT_LEN - 1) / 2, root, false);
    const led = glow(plush ? "#59b8ff" : "#ffd88a", plush ? .5 + lit * 1.6 : .3 + lit);
    [-1, 1].forEach((sd) => add(new T.BoxGeometry(.012, .012, len - FRONT_LEN - 1), led, P.aisleX + sd * (P.sp.aisle / 2 - .02), .008, (FRONT_LEN - 1) / 2, root, false));

    /* roof, ceiling, luggage racks and lights (lifted off in the layout view) */
    const prof = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push([-OW + ROOF_R - Math.cos(a) * ROOF_R, WALL_TOP + Math.sin(a) * ROOF_R]); }
    for (let i = 1; i < 12; i++) { const x = mix(-(OW - ROOF_R), OW - ROOF_R, i / 12); prof.push([x, topY(x)]); }
    for (let i = 10; i >= 0; i--) { const a = (i / 10) * Math.PI / 2; prof.push([OW - ROOF_R + Math.cos(a) * ROOF_R, WALL_TOP + Math.sin(a) * ROOF_R]); }
    const roofMats = [];
    const rm = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; roofMats.push(c); return c; };
    const rWhite = rm(white), rLiner = rm(inMat("#f1eee7", .95, { map: photo(A.img.fabric, 9, len * 3.4, { mirror: true }), side: T.DoubleSide, envMapIntensity: .3, emissive: "#efeae0", emissiveIntensity: night ? .05 : .2 })), rDark = rm(plastic), rRack = rm(inMat("#d4d1ca", .55, { envMapIntensity: .4, emissive: "#efeae0", emissiveIntensity: night ? .02 : .07 })), rChrome = rm(chrome), rGloss = rm(gloss);
    const lampK = plush ? .55 + lit * 1.5 : .45 + lit * 1.3, rLight = rm(glow("#fff1d6", lampK)), rMood = rm(glow("#57b4ff", .35 + lit * 1.3));
    add(sheet(prof.length - 1, 2, (u, v) => { const [x, y] = prof[Math.round(u * (prof.length - 1))]; return [x, y, mix(frontZ(x, y) - .004, rearZ(x, y) + .004, v)]; }, true), rWhite, 0, 0, 0, roof);
    /* ceiling: reaches into both side walls and both end panels, so no daylight shows at the edges */
    const cw = HW - .04;
    add(sheet(40, 2, (u, v) => { const x = mix(-cw, cw, u), y = WALL_TOP + .2 - Math.pow(Math.abs(x) / cw, 6) * .24; return [x, y, mix(frontZ(x, y) + .02, rearZ(x, y) - .02, v)]; }), rLiner, 0, 0, 0, roof);
    if (amen.includes("ac")) {
      add(rbox(1.8, .24, 2.3, .11), rWhite, 0, WALL_TOP + .37, zf + len * .4, roof);
      [-.5, .5].forEach((z) => { add(new T.CylinderGeometry(.3, .32, .03, 32), rDark, 0, WALL_TOP + .5, zf + len * .4 + z, roof); for (let i = 1; i < 4; i++) add(new T.TorusGeometry(i * .08, .006, 6, 28).rotateX(Math.PI / 2), rChrome, 0, WALL_TOP + .518, zf + len * .4 + z, roof, false); });
    }
    add(rbox(.6, .05, .6, .02), rGloss, 0, WALL_TOP + ROOF_R + .02, zb - len * .22, roof);
    const cabLen = len - FRONT_LEN - .3, cabZ = zb - cabLen / 2 - .2;
    [-1, 1].forEach((sd) => {
      if (plush) {
        const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(.4, 0); sh.quadraticCurveTo(.46, .01, .46, .08); sh.quadraticCurveTo(.44, .26, .34, .36); sh.lineTo(0, .36); sh.lineTo(0, 0);
        const g = new T.ExtrudeGeometry(sh, { depth: cabLen, bevelEnabled: false, curveSegments: 10 });
        if (sd < 0) g.translate(0, 0, -cabLen / 2); else g.rotateY(Math.PI).translate(0, 0, cabLen / 2);
        add(g, rRack, sd * (HW - .07), 1.82, cabZ, roof);
        add(new T.BoxGeometry(.02, .02, cabLen), rMood, sd * (HW - .4), 2.2, cabZ, roof, false);
      } else {
        add(rbox(.4, .03, cabLen, .012, 1), rRack, sd * (HW - .28), 1.84, cabZ, roof);
        [1.9, 1.97].forEach((y) => add(new T.CylinderGeometry(.011, .011, cabLen, 8).rotateX(Math.PI / 2), rChrome, sd * (HW - .5), y, cabZ, roof));
        for (let z = cabZ - cabLen / 2 + .1; z < cabZ + cabLen / 2; z += 1.3) add(tube([[sd * (HW - .12), 1.84, z], [sd * (HW - .5), 1.84, z], [sd * (HW - .5), 2.0, z], [sd * (HW - .46), 2.34, z]], .012, 14), rChrome, 0, 0, 0, roof);
        add(new T.CylinderGeometry(.016, .016, cabLen, 10).rotateX(Math.PI / 2), rChrome, P.aisleX + sd * .2, 1.98, cabZ, roof);
      }
      add(rbox(.13, .02, cabLen - .2, .008, 1), rLight, sd * .36, WALL_TOP + .19, cabZ, roof, false);
      /* vents and reading lamps over every row */
      for (let z = zf + FRONT_LEN + .35; z < zb - .4; z += P.sp.pitch) {
        add(rbox(.16, .02, .34, .01, 1), rDark, sd * (HW - .3), 1.812, z, roof, false);
        [-.11, .11].forEach((dz) => { if (amen.includes("ac")) add(new T.TorusGeometry(.032, .01, 8, 20).rotateX(Math.PI / 2), rChrome, sd * (HW - .3), 1.8, z + dz, roof, false); });
        add(new T.CylinderGeometry(.02, .02, .012, 14), rLight, sd * (HW - .3), 1.8, z, roof, false);
      }
    });

    /* driver area */
    add(sheet(30, 8, (u, v) => { const x = mix(-1.18, 1.18, u), k = v * 1.5; return k < 1 ? [x, mix(.02, .66 + .05 * Math.cos(x * 2.4), k), zf + .9 - k * .1 - (Math.abs(x - .72) < .42 ? .03 : 0)] : [x, .68 + .05 * Math.cos(x * 2.4), zf + .8 - (k - 1) * .8]; }, true), mat("#23272c", .7, { side: T.DoubleSide, envMapIntensity: .4 }));
    const dial = canvasTex(512, 200, (c, w, h) => {
      c.fillStyle = "#05070a"; c.fillRect(0, 0, w, h);
      [[128, 160], [384, 160]].forEach(([x]) => { c.strokeStyle = "#dfe8ee"; c.lineWidth = 4; c.beginPath(); c.arc(x, 112, 78, Math.PI * .8, Math.PI * 2.2); c.stroke(); for (let i = 0; i <= 10; i++) { const a = Math.PI * (.8 + i * .14); c.beginPath(); c.moveTo(x + Math.cos(a) * 64, 112 + Math.sin(a) * 64); c.lineTo(x + Math.cos(a) * 76, 112 + Math.sin(a) * 76); c.stroke(); } c.strokeStyle = "#ff5a2a"; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 112); c.lineTo(x - 46, 80); c.stroke(); });
      c.fillStyle = "#31d17c"; c.fillRect(232, 96, 48, 30);
    });
    const dialM = new T.MeshBasicMaterial({ map: dial }); dialM.color.multiplyScalar(.5 + lit * .6);
    add(rbox(.62, .22, .06, .03), plastic, .72, .86, zf + .74).rotation.x = -.5;
    add(new T.PlaneGeometry(.54, .17), dialM, .72, .872, zf + .775, root, false).rotation.x = -.5;
    const wheelG = new T.Group(); wheelG.position.set(.72, .88, zf + 1.02); wheelG.rotation.x = -1.0; root.add(wheelG);
    add(new T.TorusGeometry(.23, .02, 12, 40), plastic, 0, 0, 0, wheelG); add(new T.CylinderGeometry(.07, .08, .05, 20).rotateX(Math.PI / 2), plastic, 0, 0, -.02, wheelG);
    [0, 2.2, 4.1].forEach((a) => add(rbox(.2, .035, .02, .008, 1).translate(.12, 0, 0).rotateZ(a), plastic, 0, 0, -.01, wheelG));
    add(new T.CylinderGeometry(.03, .045, .4, 12), plastic, .72, .74, zf + .9).rotation.x = .55;
    add(tube([[.3, .0, zf + 1.25], [.3, .45, zf + 1.2], [.31, .58, zf + 1.15]], .012), chrome); add(new T.SphereGeometry(.035, 14, 10), plastic, .31, .6, zf + 1.14);
    add(rbox(.34, .11, .04, .02), plastic, .16, 1.88, zf + .72, roof);
    const rightIn = P.aisleX + P.sp.aisle / 2, leftIn = P.aisleX - P.sp.aisle / 2, partM = inMat("#8d7f6c", .55), barM = chrome;
    [[rightIn, HW - .1], [-HW + .1, leftIn]].forEach(([a, b]) => {
      add(rbox(b - a, .85, .045, .018, 1), partM, (a + b) / 2, .43, zf + FRONT_LEN - .14);
      add(tube([[a + .04, .1, zf + FRONT_LEN - .14], [a + .04, 1.02, zf + FRONT_LEN - .14], [a + .12, 1.08, zf + FRONT_LEN - .14], [b - .12, 1.08, zf + FRONT_LEN - .14], [b - .04, 1.02, zf + FRONT_LEN - .14], [b - .04, .1, zf + FRONT_LEN - .14]], .016, 40), barM);
    });
    if (amen.includes("tv")) {
      const scr = canvasTex(512, 288, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#12c3ff"); g.addColorStop(.6, "#0a49e0"); g.addColorStop(1, "#041a5e"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "800 62px 'Plus Jakarta Sans', sans-serif"; c.textAlign = "center"; c.fillText("Aasana.lk", w / 2, h / 2 + 20); });
      add(rbox(.82, .49, .05, .02), rGloss, P.aisleX, 2.0, zf + 1.6, roof);
      add(new T.PlaneGeometry(.76, .43), rm(new T.MeshBasicMaterial({ map: scr })), P.aisleX, 2.0, zf + 1.627, roof, false);
    }

    /* seats */
    const list = Object.values(P.seats), parts = seatParts(P, amen);
    /* upholstery is darker in the fold, underneath and low down, and a little worn on top */
    { const p = parts.cloth.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), st = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; const v = mix(.5, 1, st(.34, .47, y)) * mix(.48, 1, st(.0, .15, Math.hypot(y - .5, z - .21))) * (1 + .1 * st(.16, 0, Math.hypot(p.getX(i), z + .06)) * (y > .45 && y < .55 ? 1 : 0)); c.push(v, v, v); } parts.cloth.setAttribute("color", new T.Float32BufferAttribute(c, 3)); }
    const rep = plush ? 2.6 : 5;
    const clothM = inMat("#ffffff", plush ? .46 : .9, { map: photo(plush ? A.img.leather : A.img.fabric, rep, rep, { mirror: true }), normalMap: photo(plush ? A.img.leatherN : A.img.fabricN, rep, rep, { mirror: true, data: true }), normalScale: new T.Vector2(.9, .9), envMapIntensity: plush ? .85 : .72 });
    const seatMats = { cloth: clothM, shell: inMat(plush ? "#555b64" : "#7b828b", .5), metal: mat("#b9bec4", .28, { metalness: .9, envMapIntensity: .6 }), cap: inMat("#e9e5db", .95, { map: photo(A.img.fabric, 6, 6, { mirror: true }) }), belt: inMat("#262a2f", .9), red: inMat("#c0202a", .4), usb: glow("#3fa9ff", 1.2) };
    clothM.vertexColors = true; baked(clothM, true); seatMats.pipe = inMat("#cfc8b8", .75);
    const dummy = new T.Object3D(), col = new T.Color(), driver = { x: .72, z: zf + 1.6, w: P.sp.sw };
    Object.keys(parts).forEach((k) => {
      if (!parts[k]) return;
      const m = new T.InstancedMesh(parts[k], seatMats[k], list.length + 1);
      list.concat(driver).forEach((s, i) => {
        dummy.position.set(s.x, 0, s.z); dummy.scale.set(s.w / P.sp.sw, 1, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
        if (k === "cloth") m.setColorAt(i, col.set(s === driver ? "#1d2126" : COLORS[o.seats.includes(s.n) ? "sel" : o.bus.booked[s.n] || "free"]));
      });
      m.castShadow = k !== "belt" && k !== "usb" && k !== "pipe"; m.receiveShadow = true; m.frustumCulled = false; root.add(m);
    });
    /* soft shadow on the floor under each seat */
    const blob = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    const blobM = new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, fog: false });
    const blobs = new T.InstancedMesh(new T.PlaneGeometry(P.sp.sw * 1.35, .85).rotateX(-Math.PI / 2), blobM, list.length);
    list.forEach((s, i) => { dummy.position.set(s.x, .012, s.z + .06); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); blobs.setMatrixAt(i, dummy.matrix); });
    root.add(blobs);
    const under = canvasTex(256, 512, (c, w, h) => { c.shadowColor = "rgba(0,0,0,.85)"; c.shadowBlur = 44; c.shadowOffsetX = 1000; c.fillRect(44 - 1000, 44, w - 88, h - 88); });
    const us = new T.Mesh(new T.PlaneGeometry(4, len * 1.16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: under, transparent: true, depthWrite: false, fog: false })); us.position.set(0, -FLOOR_H + .025, 0); root.add(us);

    /* seat numbers on the cushions, all from one texture */
    const N = 8, cell = 64;
    const atlas = canvasTex(N * cell, N * cell, (c) => {
      c.fillStyle = "rgba(255,255,255,.92)"; c.font = "800 34px 'Plus Jakarta Sans', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      list.forEach((s, i) => c.fillText(s.n, (i % N + .5) * cell, (Math.floor(i / N) + .5) * cell));
    });
    const np = [], nu = [];
    list.forEach((s, i) => {
      const k = .12, u0 = (i % N) / N, u1 = u0 + 1 / N, v1 = 1 - Math.floor(i / N) / N, v0 = v1 - 1 / N, z = s.z - .06;
      [[-k, k, u0, v0], [k, k, u1, v0], [k, -k, u1, v1], [-k, k, u0, v0], [k, -k, u1, v1], [-k, -k, u0, v1]].forEach(([dx, dz, u, v]) => { np.push(s.x + dx, plush ? .508 : .495, z + dz); nu.push(u, v); });
    });
    const ng = new T.BufferGeometry();
    ng.setAttribute("position", new T.Float32BufferAttribute(np, 3)); ng.setAttribute("uv", new T.Float32BufferAttribute(nu, 2));
    root.add(new T.Mesh(ng, new T.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false })));

    /* pins above the chosen seats */
    const pins = {};
    o.seats.forEach((n) => {
      const tex = canvasTex(128, 160, (c) => {
        const pg = c.createLinearGradient(0, 0, 128, 160); pg.addColorStop(0, "#19c4ff"); pg.addColorStop(1, "#0a3fd6"); c.fillStyle = pg; c.beginPath(); c.arc(64, 60, 54, Math.PI * .82, Math.PI * .18); c.lineTo(64, 154); c.closePath(); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 60, 40, 0, 7); c.fill();
        c.fillStyle = "#0f1d2b"; c.font = "800 44px 'Plus Jakarta Sans', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, 64, 63);
      });
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true, fog: false }));
      sp.center.set(.5, 0); sp.renderOrder = 10; root.add(sp); pins[n] = sp;
    });

    /* ---- fittings inside ---- */
    const alloy = inMat("#9aa0a6", .42, { metalness: .6 }), gasket = inMat("#3a3d42", .9), cream = inMat("#cbc5b8", .85), signRed = inMat("#c3202b", .45), rSeam = rm(inMat("#c3bdb1", .9)), rBlack = rm(inMat("#17191c", .6)), rRed = rm(inMat("#c3202b", .5)), rSteel = rm(chrome);
    const label = (w, h, pw, ph, draw, m) => new T.Mesh(new T.PlaneGeometry(w, h), Object.assign(new T.MeshStandardMaterial({ map: canvasTex(pw, ph, draw), roughness: .5, transparent: true, depthWrite: false }), m || {}));
    const text = (c, str, x, y, size, color, max) => { c.fillStyle = color; c.font = `800 ${size}px 'Noto Sans Sinhala', 'Plus Jakarta Sans', sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(str, x, y, max); };
    [-1, 1].forEach((sd) => {
      put(alloy, rbox(.09, .12, winEnd - winStart - .1, .03, 1), sd * (HW - .13), .07, (winStart + winEnd) / 2);
      for (let i = 0; i <= nWin; i++) {
        const z = winStart + i * winW;
        put(gasket, new T.BoxGeometry(.006, .6, .006), sd * (HW - .101), .36, z);
        [.1, .34, .6].forEach((y) => [-.05, .05].forEach((dz) => put(chrome, new T.CylinderGeometry(.007, .007, .006, 8).rotateZ(Math.PI / 2), sd * (HW - .101), y, z + dz)));
        if (!plush && i > 0 && i < nWin) {
          put(cream, rbox(.02, .8, .07, .008, 1), sd * (HW - .085), gy, z);
          if (i % 2) { put(signRed, new T.CylinderGeometry(.02, .02, .03, 14).rotateZ(Math.PI / 2), sd * (HW - .11), 1.05, z); put(alloy, rbox(.02, .09, .055, .008, 1), sd * (HW - .098), 1.05, z); }
        }
      }
      for (let i = 0; i < nWin; i++) {
        const z = winStart + (i + .5) * winW;
        /* rubber round every window; buses without A/C have sliding panes */
        put(gasket, new T.BoxGeometry(.012, .018, winW - .12), sd * (HW - .05), WIN_Y0 + .008, z); put(gasket, new T.BoxGeometry(.012, .018, winW - .12), sd * (HW - .05), WIN_Y1 - .008, z);
        if (!amen.includes("ac")) { put(alloy, rbox(.025, WIN_Y1 - WIN_Y0 - .02, .035, .008, 1), sd * (HW - .01), gy, z); put(alloy, rbox(.03, .06, .02, .006, 1), sd * (HW - .03), gy, z + .03); put(alloy, rbox(.02, .022, winW - .12, .006, 1), sd * (HW - .01), WIN_Y1 - .2, z); }
      }
      const ex = label(.34, .085, 512, 128, (c, w, h) => { c.fillStyle = "#c3202b"; c.fillRect(0, 0, w, h); text(c, "හදිසි පිටවීම", w / 2, 40, 48, "#fff", w - 30); text(c, "EMERGENCY EXIT", w / 2, 94, 40, "#fff", w - 30); });
      ex.position.set(sd * (HW - .086), WIN_Y1 - .06, winStart + (Math.floor(nWin / 2) + .5) * winW); ex.rotation.y = -sd * Math.PI / 2; root.add(ex);
      const ns = label(.11, .11, 128, 128, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = "#222"; c.fillRect(28, 58, 56, 12); c.fillStyle = "#e07b1a"; c.fillRect(84, 58, 12, 12); c.strokeStyle = "#d11f2a"; c.lineWidth = 12; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.moveTo(26, 26); c.lineTo(102, 102); c.stroke(); });
      ns.position.set(sd * (HW - .086), WIN_Y1 - .09, winStart + 1.22 * winW); ns.rotation.y = -sd * Math.PI / 2; root.add(ns);
      /* emergency hammer */
      put(signRed, rbox(.03, .12, .06, .01, 1), sd * (HW - .1), WIN_Y0 + .2, winStart + Math.floor(nWin / 2) * winW); put(alloy, rbox(.02, .02, .11, .006, 1), sd * (HW - .12), WIN_Y0 + .24, winStart + Math.floor(nWin / 2) * winW);
      for (let z = zf + FRONT_LEN + 1; z < zb - 1; z += 2.4) { put(rBlack, new T.CylinderGeometry(.075, .085, .014, 20), sd * .74, 2.362, z, roof); put(rSteel, new T.TorusGeometry(.08, .005, 6, 22).rotateX(Math.PI / 2), sd * .74, 2.356, z, roof); }
      if (!plush) for (let z = zf + FRONT_LEN + .6; z < zb - .8; z += .62) { put(rBlack, rbox(.024, .19, .005, .002, 1), P.aisleX + sd * .2, 1.89, z, roof); put(rBlack, new T.TorusGeometry(.055, .01, 6, 18).rotateY(Math.PI / 2 * ((z * 10 | 0) % 2 ? .8 : 1)), P.aisleX + sd * .2, 1.745, z, roof); }
    });
    /* ceiling joints, hatch, camera */
    for (let z = zf + 1.4; z < zb - .5; z += 1.25) put(rSeam, sheet(24, 1, (u, v) => { const x = mix(-1, 1, u); return [x, WALL_TOP + .194 - Math.pow(Math.abs(x) / cw, 6) * .24, z + v * .012]; }), 0, 0, 0, roof);
    put(rSeam, rbox(.66, .02, .66, .01, 1), 0, 2.37, zb - len * .22, roof); put(rBlack, rbox(.6, .02, .6, .01, 1), 0, 2.362, zb - len * .22, roof); put(rRed, rbox(.2, .02, .03, .008, 1), 0, 2.348, zb - len * .22, roof);
    put(rBlack, new T.SphereGeometry(.05, 18, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), .34, 2.365, zf + 1.95, roof);
    /* front header: route display, clock, first aid */
    const hz = (x, y) => frontZ(x, y) + .075, headY = 2.2;
    const disp = label(1.1, .13, 1024, 124, (c, w, h) => { c.fillStyle = "#050607"; c.fillRect(0, 0, w, h); text(c, o.route, w / 2, h / 2 + 4, 74, "#ff9d1e", w - 60); c.fillStyle = "rgba(0,0,0,.5)"; for (let i = 0; i < w; i += 6) c.fillRect(i, 0, 2, h); for (let j = 0; j < h; j += 6) c.fillRect(0, j, w, 2); }, {});
    disp.material = new T.MeshBasicMaterial({ map: disp.material.map }); disp.position.set(-.1, headY, hz(0, headY)); root.add(disp);
    const hh = Math.floor(o.bus.dep / 60) % 24, mm = o.bus.dep % 60, clock = label(.24, .1, 256, 106, (c, w, h) => { c.fillStyle = "#050607"; c.fillRect(0, 0, w, h); text(c, `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, w / 2, h / 2 + 4, 78, "#ff3b30", w - 20); });
    clock.material = new T.MeshBasicMaterial({ map: clock.material.map }); clock.position.set(.68, headY, hz(.68, headY)); root.add(clock);
    put(inMat("#e8ece9", .5), rbox(.26, .2, .1, .02, 1), -.86, 2.12, hz(.86, 2.12) + .03);
    const cross = label(.12, .12, 64, 64, (c) => { c.fillStyle = "#128a3e"; c.fillRect(24, 6, 16, 52); c.fillRect(6, 24, 52, 16); }); cross.position.set(-.86, 2.12, hz(.86, 2.12) + .084); root.add(cross);
    /* fire extinguisher by the door */
    { const x = -HW + .3, z = zf + FRONT_LEN - .28; put(signRed, new T.CylinderGeometry(.065, .065, .36, 20), x, .3, z); put(signRed, new T.SphereGeometry(.065, 18, 8, 0, 6.3, 0, Math.PI / 2), x, .48, z); put(plastic, new T.CylinderGeometry(.018, .018, .06, 10), x, .56, z); put(plastic, rbox(.1, .02, .03, .008, 1), x + .03, .6, z); put(plastic, tube([[x + .04, .56, z], [x + .12, .5, z], [x + .1, .25, z]], .01)); put(inMat("#f2f2f2", .6), new T.CylinderGeometry(.0665, .0665, .13, 20), x, .3, z); }
    /* around the driver */
    put(inMat("#1c1f23", .7, { transparent: true, opacity: .82 }), rbox(.95, .24, .012, .006, 1), .68, 1.84, zf + .62);
    put(plastic, rbox(.16, .22, .1, .02, 1), .2, .8, zf + .78); put(inMat("#e6e2d4", .7), rbox(.1, .02, .07, .004, 1), .2, .925, zf + .78);
    put(inMat("#bfe3f2", .1, { transparent: true, opacity: .5 }), new T.CylinderGeometry(.035, .035, .2, 16), -.28, .82, zf + .74); put(inMat("#1d62b5", .4), new T.CylinderGeometry(.018, .018, .03, 12), -.28, .935, zf + .74);
    put(plastic, new T.CylinderGeometry(.01, .014, .14, 8), 1.0, .8, zf + .72); put(alloy, new T.TorusGeometry(.085, .006, 6, 24), 1.0, .93, zf + .74); put(alloy, new T.TorusGeometry(.045, .004, 6, 18), 1.0, .93, zf + .74); for (let i = 0; i < 3; i++) put(inMat("#2f6fb0", .4), rbox(.06, .03, .004, .001, 1).translate(.035, 0, 0).rotateZ(i * 2.09), 1.0, .93, zf + .735);
    /* flower garland over the windscreen */
    { const petal = inMat("#f4efe2", .8), marigold = inMat("#f08a1a", .8); for (let i = 0; i <= 44; i++) { const k = i / 44, x = mix(-1.0, 1.0, k), y = 1.93 - Math.sin(k * Math.PI * 3) ** 2 * .07; put(i % 4 === 0 ? marigold : petal, new T.SphereGeometry(i % 4 === 0 ? .022 : .016, 7, 5), x, y, frontZ(x, y) + .1); } }

    /* ---- fittings outside ---- */
    const amberLamp = glow("#ff9a1f", night ? 2.4 : 1), redLamp = glow("#e01b24", night ? 2.2 : .9), steel = mat("#8d9398", .3, { metalness: .9 });
    [-1, 1].forEach((sd) => {
      const X = sd * (HW + .03);
      put(chrome, rbox(.022, .04, winEnd - winStart + .2, .01, 1), X, WIN_Y0 - .11, (winStart + winEnd) / 2 - .05);
      put(gloss, rbox(.035, .025, zb - zf - 1.3, .01, 1), X, WALL_TOP - .03, (zf + zb) / 2 + .2);
      [axF, axR].forEach((z) => { put(paint, new T.TorusGeometry(.63, .05, 10, 34, Math.PI).rotateY(Math.PI / 2).scale(.8, 1, 1), sd * (HW + .012), SKIRT, z); put(rubber, new T.BoxGeometry(.3, .34, .014), sd * (HW - .18), -.78, z + .64); put(steel, new T.CylinderGeometry(.06, .06, HW, 12).rotateZ(Math.PI / 2), sd * HW / 2, -.5, z); });
      for (let z = zf + 1.9; z < zb - .4; z += 1.9) { if (Math.min(Math.abs(z - axF), Math.abs(z - axR)) < .72) continue; put(amberLamp, rbox(.014, .04, .09, .006, 1), X, SKIRT + .14, z); }
      for (let i = 0; i < 7; i++) put(seam, new T.BoxGeometry(.006, .014, .62), sd * (HW + .022), .02 + i * .055, axR + 1.25);
      put(steel, rbox(.03, .03, len - 3, .012, 1), sd * 1.0, topY(1) + .06, .2, roof); for (let z = zf + 2; z < zb - 1; z += 1.6) put(steel, new T.CylinderGeometry(.012, .012, .08, 8), sd * 1.0, topY(1) + .03, z, roof);
    });
    put(seam, new T.BoxGeometry(.005, .3, .006), HW + .022, .34, axF + .95); put(seam, new T.BoxGeometry(.005, .3, .006), HW + .022, .34, axF + 1.3); put(seam, new T.BoxGeometry(.005, .006, .36), HW + .022, .19, axF + 1.125); put(seam, new T.BoxGeometry(.005, .006, .36), HW + .022, .49, axF + 1.125);
    [-.8, -.4, 0, .4, .8].forEach((x) => put(amberLamp, rbox(.1, .03, .04, .012, 1), x, topY(x) - .03, frontZ(x, topY(x) - .05) - .0));
    put(rubber, tube([[-HW - .035, -.42, P.doorZ - .49], [-HW - .035, 1.97, P.doorZ - .49], [-HW - .035, 2.0, P.doorZ - .45], [-HW - .035, 2.0, P.doorZ + .45], [-HW - .035, 1.97, P.doorZ + .49], [-HW - .035, -.42, P.doorZ + .49]], .016, 60));
    put(steel, new T.CylinderGeometry(.05, .05, .3, 16).rotateX(Math.PI / 2), .7, SKIRT - .06, zb - .02); put(steel, new T.TorusGeometry(.06, .016, 8, 18), -.5, SKIRT + .02, zb + .06);
    for (let i = 0; i < 9; i++) put(i % 2 ? white : redLamp, sheet(4, 1, rspan(-.9 + i * .2, -.72 + i * .2, SKIRT + .42, SKIRT + .46, .016)));
    put(steel, new T.CylinderGeometry(.006, .012, .7, 8).rotateX(-.4), -.5, topY(.5) + .34, zf + 1.6, roof);
    put(chrome, sheet(20, 1, span(-.2, .2, .4, .5, -.014), true));

    heap.forEach(({ m, parent, list: l }) => { const me = new T.Mesh(merge(l), m); me.castShadow = !m.transparent && m !== amberLamp && m !== redLamp; me.receiveShadow = true; parent.add(me); });

    /* cabin lamps and headlights */
    const lampPow = night ? 2.6 : A.tod === "golden" ? 1 : .5;
    [.25, .55, .85].forEach((k) => { const l = new T.PointLight("#ffe3ba", lampPow, 7, 1.7); l.position.set(0, 1.62, mix(zf + 1.5, zb, k)); root.add(l); });
    if (night) { const l = new T.SpotLight("#fff0d8", 260, 60, .5, .7, 1.6); l.position.set(0, .1, zf - .2); l.target.position.set(0, -1.2, zf - 14); root.add(l, l.target); }

    return {
      pins,
      /** 0 = roof closed, 1 = lifted away */
      setRoof(k) {
        roof.position.y = k * 2.2; roof.visible = k < .98; light.uOpen.value = k;
        const tr = k > .01;
        roofMats.forEach((m) => { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - k; });
      },
      setDoor(k) { doorG.position.x = -HW - .02 - Math.min(1, k * 3) * .09; doorG.position.z = P.doorZ + clamp((k - .2) / .8, 0, 1) * .98; }
    };
  }

  /* ---------------- Scenery ---------------- */
  function buildWorld(scene, A, low) {
    const night = A.tod === "night", ground = new T.Color().setRGB(...A.ground, T.LinearSRGBColorSpace);
    /* photo sky: the picture stores light / (1 + light), so bright areas are restored here */
    const skyTex = new T.Texture(A.sky); skyTex.colorSpace = T.SRGBColorSpace; skyTex.anisotropy = 8; skyTex.needsUpdate = true;
    const skyM = new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false });
    skyM.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = min(diffuseColor.rgb / max(vec3(.03), 1.0 - diffuseColor.rgb), vec3(30.0));\n float el = 90. - (1. - vMapUv.y) * 100.8; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(" + (night ? ".012,.018,.03" : A.tod === "golden" ? ".95,.68,.42" : ".62,.76,.86") + "), smoothstep(24., 13., el));"); };
    const dome = new T.SphereGeometry(420, 64, 40, 0, Math.PI * 2, 0, Math.PI * .56), duv = dome.attributes.uv;
    for (let i = 0; i < duv.count; i++) duv.setX(i, 1 - duv.getX(i));
    const skyMesh = new T.Mesh(dome, skyM); skyMesh.renderOrder = -10; scene.add(skyMesh);
    scene.fog = new T.Fog(ground, 60, 330);

    const gTex = photo(A.img.grass, 800 / 5, 800 / 5), gN = photo(A.img.grassN, 800 / 5, 800 / 5, { data: true });
    const gGeo = new T.PlaneGeometry(800, 800, 90, 90).rotateX(-Math.PI / 2), gc = [];
    for (let i = 0; i < gGeo.attributes.position.count; i++) { const x = gGeo.attributes.position.getX(i), z = gGeo.attributes.position.getZ(i), v = .86 + .16 * Math.sin(x * .07 + Math.sin(z * .05) * 2) * Math.sin(z * .06 + x * .02); gc.push(v, v, v * .96); }
    gGeo.setAttribute("color", new T.Float32BufferAttribute(gc, 3));
    const gm = new T.Mesh(gGeo, mat(new T.Color(.86, 1.04, .78), .95, { map: gTex, normalMap: gN, vertexColors: true, envMapIntensity: .8 })); gm.position.y = -FLOOR_H - .06; gm.receiveShadow = true; scene.add(gm);
    const rTex = photo(A.img.asphalt, 8.4 / 4, 800 / 4, { mirror: true }), rN = photo(A.img.asphaltN, 8.4 / 4, 800 / 4, { mirror: true, data: true });
    const road = new T.Mesh(new T.PlaneGeometry(8.4, 800).rotateX(-Math.PI / 2), mat(new T.Color(1.15, 1.15, 1.18), .88, { map: rTex, normalMap: rN })); road.position.set(2, -FLOOR_H, 0); road.receiveShadow = true; scene.add(road);
    const sTex = photo(A.img.asphalt, .4, 800 / 3, { mirror: true });
    [-2.75, 6.75].forEach((x) => { const s = new T.Mesh(new T.PlaneGeometry(1.5, 800).rotateX(-Math.PI / 2), mat(new T.Color(2.7, 2.15, 1.5), 1, { map: sTex })); s.position.set(x, -FLOOR_H - .015, 0); s.receiveShadow = true; scene.add(s); });
    const lineM = mat("#e8e6dd", .8);
    [-1.95, 5.95].forEach((x) => { const l = new T.Mesh(new T.PlaneGeometry(.12, 800).rotateX(-Math.PI / 2), lineM); l.position.set(x, -FLOOR_H + .012, 0); l.receiveShadow = true; scene.add(l); });

    /* things that move past the window */
    const movers = [], dummy = new T.Object3D(), RANGE = 110;
    const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
    const scatter = (parts, count, place, opt = {}) => {
      const items = Array.from({ length: count }, (_, i) => Object.assign({ r: rnd(i, 9) * 6.28 }, place(i), { z: ((i + (opt.even ? 0 : rnd(i, 11))) / count) * RANGE * 2 - RANGE + (opt.shift || 0) }));
      const meshes = parts.map(([g, m, cast]) => { const me = new T.InstancedMesh(g, m, count); me.frustumCulled = false; me.castShadow = !!cast; scene.add(me); return me; });
      movers.push(Object.assign({ items, meshes }, opt));
    };
    const card = (w, h, v0) => {
      const g = new T.PlaneGeometry(w, h).translate(0, h / 2, 0), u = g.attributes.uv, n = g.attributes.normal;
      for (let i = 0; i < u.count; i++) { if (v0) u.setY(i, mix(v0, 1, u.getY(i))); n.setXYZ(i, 0, .92, .39); }
      return g;
    };
    const cut = (img, color, test) => { const t = new T.Texture(img); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return mat(color, 1, { map: t, alphaTest: test, side: T.DoubleSide, envMapIntensity: .7, alphaToCoverage: !low }); };
    const shTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(10,16,4,.62)"); g.addColorStop(.6, "rgba(10,16,4,.35)"); g.addColorStop(1, "rgba(10,16,4,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    const shadeM = new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }), shade = (w) => new T.PlaneGeometry(w, w).rotateX(-Math.PI / 2).translate(0, .03, 0);
    const upright = (m) => { m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);"); }; return m; };
    const side = (i) => (i % 2 ? 1 : -1);
    const veg = (img, k = 1) => cut(img, new T.Color(1.75 * k, 1.75 * k, 1.5 * k), .42);
    const mango = veg(A.img.mango), rain = veg(A.img.rain, 1.1), jak = veg(A.img.jak), palmA = veg(A.img.palm1, .95), palmB = veg(A.img.palm2, .95), plantain = veg(A.img.banana, .9);
    const n = low ? .6 : 1, at = (near, far, pow, k) => (i) => near + Math.pow(rnd(i, k), pow) * (far - near);
    const row = (m, w, h, count, dist, smin, smax, k, opt) => scatter([[card(w, h), m], [shade(w * .9), shadeM]], Math.round(count * n), (i) => ({ x: side(i + k) * dist(i) + 2, s: smin + rnd(i, k + 1) * (smax - smin) }), Object.assign({ face: true }, opt));
    row(mango, 7.47, 5.97, 22, at(12, 40, 1.4, 31), .75, 1.15, 31);
    row(rain, 10.4, 6.14, 12, at(15, 44, 1.3, 33), 1.0, 1.5, 34);
    row(jak, 5.4, 7.9, 20, at(12, 42, 1.4, 36), .7, 1.1, 37);
    row(palmA, 5.5, 8.86, 22, at(9.5, 36, 1.3, 39), .8, 1.1, 40);
    row(palmB, 5.2, 10.6, 22, at(10.5, 40, 1.2, 42), .75, 1.1, 43);
    row(plantain, 4.26, 2.88, 18, at(8.6, 20, 1.6, 45), .7, 1.05, 46);
    scatter([[card(7.47, 5.97), mango]], Math.round(54 * n), (i) => ({ x: side(i) * (46 + rnd(i, 5) * 42) + 2, s: 1 + rnd(i, 6) * .7 }), { face: true });
    scatter([[card(5.4, 7.9), jak]], Math.round(54 * n), (i) => ({ x: side(i + 1) * (46 + rnd(i, 7) * 42) + 2, s: 1 + rnd(i, 8) * .6 }), { face: true });
    scatter([[card(7.47, 3.4, .42), mango]], Math.round(90 * n), (i) => ({ x: side(i) * (7.4 + Math.pow(rnd(i, 7), 2) * 16) + 2, s: .16 + rnd(i, 8) * .2 }), { face: true, sink: .22 });

    /* forested ridges all round, in place of the far mountains of the sky photo */
    const canopy = canvasTex(256, 256, (c, w, h) => { c.fillStyle = "#14240f"; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rnd(i, 51) * w, y = rnd(i, 52) * h, r = 4 + rnd(i, 53) * 10, g = c.createRadialGradient(x - r * .3, y - r * .4, 0, x, y, r), l = 24 + rnd(i, 54) * 20; g.addColorStop(0, `hsl(${84 + rnd(i, 55) * 34},${34 + rnd(i, 56) * 16}%,${l}%)`); g.addColorStop(1, `hsla(100,40%,${l * .4}%,0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } });
    canopy.wrapS = canopy.wrapT = T.MirroredRepeatWrapping;
    [[105, 12, 60, .75], [165, 34, 60, .85], [240, 92, 56, 1.05]].forEach(([r, hgt, rp, k], li) => {
      const seg = low ? 300 : 560, rows = 9, pos = [], uv = [], idx = [];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2, q = i === seg ? 0 : a, along = li === 2 ? 0 : Math.pow(Math.abs(Math.cos(a)), 16) * .8, t = j / rows;
        const m = (li === 2 ? .62 : .55) + .22 * Math.sin(q * 4 + li * 2.1) + .15 * Math.sin(q * 9 + li * 4) + .09 * Math.sin(q * 21 + li) + .05 * Math.sin(q * 47 + j * 1.3) + .025 * Math.sin(q * 113 + li * 3);
        const rad = r + t * (30 + li * 14) + Math.sin(q * 17 + j) * 1.5, y = hgt * m * (1 - along) * Math.sin(t * Math.PI / 2) - FLOOR_H - .4 + (t > .15 ? (rnd((i % seg) + j * 991, 57) - .35) * (1.3 + li * .7) : 0);
        pos.push(Math.sin(a) * rad, y, Math.cos(a) * rad); uv.push((i / seg) * rp, t * (2.6 + li * 1.6));
        if (j < rows && i < seg) { const p = j * (seg + 1) + i; idx.push(p, p + 1, p + seg + 1, p + 1, p + seg + 2, p + seg + 1); }
      }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      scene.add(new T.Mesh(g, mat(new T.Color(1.35 * k, 1.5 * k, (1.2 + li * .35) * k), 1, { map: canopy, side: T.DoubleSide, envMapIntensity: .9 })));
    });

    /* roadside houses and small shops */
    const tiles = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#8f4a30"; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.fillStyle = `hsl(${12 + rnd(i + j * 8, 61) * 10},${38 + rnd(i, 62) * 14}%,${30 + rnd(i + j * 3, 63) * 14}%)`; c.fillRect(i * 16 + (j % 2) * 8, j * 16, 15, 13); c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, j * 16 + 13, w, 3); } });
    tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(1.1, 1.1);
    const wallT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(90,70,40,${rnd(i, 64) * .07})`; c.fillRect(rnd(i, 65) * w, rnd(i, 66) * h, 14, 14); } const g = c.createLinearGradient(0, h * .6, 0, h); g.addColorStop(0, "rgba(90,60,30,0)"); g.addColorStop(1, "rgba(90,60,30,.45)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const slope = (w, d, y, rise, lean) => new T.PlaneGeometry(w, Math.hypot(d, rise)).rotateX(-Math.PI / 2 + lean * Math.atan2(rise, d)).translate(0, y + rise / 2, lean * d / 2);
    const home = { wall: merge([new T.BoxGeometry(7, 2.9, 5).translate(0, 1.45, 0), new T.BoxGeometry(.22, 2.5, .22).translate(-3.2, 1.25, 4), new T.BoxGeometry(.22, 2.5, .22).translate(0, 1.25, 4), new T.BoxGeometry(.22, 2.5, .22).translate(3.2, 1.25, 4)]), roof: merge([slope(8, 3.3, 2.75, 1.7, 1), slope(8, 3.3, 2.75, 1.7, -1), slope(7.4, 2, 2.35, .5, 1).translate(0, 0, 2.5)]), dark: merge([new T.BoxGeometry(1, 2.1, .06).translate(-.2, 1.05, 2.5), new T.BoxGeometry(1.3, 1.1, .06).translate(-2.2, 1.5, 2.5), new T.BoxGeometry(1.3, 1.1, .06).translate(2, 1.5, 2.5)]) };
    const shopSign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = "#b3202a"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd75a"; c.fillRect(0, h - 10, w, 10); c.fillStyle = "#fff"; c.font = "800 52px 'Noto Sans Sinhala', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("තේ කඩේ", w / 2, h / 2 - 2); });
    const shop = { wall: merge([new T.BoxGeometry(5, 2.7, .2).translate(0, 1.35, -1.6), new T.BoxGeometry(.2, 2.7, 3.2).translate(-2.5, 1.35, 0), new T.BoxGeometry(.2, 2.7, 3.2).translate(2.5, 1.35, 0), new T.BoxGeometry(4.8, .95, .5).translate(0, .48, 1.3)]), roof: merge([new T.BoxGeometry(5.8, .07, 5).rotateX(.12).translate(0, 2.85, .5)]), dark: merge([new T.BoxGeometry(4.6, 1.5, .4).translate(0, 1.5, -1.3)]), goods: merge(Array.from({ length: 26 }, (_, i) => new T.BoxGeometry(.3, .34, .25).translate(-2.1 + (i % 13) * .35, 1.1 + Math.floor(i / 13) * .55, -1))) , sign: new T.PlaneGeometry(4.2, .72).translate(0, 2.62, 2.9) };
    const HUES = ["#efe3c6", "#dfe9e4", "#f2d9b8", "#e8e2d8", "#cfe0ea", "#f0e6a8"], facing = (i, k) => ({ x: side(i + k) * (12.5 + rnd(i, 70 + k) * 5) + 2, s: 1, r: side(i + k) > 0 ? -Math.PI / 2 : Math.PI / 2 });
    const tint = (grp, hue) => { const m = movers[movers.length - 1].meshes[0], c = new T.Color(); movers[movers.length - 1].items.forEach((_, i) => m.setColorAt(i, c.set(grp[(i * 3 + hue) % grp.length]))); };
    const woodM = mat("#3a2a1c", .8), wallM = () => mat("#fff", .95, { map: wallT });
    scatter([[home.wall, wallM()], [home.roof, mat("#ffffff", .9, { map: tiles, side: T.DoubleSide })], [home.dark, woodM], [shade(13), shadeM]], low ? 4 : 6, (i) => facing(i, 0), { even: true }); tint(HUES, 0);
    scatter([[shop.wall, wallM()], [shop.roof, mat("#8b8f92", .5, { metalness: .5 })], [shop.dark, woodM], [shop.goods, mat("#d8893a", .8)], [shop.sign, mat("#fff", .7, { map: shopSign })], [shade(8), shadeM]], low ? 2 : 4, (i) => Object.assign(facing(i, 1), { x: side(i + 1) * 9.6 + 2 }), { even: true, shift: 24 }); tint(HUES, 2);
    scatter([[merge([new T.BoxGeometry(.3, .75, .16).translate(0, .37, 0), new T.CylinderGeometry(.15, .15, .16, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, .75, 0)]), mat("#f2f0e6", .8)]], 4, () => ({ x: -3.75, s: 1, r: 0 }), { even: true, shift: 9 });
    /* grass tufts near the road */
    const blades = canvasTex(128, 96, (c, w, h) => { for (let i = 0; i < 70; i++) { const x = rnd(i, 20) * w, l = 30 + rnd(i, 21) * 60; c.strokeStyle = `hsl(${66 + rnd(i, 22) * 26},${34 + rnd(i, 23) * 16}%,${34 + rnd(i, 24) * 20}%)`; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + (rnd(i, 25) - .5) * 12, h - l * .6, x + (rnd(i, 25) - .5) * 40, h - l); c.stroke(); } });
    const tuft = merge([card(.8, .42), card(.8, .42).rotateY(1.05), card(.8, .42).rotateY(2.1)]), tn = tuft.attributes.normal;
    for (let i = 0; i < tn.count; i++) tn.setXYZ(i, 0, 1, 0);
    scatter([[tuft, upright(mat(night ? new T.Color(.35, .38, .34) : new T.Color(1.15, 1.2, .95), 1, { map: blades, alphaTest: .35, side: T.DoubleSide, envMapIntensity: .8 }))]], Math.round(520 * n), (i) => ({ x: side(i) * (5.4 + Math.pow(rnd(i, 15), 1.6) * 9) + 2, s: .6 + rnd(i, 16) * .7 }));
    scatter([[new T.PlaneGeometry(.12, 2.6).rotateX(-Math.PI / 2).translate(0, .012, 0), lineM]], 28, () => ({ x: 2, s: 1, r: 0 }), { even: true });
    /* power poles with sagging wires to the next pole */
    const gap = RANGE * 2 / 6, wires = [-.62, 0, .62].map((x) => new T.TubeGeometry(new T.CatmullRomCurve3([0, .25, .5, .75, 1].map((k) => new T.Vector3(x, 7.02 - Math.sin(k * Math.PI) * .8, k * gap))), 14, .014, 4));
    scatter([[merge([new T.CylinderGeometry(.09, .14, 7.4, 10).translate(0, 3.7, 0), new T.BoxGeometry(1.5, .1, .1).translate(0, 6.9, 0)]), mat("#9b978f", .95)], [merge(wires), mat("#16181a", .8)]], 6, () => ({ x: -6.2, s: 1, r: 0 }), { even: true });

    /* 0..1: scenery standing between the outside camera and the bus shrinks away */
    const clear = (it, cam) => {
      if (it.x === 2) return 1;
      const k = clamp((it.x * cam.x + it.z * cam.z) / (cam.x * cam.x + cam.z * cam.z || 1), 0, 1.15);
      return clamp((Math.hypot(it.x - cam.x * k, it.z - cam.z * k) - 6) / 4, 0.001, 1);
    };
    const move = (dz, cam, eye) => {
      movers.forEach((mv) => {
        mv.items.forEach((it, i) => {
          it.z += dz; if (it.z > RANGE) it.z -= RANGE * 2;
          const s = it.s * (cam ? clear(it, cam) : 1);
          dummy.position.set(it.x, -FLOOR_H - .05 - (mv.sink || 0) * s, it.z); if (it.x === 2) dummy.position.y = -FLOOR_H; dummy.scale.setScalar(s);
          dummy.rotation.y = mv.face ? Math.atan2(eye.x - it.x, eye.z - it.z) : it.r; dummy.updateMatrix();
          mv.meshes.forEach((m) => m.setMatrixAt(i, dummy.matrix));
        });
        mv.meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
      });
      if (dz) { gTex.offset.y += dz / 5; gN.offset.y = gTex.offset.y; rTex.offset.y += dz / 4; rN.offset.y = rTex.offset.y; sTex.offset.y += dz / 3; }
    };
    return { move };
  }

  /* ---------------- Screen-space shading ---------------- */
  /** Soft contact shadows (ambient occlusion), then tone mapping to the screen */
  function buildPost(renderer) {
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    const ao = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quad.frustumCulled = false; sc.add(quad);
    const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
    const aoM = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vs,
      uniforms: { tDepth: { value: rt.depthTexture }, invP: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, scale: { value: 1 } },
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 invP; uniform vec2 px; uniform float scale;
        vec3 at(vec2 uv){ float d = textureLod(tDepth, uv, 0.).x; vec4 p = invP * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }
        void main(){
          vec3 p = at(vUv); if (-p.z > 26.) { gl_FragColor = vec4(1.); return; }
          vec3 r = at(vUv + vec2(px.x, 0.)), l = at(vUv - vec2(px.x, 0.)), t = at(vUv + vec2(0., px.y)), b = at(vUv - vec2(0., px.y));
          vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(t.z - p.z) < abs(p.z - b.z) ? t - p : p - b;
          vec3 n = normalize(cross(dx, dy));
          float R = .32, a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sum = 0.;
          float sr = min(R * scale / -p.z, .16);
          for (int i = 0; i < 14; i++) {
            float k = (float(i) + .5) / 14., a = a0 + float(i) * 2.4;
            vec3 v = at(vUv + vec2(cos(a) * px.x / px.y, sin(a)) * sr * k) - p;
            float vv = dot(v, v), f = max(R * R - vv, 0.);
            sum += f * f * f * max((dot(v, n) - .012 - .002 * -p.z) / (vv + .0015), 0.);
          }
          float o = max(0., 1. - sum * 5. * .16 / (pow(R, 6.) * 14.));
          gl_FragColor = vec4(vec3(mix(o, 1., smoothstep(14., 26., -p.z))), 1.);
        }`
    });
    const outM = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { tColor: { value: rt.texture }, tAo: { value: ao.texture }, px: { value: new T.Vector2() } },
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tColor, tAo; uniform vec2 px;
        void main(){
          float a = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) a += texture2D(tAo, vUv + (vec2(float(x), float(y)) + .5) * px).r;
          vec3 c = texture2D(tColor, vUv).rgb; a /= 16.;
          float lum = dot(c, vec3(.3, .6, .1)); a = mix(a, 1., smoothstep(1.5, 4., lum));
          vec2 q = vUv - .5; c *= a * (1. - dot(q, q) * .35);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    return {
      size(w, h) { rt.setSize(w, h); const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1); ao.setSize(hw, hh); aoM.uniforms.px.value.set(1 / hw, 1 / hh); outM.uniforms.px.value.set(1 / hw, 1 / hh); },
      render(scene, camera) {
        renderer.setRenderTarget(rt); renderer.render(scene, camera);
        aoM.uniforms.invP.value.copy(camera.projectionMatrixInverse); aoM.uniforms.scale.value = .5 / Math.tan(camera.fov * Math.PI / 360);
        quad.material = aoM; renderer.setRenderTarget(ao); renderer.render(sc, cam);
        quad.material = outM; renderer.setRenderTarget(null); renderer.render(sc, cam);
      },
      dispose() { rt.depthTexture.dispose(); rt.dispose(); ao.dispose(); aoM.dispose(); outM.dispose(); quad.geometry.dispose(); }
    };
  }

  /* ---------------- Viewer ---------------- */
  function start(host, o, A) {
    const P = seatPlan(o);
    const coarse = window.matchMedia("(pointer: coarse)").matches, weak = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
    let high = !weak && !coarse, post = null;
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    let dpr = Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5); renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const canvas = renderer.domElement; host.appendChild(canvas);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .03, 600), night = A.tod === "night", golden = A.tod === "golden";
    if (high && renderer.capabilities.isWebGL2) post = buildPost(renderer);

    /* real light from the sky photo */
    const ec = document.createElement("canvas"), ew = A.env.width, eh = A.env.height / 2; ec.width = ew; ec.height = eh * 2;
    const ex = ec.getContext("2d", { willReadFrequently: true }); ex.drawImage(A.env, 0, 0);
    const ed = ex.getImageData(0, 0, ew, eh * 2).data, half = new Uint16Array(ew * eh * 4);
    for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) {
      const i = (y * ew + x) * 4, e = Math.pow(2, ed[i + ew * eh * 4] - 128) / 255, j = ((eh - 1 - y) * ew + x) * 4;
      for (let c = 0; c < 3; c++) half[j + c] = T.DataUtils.toHalfFloat(ed[i + c] * e);
      half[j + 3] = T.DataUtils.toHalfFloat(1);
    }
    const eq = new T.DataTexture(half, ew, eh, T.RGBAFormat, T.HalfFloatType); eq.mapping = T.EquirectangularReflectionMapping; eq.magFilter = eq.minFilter = T.LinearFilter; eq.needsUpdate = true;
    const pm = new T.PMREMGenerator(renderer), env = pm.fromEquirectangular(eq); scene.environment = env.texture; pm.dispose(); eq.dispose();

    scene.add(new T.HemisphereLight("#e8f0ff", "#6b655a", night ? .06 : .4));
    const sun = new T.DirectionalLight(night ? "#9db8ff" : golden ? "#ffc98a" : "#fff0d6", night ? .25 : golden ? 3 : 4.2);
    const sd = night ? [-.55, .7, -.4] : A.sun; sun.position.set(sd[0] * 26, Math.max(sd[1], .3) * 26, sd[2] * 26); sun.castShadow = true;
    sun.shadow.mapSize.set(high ? 4096 : 2048, high ? 4096 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .018; sun.shadow.radius = 2.5;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); scene.add(sun);

    const bus = buildBus(o, P, scene, A), world = buildWorld(scene, A, !high);
    const expoOut = night ? 2.6 : golden ? 1.75 : 1.2, expoIn = night ? 1.7 : golden ? 1.7 : 1.75;
    renderer.toneMappingExposure = expoOut;
    const slow = still();

    let mode = "out", seat = o.seat, flight = null, roofK = 0, doorK = 0, roofGoal = 0, doorGoal = 0, speed = 0, idle = 0, raf = 0, sized = false;
    const orb = { th: -2.35, ph: 1.22, r: 14, tx: 0, ty: .4, tz: 0 };
    const look = { yaw: 0, pitch: -.06, fov: 68 };
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const orbPos = (q) => V(q.tx + q.r * Math.sin(q.ph) * Math.sin(q.th), q.ty + q.r * Math.cos(q.ph), q.tz + q.r * Math.sin(q.ph) * Math.cos(q.th));
    const portrait = () => cam.aspect < .9, seatFov = () => (portrait() ? 88 : 68);
    function baseOrbit(m) {
      const tv = Math.tan(21 * Math.PI / 180), th = tv * cam.aspect, wide = (P.len / 2 + .9) / th;
      if (m === "out") return { th: -2.4, ph: 1.38, r: clamp(wide * (portrait() ? .95 : 1.2), 13, 40), tx: 0, ty: .55, tz: 0 };
      if (portrait()) return { th: 0, ph: .28, r: Math.max((P.len / 2 + .6) / tv * (cam.aspect < .6 ? 1.75 : 1.42), 2.4 / th), tx: 0, ty: .3, tz: cam.aspect < .6 ? 1.9 : 1.7 };
      return { th: -Math.PI / 2, ph: .2, r: clamp(wide * 1.3, 9, 36), tx: 0, ty: .4, tz: 0 };
    }
    const eye = (n) => { const s = P.seats[n]; return V(s.x, 1.38, s.z + .04); };
    const ahead = (p) => V(p.x, p.y - .18, p.z - 3);

    /** Key points of the walk from an outside position, through the door, to the seat */
    function walk(from, target, n) {
      const s = P.seats[n], e = eye(n), d = P.doorZ, a = P.aisleX, side = e.x - a >= 0 ? 1 : -1;
      const pts = [[from, target]];
      if (from.x > -3 && from.z > 0 && from.x < 1) pts.push([V(-5, 2, Math.max(from.z * .6, 2)), V(0, 1, d)]);
      else if (from.x >= -3) {
        if (from.z > P.zf - 3) pts.push([V(5, 2.2, P.zf - 2.5), V(0, .9, P.zf + 1)]);
        pts.push([V(-2.6, 1.9, P.zf - 3.8), V(-.6, 1, d)]);
      }
      pts.push([V(-4.2, 1.45, d - .2), V(0, 1.25, d + .1)], [V(-1.9, 1.5, d), V(.4, 1.3, d + .2)], [V(-.62, 1.56, d + .1), V(a + .3, 1.3, d + 2.4)], [V(a, 1.56, d + 1.0), V(a, 1.28, d + 5)]);
      if (s.z - d > 3) pts.push([V(a, 1.56, mix(d + 1, s.z, .55)), V(a, 1.25, s.z + 3)]);
      pts.push([V(a, 1.54, s.z - .22), V(a + side * 3, 1.2, s.z + .3)], [e, ahead(e)]);
      return pts;
    }
    function fromTop(from, target, n) {
      const s = P.seats[n], e = eye(n), a = P.aisleX;
      return [[from, target], [V(a, 3.6, s.z + .3), V(a, .5, s.z - 2.4)], [V(a, 1.75, s.z - .1), V(a, 1.2, s.z - 4)], [e, ahead(e)]];
    }
    function between(n1, n2) {
      const s1 = P.seats[n1], s2 = P.seats[n2], e1 = eye(n1), e2 = eye(n2), a = P.aisleX, pts = [[e1, ahead(e1)]];
      if (s1.row === s2.row && Math.sign(s1.x - a) === Math.sign(s2.x - a)) { const m = e1.clone().add(e2).multiplyScalar(.5); m.y += .18; pts.push([m, ahead(m)]); }
      else { const p1 = V(a, 1.6, s1.z - .15), p2 = V(a, 1.6, s2.z - .15); pts.push([p1, ahead(p1)]); if (s1.row !== s2.row) pts.push([p2, ahead(p2)]); }
      pts.push([e2, ahead(e2)]);
      return pts;
    }
    function fly(pts, secs, opt) {
      const curve = (i) => new T.CatmullRomCurve3(pts.map((p) => p[i]), false, "centripetal");
      flight = Object.assign({ pos: curve(0), lk: curve(1), t: 0, secs: slow ? .001 : secs, f0: cam.fov, f1: 42 }, opt);
    }
    const facing = () => cam.position.clone().add(cam.getWorldDirection(V(0, 0, 0)).multiplyScalar(3));

    function go(next, n) {
      if (flight) return false;
      if (n === undefined) n = seat;
      if (next === mode && n === seat) return false;
      const prev = mode, was = seat, here = cam.position.clone(), tgt0 = V(orb.tx, orb.ty, orb.tz); mode = next; seat = n;
      if (next === "seat") {
        if (prev === "seat") { const pts = between(was, n); pts[0][1] = facing(); fly(pts, 2.2, { f1: seatFov() }); }
        else if (prev === "top") fly(fromTop(here, tgt0, n), 3.4, { f1: seatFov(), at: [[.78, () => (roofGoal = 0)]] });
        else fly(walk(here, tgt0, n), 7.5, { f1: seatFov(), at: [[.02, () => (doorGoal = 1)], [.9, () => (doorGoal = 0)]] });
        look.yaw = 0; look.pitch = -.06; look.fov = seatFov();
      } else {
        const to = baseOrbit(next);
        if (prev === "seat") {
          const end = orbPos(to), tgt = V(to.tx, to.ty, to.tz), pts = (next === "top" ? fromTop(end, tgt, was) : walk(end, tgt, was)).reverse();
          pts[0][1] = facing();
          fly(pts, next === "top" ? 3 : 6, { at: next === "top" ? [[.02, () => (roofGoal = 1)]] : [[.15, () => (doorGoal = 1)], [.95, () => (doorGoal = 0)]] });
          if (next === "top") roofGoal = 1;
          Object.assign(orb, to);
        } else {
          let dth = (to.th - orb.th) % (Math.PI * 2); if (dth > Math.PI) dth -= Math.PI * 2; if (dth < -Math.PI) dth += Math.PI * 2;
          flight = { orbit: true, a: Object.assign({}, orb), b: Object.assign({}, to, { th: orb.th + dth }), t: 0, secs: slow ? .001 : 1.6, f0: cam.fov, f1: 42 };
          roofGoal = next === "top" ? 1 : 0;
        }
      }
      o.onMode(mode, seat, true);
      return true;
    }

    /* pointer, wheel and keyboard */
    const ptr = new Map(); let pinch = 0;
    const turn = (dx, dy) => {
      idle = 0;
      if (mode === "seat") { const k = .0042 * (look.fov / 68); look.yaw += dx * k; look.pitch = clamp(look.pitch + dy * k, -1.25, 1.25); }
      else { orb.th -= dx * .006; orb.ph = clamp(orb.ph - dy * .005, mode === "top" ? .08 : .4, mode === "top" ? 1.15 : 1.53); }
    };
    const zoom = (k) => {
      idle = 0;
      if (mode === "seat") look.fov = clamp(look.fov * k, 34, 98);
      else { const b = baseOrbit(mode).r; orb.r = clamp(orb.r * k, Math.max(6.5, b * .5), b * 1.4); }
    };
    const off = [];
    const listen = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); off.push(() => el.removeEventListener(ev, fn, opt)); };
    listen(canvas, "pointerdown", (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
    listen(canvas, "pointermove", (e) => {
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (flight) return;
      if (ptr.size === 1) { turn(dx, dy); return; }
      const [a, b] = [...ptr.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / Math.max(dist, 1));
      pinch = dist;
    });
    ["pointerup", "pointercancel"].forEach((ev) => listen(canvas, ev, (e) => { ptr.delete(e.pointerId); pinch = 0; }));
    listen(canvas, "wheel", (e) => { e.preventDefault(); if (!flight) zoom(e.deltaY > 0 ? 1.07 : .935); }, { passive: false });
    listen(canvas, "keydown", (e) => {
      const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
      if (k && !flight) { e.preventDefault(); turn(k[0], k[1]); }
    });
    canvas.tabIndex = 0;

    function resize() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      const before = cam.aspect;
      cam.aspect = w / h; renderer.setSize(w, h, false); if (post) post.size(Math.round(w * dpr), Math.round(h * dpr)); cam.updateProjectionMatrix();
      if (mode !== "seat" && !flight && (!sized || Math.abs(before - cam.aspect) > .05)) { Object.assign(orb, baseOrbit(mode)); sized = true; }
    }
    const ro = new ResizeObserver(resize); ro.observe(host); resize();

    const approach = (v, goal, rate, dt) => (slow ? goal : v < goal ? Math.min(goal, v + rate * dt) : Math.max(goal, v - rate * dt));
    function frame(dt) {
      const now = performance.now() / 1000, r0 = roofK, d0 = doorK;
      idle += dt;
      roofK = approach(roofK, roofGoal, .9, dt); doorK = approach(doorK, doorGoal, .7, dt);
      if (r0 !== roofK) bus.setRoof(ease(roofK));
      if (d0 !== doorK) bus.setDoor(ease(doorK));
      if (r0 !== roofK || d0 !== doorK) renderer.shadowMap.needsUpdate = true;

      if (flight) {
        const f = flight; f.t = Math.min(1, f.t + dt / f.secs);
        const k = ease(f.t);
        (f.at || []).forEach((a) => { if (!a.done && f.t >= a[0]) { a.done = true; a[1](); } });
        if (f.orbit) {
          Object.keys(f.b).forEach((key) => (orb[key] = mix(f.a[key], f.b[key], k)));
          cam.position.copy(orbPos(orb)); cam.lookAt(orb.tx, orb.ty, orb.tz);
        } else {
          /* the walk keeps a steadier pace than a plain ease curve */
          const s = mix(f.t * f.t * (3 - 2 * f.t), f.t, .35), u = f.pos.getUtoTmapping(s);
          cam.position.copy(f.pos.getPoint(u)); cam.lookAt(f.lk.getPoint(u));
        }
        cam.fov = mix(f.f0, f.f1, k); cam.updateProjectionMatrix();
        if (f.t >= 1) { flight = null; idle = 0; if (mode === "seat") { roofGoal = 0; doorGoal = 0; } o.onMode(mode, seat, false); }
      } else if (mode === "seat") {
        const sway = slow ? 0 : Math.min(1, speed / 9);
        cam.position.copy(eye(seat));
        cam.position.y += Math.sin(now * 7.3) * .0022 * sway; cam.position.x += Math.sin(now * 2.1) * .002 * sway;
        cam.rotation.set(look.pitch, look.yaw, 0, "YXZ");
        if (Math.abs(cam.fov - look.fov) > .01) { cam.fov = mix(cam.fov, look.fov, Math.min(1, dt * 10)); cam.updateProjectionMatrix(); }
      } else {
        if (mode === "out" && !slow && !ptr.size && idle > 1.2) orb.th += dt * .16;
        cam.position.copy(orbPos(orb)); cam.lookAt(orb.tx, orb.ty, orb.tz);
      }
      /* once the passenger is seated, the bus drives off */
      speed = approach(speed, mode === "seat" && !flight && !slow ? 9 : 0, 3, dt);
      const inside = Math.abs(cam.position.x) < HW && Math.abs(cam.position.z) < P.len / 2 && cam.position.y < 2.3;
      world.move(speed * dt, mode === "seat" && !flight || inside ? null : cam.position, cam.position);
      renderer.toneMappingExposure = mix(renderer.toneMappingExposure, inside ? expoIn : expoOut, dt ? Math.min(1, dt * 2.2) : 1);

      Object.keys(bus.pins).forEach((n) => {
        const s = P.seats[n], sp = bus.pins[n];
        sp.position.set(s.x, mix(2.75, 1.4, roofK) + (slow ? 0 : Math.sin(now * 2.4) * .06), s.z + .15);
        const near = cam.position.distanceTo(sp.position), k = clamp(near * .05, .25, 1.1) * (+n === seat ? 1.15 : .85);
        sp.visible = mode !== "seat" || (!!flight && near > 4);
        sp.scale.set(k * .8, k, 1);
      });
      if (post) post.render(scene, cam); else renderer.render(scene, cam);
    }
    let last = performance.now();
    function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(.12, Math.max(0, (now - last) / 1000)); last = now; frame(dt); adapt(now); }
    /* slow device: first drop the contact shadows, then the resolution */
    let fN = 0, fT = 0;
    function adapt(now) {
      if (!fT) fT = now;
      if (++fN < 45) return;
      const ms = (now - fT) / fN; fN = 0; fT = 0;
      if (ms < 42 || document.hidden) return;
      if (post) { post.dispose(); post = null; } else if (dpr > 1) { dpr = 1; renderer.setPixelRatio(1); } else return;
      resize();
    }
    bus.setRoof(0); bus.setDoor(0); renderer.shadowMap.needsUpdate = true;
    frame(0);
    raf = requestAnimationFrame(loop);

    return {
      go, frame, info: (n) => P.seats[n],
      get mode() { return mode; }, get busy() { return !!flight; },
      destroy() {
        cancelAnimationFrame(raf); ro.disconnect(); off.forEach((f) => f());
        scene.traverse((x) => {
          if (x.geometry) x.geometry.dispose();
          [].concat(x.material || []).forEach((m) => { if (m.map) m.map.dispose(); if (m.normalMap) m.normalMap.dispose(); m.dispose(); });
          if (x.isInstancedMesh) x.dispose();
        });
        if (post) post.dispose();
        env.dispose(); sun.shadow.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
      }
    };
  }

  return {
    /** opts: { bus, ty, layout, seats, seat, route, onMode(mode, seat, moving) } */
    open(host, opts) {
      this.close();
      const token = (run = { view: null });
      return loadAll(timeOfDay(opts.bus.dep)).then((assets) => {
        if (run !== token) return null; // closed while loading
        token.view = start(host, opts, assets);
        return token.view;
      });
    },
    close() { if (run && run.view) run.view.destroy(); run = null; }
  };
})();
