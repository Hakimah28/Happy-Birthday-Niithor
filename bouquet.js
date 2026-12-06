/**
 * Real-Time 3D WebGL 24-Rose Bouquet Renderer
 * - Uses Paul Nylander's 3D Parametric Spiral Rose Surface for 24 sculpted roses (1 + 5 + 8 + 10)
 * - Includes 12 curved emerald leaves, 24 stems, pleated translucent silk wrap, and 3D golden bow
 * - Holographic Velvet + Fresnel Starlight Rim Shader to harmonize with the Heart aesthetic
 */
class RoseBouquet3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.vertexCount = 0;
    this.active = false;
    this.meshBuilt = false;

    try {
      this.gl =
        canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true }) ||
        canvas.getContext("experimental-webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true });
      if (this.gl) {
        this.initGL();
      }
    } catch {
      this.gl = null;
    }
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    this.width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 390);
    this.height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 844);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.width < 640 ? 1.35 : 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
    const aspect = this.width / Math.max(1, this.height);
    this.projMatrix = this.makePerspective((42 * Math.PI) / 180, aspect, 0.1, 100.0);
  }

  makePerspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  compileShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Bouquet shader error:", gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  initGL() {
    const gl = this.gl;

    const vsSrc = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec3 aCol;
      attribute vec3 aRimCol;
      attribute float aMat;

      uniform mat4 uProj;
      uniform float uRotY;
      uniform float uTiltX;
      uniform float uScale;

      varying vec3 vNorm;
      varying vec3 vViewPos;
      varying vec3 vCol;
      varying vec3 vRimCol;
      varying float vMat;

      void main() {
        float cy = cos(uRotY), sy = sin(uRotY);
        float cx = cos(uTiltX), sx = sin(uTiltX);

        vec3 p = aPos * uScale;
        vec3 pY = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);
        vec3 pX = vec3(pY.x, pY.y * cx - pY.z * sx, pY.y * sx + pY.z * cx);

        vec3 nY = vec3(aNorm.x * cy - aNorm.z * sy, aNorm.y, aNorm.x * sy + aNorm.z * cy);
        vec3 nX = vec3(nY.x, nY.y * cx - nY.z * sx, nY.y * sx + nY.z * cx);

        vec4 mvPos = vec4(pX.x, pX.y + 0.08, pX.z - 4.35, 1.0);
        gl_Position = uProj * mvPos;

        vNorm = normalize(nX);
        vViewPos = -mvPos.xyz;
        vCol = aCol;
        vRimCol = aRimCol;
        vMat = aMat;
      }
    `;

    const fsSrc = `
      precision mediump float;
      varying vec3 vNorm;
      varying vec3 vViewPos;
      varying vec3 vCol;
      varying vec3 vRimCol;
      varying float vMat;

      uniform float uTime;

      void main() {
        vec3 N = normalize(vNorm);
        vec3 V = normalize(vViewPos);

        // Double-sided lighting so thin petals & silk wrap look lush from all angles
        if (dot(N, V) < 0.0) N = -N;

        vec3 L1 = normalize(vec3(0.55, 0.85, 0.75));
        vec3 L2 = normalize(vec3(-0.7, 0.35, 0.5));

        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0) * 0.45;
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 1.85);

        // Velvet + luminous holographic starlight rim glow
        vec3 base = vCol * (0.34 + diff1 * 0.72 + diff2);

        // Specular sheen for gold bow & silk organza
        vec3 H = normalize(L1 + V);
        float spec = pow(max(dot(N, H), 0.0), mix(16.0, 48.0, clamp(vMat, 0.0, 1.0))) * (0.25 + vMat * 0.45);

        // Micro-starlight glitter twinkling across petals
        float seed = dot(floor(vViewPos.xy * 95.0), vec2(12.9898, 78.233));
        float rnd = fract(sin(seed) * 43758.5453);
        float sparkle = step(0.965, rnd) * (0.5 + 0.5 * sin(uTime * 5.0 + rnd * 40.0));

        float pulse = 0.90 + 0.10 * sin(uTime * 2.2 + vViewPos.x * 6.0 + vViewPos.y * 5.0);
        vec3 color = base + vRimCol * (fresnel * 1.12 * pulse) + vec3(1.0, 0.96, 0.98) * (spec + sparkle * 0.9);

        // Translucent organza wrap (vMat ~ 1.0) lets stems glow softly through!
        float alpha = vMat < 0.5 ? 0.98 : (vMat < 1.3 ? clamp(0.32 + fresnel * 0.58, 0.30, 0.92) : 0.98);
        gl_FragColor = vec4(color, alpha);
      }
    `;

    const vs = this.compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
      this.gl = null;
      return;
    }
    this.prog = gl.createProgram();
    gl.attachShader(this.prog, vs);
    gl.attachShader(this.prog, fs);
    gl.linkProgram(this.prog);
    if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) {
      this.gl = null;
      return;
    }

    this.bufPos = gl.createBuffer();
    this.bufNorm = gl.createBuffer();
    this.bufCol = gl.createBuffer();
    this.bufRim = gl.createBuffer();
    this.bufMat = gl.createBuffer();
  }

  /**
   * Paul Nylander 3D Parametric Rose Surface point in local rose space
   */
  evalRosePoint(u, theta) {
    const phi0 = (Math.PI / 2) * Math.exp(-theta / (8 * Math.PI));
    const tMod = ((3.6 * theta) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const x1 = 1 - 0.5 * Math.pow(1.25 * Math.pow(1 - tMod / Math.PI, 2) - 0.25, 2);
    const hangDown = 2 * u * u * Math.pow(1.3 * u - 1, 2) * Math.sin(phi0);
    const rho = x1 * (u * Math.sin(phi0) + hangDown * Math.cos(phi0));
    const y = x1 * (u * Math.cos(phi0) - hangDown * Math.sin(phi0));
    const x = rho * Math.sin(theta);
    const z = rho * Math.cos(theta);
    return [x, y, z];
  }

  pushTri(verts, p0, p1, p2, n0, n1, n2, c0, c1, c2, rimCol, matVal) {
    verts.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    verts.norm.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
    verts.col.push(c0[0], c0[1], c0[2], c1[0], c1[1], c1[2], c2[0], c2[1], c2[2]);
    verts.rim.push(
      rimCol[0], rimCol[1], rimCol[2],
      rimCol[0], rimCol[1], rimCol[2],
      rimCol[0], rimCol[1], rimCol[2]
    );
    verts.mat.push(matVal, matVal, matVal);
  }

  computeTriNormal(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  }

  rotatePoint(p, rx, rz, rySpin = 0) {
    // Spin around local Y
    const cS = Math.cos(rySpin), sS = Math.sin(rySpin);
    const x0 = p[0] * cS - p[2] * sS;
    const z0 = p[0] * sS + p[2] * cS;
    const y0 = p[1];

    // Tilt around X
    const cX = Math.cos(rx), sX = Math.sin(rx);
    const y1 = y0 * cX - z0 * sX;
    const z1 = y0 * sX + z0 * cX;

    // Tilt around Z
    const cZ = Math.cos(rz), sZ = Math.sin(rz);
    const x2 = x0 * cZ - y1 * sZ;
    const y2 = x0 * sZ + y1 * cZ;
    return [x2, y2, z1];
  }

  addTube(verts, pA, pB, rA, rB, sides, col, rimCol, matVal) {
    const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const dir = [dx / len, dy / len, dz / len];
    const up = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    // Right = cross(dir, up)
    const rx = dir[1] * up[2] - dir[2] * up[1];
    const ry = dir[2] * up[0] - dir[0] * up[2];
    const rz = dir[0] * up[1] - dir[1] * up[0];
    const rLen = Math.hypot(rx, ry, rz) || 1;
    const uVec = [rx / rLen, ry / rLen, rz / rLen];
    const vVec = [
      dir[1] * uVec[2] - dir[2] * uVec[1],
      dir[2] * uVec[0] - dir[0] * uVec[2],
      dir[0] * uVec[1] - dir[1] * uVec[0]
    ];

    for (let s = 0; s < sides; s++) {
      const a0 = (s / sides) * Math.PI * 2;
      const a1 = ((s + 1) / sides) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      const n0 = [uVec[0] * c0 + vVec[0] * s0, uVec[1] * c0 + vVec[1] * s0, uVec[2] * c0 + vVec[2] * s0];
      const n1 = [uVec[0] * c1 + vVec[0] * s1, uVec[1] * c1 + vVec[1] * s1, uVec[2] * c1 + vVec[2] * s1];

      const v00 = [pA[0] + n0[0] * rA, pA[1] + n0[1] * rA, pA[2] + n0[2] * rA];
      const v01 = [pA[0] + n1[0] * rA, pA[1] + n1[1] * rA, pA[2] + n1[2] * rA];
      const v10 = [pB[0] + n0[0] * rB, pB[1] + n0[1] * rB, pB[2] + n0[2] * rB];
      const v11 = [pB[0] + n1[0] * rB, pB[1] + n1[1] * rB, pB[2] + n1[2] * rB];

      this.pushTri(verts, v00, v10, v11, n0, n0, n1, col, col, col, rimCol, matVal);
      this.pushTri(verts, v00, v11, v01, n0, n1, n1, col, col, col, rimCol, matVal);
    }
  }

  buildBouquetMesh() {
    const verts = { pos: [], norm: [], col: [], rim: [], mat: [] };

    // 24 Rose Blooms in a lush 4-tier spherical dome: 1 + 5 + 8 + 10 = 24 roses
    const blooms = [
      { cx: 0, cy: 0.72, cz: 0, rx: 0, rz: 0, scale: 0.23, spin: 0.2 }
    ];
    const rings = [
      { count: 5, rad: 0.26, y: 0.62, tilt: 0.26, scale: 0.205, offset: 0.3 },
      { count: 8, rad: 0.50, y: 0.45, tilt: 0.52, scale: 0.195, offset: 0.55 },
      { count: 10, rad: 0.72, y: 0.23, tilt: 0.76, scale: 0.185, offset: 0.15 }
    ];

    rings.forEach((ring) => {
      for (let b = 0; b < ring.count; b++) {
        const ang = (b / ring.count) * Math.PI * 2 + ring.offset;
        blooms.push({
          cx: Math.cos(ang) * ring.rad,
          cy: ring.y,
          cz: Math.sin(ang) * ring.rad,
          rx: Math.sin(ang) * ring.tilt,
          rz: -Math.cos(ang) * ring.tilt,
          scale: ring.scale,
          spin: ang * 1.7
        });
      }
    });

    // 1. Build 24 Paul Nylander 3D Spiral Rose Meshes
    const uSteps = 9;
    const tSteps = 64;
    const thetaMax = 10.5 * Math.PI;

    blooms.forEach((bl, bIdx) => {
      // Slight rose shade variation between crimson ruby and soft blush rose
      const warmTint = (bIdx % 3) * 0.06;
      const innerCol = [0.42 + warmTint, 0.04, 0.16 + warmTint * 0.5];
      const midCol = [0.85, 0.12 + warmTint, 0.36 + warmTint * 0.8];
      const tipCol = [1.0, 0.48 + warmTint, 0.68];
      const rimCol = [1.0, 0.84, 0.94];

      // Precompute grid for this rose
      const grid = [];
      const colGrid = [];
      for (let ui = 0; ui <= uSteps; ui++) {
        const u = 0.06 + (ui / uSteps) * 0.94;
        const row = [];
        const cRow = [];
        for (let ti = 0; ti <= tSteps; ti++) {
          const theta = (ti / tSteps) * thetaMax;
          const localP = this.evalRosePoint(u, theta);
          const rotP = this.rotatePoint(
            [localP[0] * bl.scale, (localP[1] - 0.15) * bl.scale, localP[2] * bl.scale],
            bl.rx,
            bl.rz,
            bl.spin
          );
          row.push([bl.cx + rotP[0], bl.cy + rotP[1], bl.cz + rotP[2]]);

          // Color gradient from deep bud center -> vibrant rose -> luminous petal tip
          const budFrac = theta / thetaMax; // 0 outer -> 1 center bud
          const mixTip = Math.pow(u, 1.3) * (1 - budFrac * 0.55);
          const r = innerCol[0] * (1 - mixTip) + (midCol[0] * 0.4 + tipCol[0] * 0.6) * mixTip;
          const g = innerCol[1] * (1 - mixTip) + (midCol[1] * 0.4 + tipCol[1] * 0.6) * mixTip;
          const b = innerCol[2] * (1 - mixTip) + (midCol[2] * 0.4 + tipCol[2] * 0.6) * mixTip;
          cRow.push([r, g, b]);
        }
        grid.push(row);
        colGrid.push(cRow);
      }

      // Smooth per-vertex normals across the rose surface (eliminates flat polygon facets)
      const normGrid = [];
      for (let ui = 0; ui <= uSteps; ui++) {
        const nRow = [];
        const uPrev = Math.max(0, ui - 1), uNext = Math.min(uSteps, ui + 1);
        for (let ti = 0; ti <= tSteps; ti++) {
          const tPrev = Math.max(0, ti - 1), tNext = Math.min(tSteps, ti + 1);
          const dU = [
            grid[uNext][ti][0] - grid[uPrev][ti][0],
            grid[uNext][ti][1] - grid[uPrev][ti][1],
            grid[uNext][ti][2] - grid[uPrev][ti][2]
          ];
          const dT = [
            grid[ui][tNext][0] - grid[ui][tPrev][0],
            grid[ui][tNext][1] - grid[ui][tPrev][1],
            grid[ui][tNext][2] - grid[ui][tPrev][2]
          ];
          const nx = dU[1] * dT[2] - dU[2] * dT[1];
          const ny = dU[2] * dT[0] - dU[0] * dT[2];
          const nz = dU[0] * dT[1] - dU[1] * dT[0];
          const len = Math.hypot(nx, ny, nz) || 1;
          nRow.push([nx / len, ny / len, nz / len]);
        }
        normGrid.push(nRow);
      }

      for (let ui = 0; ui < uSteps; ui++) {
        for (let ti = 0; ti < tSteps; ti++) {
          const p00 = grid[ui][ti];
          const p10 = grid[ui + 1][ti];
          const p01 = grid[ui][ti + 1];
          const p11 = grid[ui + 1][ti + 1];

          const n00 = normGrid[ui][ti];
          const n10 = normGrid[ui + 1][ti];
          const n01 = normGrid[ui][ti + 1];
          const n11 = normGrid[ui + 1][ti + 1];

          const c00 = colGrid[ui][ti];
          const c10 = colGrid[ui + 1][ti];
          const c01 = colGrid[ui][ti + 1];
          const c11 = colGrid[ui + 1][ti + 1];

          this.pushTri(verts, p00, p10, p11, n00, n10, n11, c00, c10, c11, rimCol, 0.2);
          this.pushTri(verts, p00, p11, p01, n00, n11, n01, c00, c11, c01, rimCol, 0.2);
        }
      }

      // Stem for this rose converging to waist (0, -0.34, 0)
      this.addTube(
        verts,
        [bl.cx * 0.92, bl.cy - 0.04, bl.cz * 0.92],
        [bl.cx * 0.14, -0.34, bl.cz * 0.14],
        0.015,
        0.013,
        6,
        [0.14, 0.56, 0.30],
        [0.45, 0.92, 0.65],
        0.3
      );
      this.addTube(
        verts,
        [bl.cx * 0.14, -0.34, bl.cz * 0.14],
        [bl.cx * 0.22, -0.86, bl.cz * 0.22],
        0.013,
        0.011,
        6,
        [0.14, 0.52, 0.28],
        [0.4, 0.85, 0.6],
        0.3
      );
    });

    // 2. 12 Curved Emerald Rose Leaves fanning around collar
    const leafCol = [0.12, 0.55, 0.30];
    const leafTipCol = [0.28, 0.82, 0.50];
    const leafRim = [0.58, 1.0, 0.78];
    for (let l = 0; l < 12; l++) {
      const ang = (l / 12) * Math.PI * 2 + 0.2;
      const cosA = Math.cos(ang), sinA = Math.sin(ang);
      const pts = [];
      for (let s = 0; s <= 5; s++) {
        const f = s / 5;
        const dist = 0.64 + f * 0.42;
        const w = Math.sin(f * Math.PI) * 0.13;
        const yArc = 0.18 - f * 0.12 - f * f * 0.06;
        const pCenter = [cosA * dist, yArc, sinA * dist];
        const pLeft = [cosA * dist - sinA * w, yArc + 0.02, sinA * dist + cosA * w];
        const pRight = [cosA * dist + sinA * w, yArc + 0.02, sinA * dist - cosA * w];
        pts.push({ pCenter, pLeft, pRight, f });
      }
      for (let s = 0; s < 5; s++) {
        const a = pts[s], b = pts[s + 1];
        const cA = a.f > 0.5 ? leafTipCol : leafCol;
        const cB = b.f > 0.5 ? leafTipCol : leafCol;
        const nL = this.computeTriNormal(a.pCenter, b.pCenter, b.pLeft);
        const nR = this.computeTriNormal(a.pCenter, b.pRight, b.pCenter);
        this.pushTri(verts, a.pCenter, b.pCenter, b.pLeft, nL, nL, nL, cA, cB, cB, leafRim, 0.3);
        this.pushTri(verts, a.pCenter, b.pLeft, a.pLeft, nL, nL, nL, cA, cB, cA, leafRim, 0.3);
        this.pushTri(verts, a.pCenter, b.pRight, b.pCenter, nR, nR, nR, cA, cB, cB, leafRim, 0.3);
        this.pushTri(verts, a.pCenter, a.pRight, b.pRight, nR, nR, nR, cA, cA, cB, leafRim, 0.3);
      }
    }

    // 2.5 Pure-White Baby's-Breath Star Clusters tucked around the 24 roses
    const babyCol = [0.95, 0.98, 1.0];
    const babyRim = [1.0, 1.0, 1.0];
    for (let c = 0; c < 14; c++) {
      const a = (c / 14) * Math.PI * 2 + 0.15;
      const rr = c % 2 === 0 ? 0.39 : 0.64;
      const cy = c % 2 === 0 ? 0.56 : 0.34;
      const bx = Math.cos(a) * rr;
      const bz = Math.sin(a) * rr;
      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2 + c;
        const pA = [bx + Math.cos(fa) * 0.025, cy + (f % 2) * 0.025, bz + Math.sin(fa) * 0.025];
        const pB = [pA[0], pA[1] + 0.022, pA[2]];
        this.addTube(verts, pA, pB, 0.016, 0.004, 5, babyCol, babyRim, 1.8);
      }
    }

    // 3. Smooth Translucent Pleated Organza Wrapping Cone
    const wrapSegs = 60;
    const wrapRows = 14;
    const wrapColA = [0.92, 0.84, 0.92];
    const wrapColB = [0.99, 0.94, 0.98];
    const wrapRim = [1.0, 0.95, 0.99];

    const wGrid = [];
    for (let r = 0; r <= wrapRows; r++) {
      const f = r / wrapRows;
      const row = [];
      let baseR, y;
      if (f < 0.62) {
        const t = f / 0.62;
        baseR = 0.84 * (1 - t) + 0.19 * t;
        y = 0.18 * (1 - t) + (-0.34) * t;
      } else {
        const t = (f - 0.62) / 0.38;
        baseR = 0.19 * (1 - t) + 0.35 * t;
        y = -0.34 * (1 - t) + (-0.84) * t;
      }
      for (let s = 0; s <= wrapSegs; s++) {
        const ang = (s / wrapSegs) * Math.PI * 2;
        const pleat = Math.sin(ang * 14) * 0.032 * (f < 0.62 ? 1 - (f / 0.62) * 0.65 : 0.45);
        const rad = baseR + pleat;
        const collarWave = f < 0.1 ? Math.sin(ang * 7) * 0.035 * (1 - f * 10) : 0;
        row.push([Math.cos(ang) * rad, y + collarWave, Math.sin(ang) * rad]);
      }
      wGrid.push(row);
    }

    const wNormGrid = [];
    for (let r = 0; r <= wrapRows; r++) {
      const nRow = [];
      const rPrev = Math.max(0, r - 1), rNext = Math.min(wrapRows, r + 1);
      for (let s = 0; s <= wrapSegs; s++) {
        const sPrev = (s - 1 + wrapSegs) % wrapSegs;
        const sNext = (s + 1) % wrapSegs;
        const dR = [
          wGrid[rNext][s][0] - wGrid[rPrev][s][0],
          wGrid[rNext][s][1] - wGrid[rPrev][s][1],
          wGrid[rNext][s][2] - wGrid[rPrev][s][2]
        ];
        const dS = [
          wGrid[r][sNext][0] - wGrid[r][sPrev][0],
          wGrid[r][sNext][1] - wGrid[r][sPrev][1],
          wGrid[r][sNext][2] - wGrid[r][sPrev][2]
        ];
        const nx = dR[1] * dS[2] - dR[2] * dS[1];
        const ny = dR[2] * dS[0] - dR[0] * dS[2];
        const nz = dR[0] * dS[1] - dR[1] * dS[0];
        const len = Math.hypot(nx, ny, nz) || 1;
        nRow.push([nx / len, ny / len, nz / len]);
      }
      wNormGrid.push(nRow);
    }

    for (let r = 0; r < wrapRows; r++) {
      for (let s = 0; s < wrapSegs; s++) {
        const p00 = wGrid[r][s];
        const p10 = wGrid[r + 1][s];
        const p01 = wGrid[r][s + 1];
        const p11 = wGrid[r + 1][s + 1];
        const n00 = wNormGrid[r][s];
        const n10 = wNormGrid[r + 1][s];
        const n01 = wNormGrid[r][s + 1];
        const n11 = wNormGrid[r + 1][s + 1];
        const col = s % 2 === 0 ? wrapColA : wrapColB;
        this.pushTri(verts, p00, p10, p11, n00, n10, n11, col, col, col, wrapRim, 1.0);
        this.pushTri(verts, p00, p11, p01, n00, n11, n01, col, col, col, wrapRim, 1.0);
      }
    }

    // 4. Golden Satin Ribbon Waist Band, Bow Loops & Flowing Tails
    const goldCol = [0.96, 0.76, 0.32];
    const goldRim = [1.0, 0.96, 0.76];

    // Waist ring
    for (let s = 0; s < 32; s++) {
      const a0 = (s / 32) * Math.PI * 2;
      const a1 = ((s + 1) / 32) * Math.PI * 2;
      const p0 = [Math.cos(a0) * 0.21, -0.34, Math.sin(a0) * 0.21];
      const p1 = [Math.cos(a1) * 0.21, -0.34, Math.sin(a1) * 0.21];
      this.addTube(verts, p0, p1, 0.025, 0.025, 6, goldCol, goldRim, 1.6);
    }

    // Figure-8 bow loops on front face (+Z) and back (-Z)
    [-1, 1].forEach((faceZ) => {
      for (let tIdx = 0; tIdx < 28; tIdx++) {
        const t0 = (tIdx / 28) * Math.PI * 2;
        const t1 = ((tIdx + 1) / 28) * Math.PI * 2;
        const p0 = [Math.sin(t0) * 0.24, -0.34 + Math.sin(t0 * 2) * 0.09, faceZ * (0.21 + Math.cos(t0) * 0.04)];
        const p1 = [Math.sin(t1) * 0.24, -0.34 + Math.sin(t1 * 2) * 0.09, faceZ * (0.21 + Math.cos(t1) * 0.04)];
        this.addTube(verts, p0, p1, 0.028, 0.028, 6, goldCol, goldRim, 1.6);
      }
      // Two ribbon tails
      [-1, 1].forEach((side) => {
        for (let k = 0; k < 8; k++) {
          const f0 = k / 8, f1 = (k + 1) / 8;
          const p0 = [side * (0.04 + f0 * 0.18), -0.36 - f0 * 0.42, faceZ * (0.22 + Math.sin(f0 * 4) * 0.04)];
          const p1 = [side * (0.04 + f1 * 0.18), -0.36 - f1 * 0.42, faceZ * (0.22 + Math.sin(f1 * 4) * 0.04)];
          this.addTube(verts, p0, p1, 0.024, 0.02, 5, goldCol, goldRim, 1.6);
        }
      });
    });

    this.vertexCount = verts.pos.length / 3;
    const gl = this.gl;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufPos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts.pos), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufNorm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts.norm), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufCol);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts.col), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufRim);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts.rim), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufMat);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts.mat), gl.STATIC_DRAW);
  }

  render(time, rotY) {
    const gl = this.gl;
    if (!gl || !this.active) return;

    if (!this.meshBuilt) {
      try {
        this.buildBouquetMesh();
        this.meshBuilt = true;
      } catch {
        this.gl = null;
        return;
      }
    }
    if (!this.vertexCount) return;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(this.prog);

    const bind = (buf, name, size) => {
      const loc = gl.getAttribLocation(this.prog, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };

    bind(this.bufPos, "aPos", 3);
    bind(this.bufNorm, "aNorm", 3);
    bind(this.bufCol, "aCol", 3);
    bind(this.bufRim, "aRimCol", 3);
    bind(this.bufMat, "aMat", 1);

    const minDim = Math.min(this.width, this.height);
    const scale = Math.max(0.82, Math.min(1.32, minDim / 680));

    gl.uniformMatrix4fv(gl.getUniformLocation(this.prog, "uProj"), false, this.projMatrix);
    gl.uniform1f(gl.getUniformLocation(this.prog, "uRotY"), rotY);
    gl.uniform1f(gl.getUniformLocation(this.prog, "uTiltX"), 0.28);
    gl.uniform1f(gl.getUniformLocation(this.prog, "uScale"), scale);
    gl.uniform1f(gl.getUniformLocation(this.prog, "uTime"), time);

    gl.drawArrays(gl.TRIANGLES, 0, this.vertexCount);
  }
}

window.RoseBouquet3D = RoseBouquet3D;
