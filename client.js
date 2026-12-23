window.__ModuleLoader__.load({
  id: 'dsh-ascii-shark-ocean',
  factory(require) {
    /*
 * Bundled from stackedlol/ascii-sharks (MIT License, Copyright (c) 2026 drewdi)
 * Low-power adaptation: maxDpr=1, focused 28 FPS, unfocused 6 FPS, hidden 0 FPS.
 */
const __sharksEngine = (function () {
  'use strict';
// --- math.ts ---
let _rngState = 0;
let _useSeededRng = false;
function setSeededRng(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) {
        _rngState = (seed >>> 0) || 1;
        _useSeededRng = true;
    } else {
        _useSeededRng = false;
    }
}
function rng() {
    if (!_useSeededRng) return Math.random();
    let t = _rngState += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const TAU = Math.PI * 2;
const clamp = (v, lo, hi)=>v < lo ? lo : v > hi ? hi : v;
const rand = (lo, hi)=>lo + rng() * (hi - lo);
const randInt = (lo, hi)=>Math.floor(rand(lo, hi + 1));
function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
}
function angleDiff(a, b) {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
}
function hash3(x, y, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}
const K1 = 1 / 260;
const K2 = 1 / 310;
const K3 = 1 / 190;
const CURRENT_SCALE = 3400;
function current(x, y, t, out) {
    const a = x * K1 + t * 0.07;
    const b = y * K2 - t * 0.05;
    const c = (x + y) * K3 + t * 0.11;
    out.x = (-K2 * Math.sin(a) * Math.sin(b) + 0.5 * K3 * Math.cos(c)) * CURRENT_SCALE;
    out.y = (-K1 * Math.cos(a) * Math.cos(b) - 0.5 * K3 * Math.cos(c)) * CURRENT_SCALE;
    return out;
}


// --- species.ts ---
const SPECIES = [
    {
        name: "sardine",
        cruise: 36,
        maxSpeed: 64,
        minSpeed: 18,
        weight: 3,
        schoolSize: [
            18,
            28
        ],
        spacing: [
            1.8,
            1.1
        ],
        align: 1.6,
        cohesion: 1.6,
        jitter: 40,
        mill: 70,
        verticalDrag: 0.5
    },
    {
        name: "anchovy",
        cruise: 46,
        maxSpeed: 78,
        minSpeed: 22,
        weight: 3,
        schoolSize: [
            20,
            32
        ],
        spacing: [
            1.5,
            1
        ],
        align: 3.2,
        cohesion: 0.45,
        jitter: 30,
        mill: 0,
        verticalDrag: 1.4
    },
    {
        name: "silverside",
        cruise: 40,
        maxSpeed: 70,
        minSpeed: 20,
        weight: 3,
        schoolSize: [
            12,
            20
        ],
        spacing: [
            2,
            1.1
        ],
        align: 2.4,
        cohesion: 1.1,
        jitter: 35,
        mill: 0,
        verticalDrag: 1.6
    },
    {
        name: "mackerel",
        cruise: 32,
        maxSpeed: 60,
        minSpeed: 16,
        weight: 2,
        schoolSize: [
            5,
            9
        ],
        spacing: [
            2.6,
            1.3
        ],
        align: 2,
        cohesion: 0.9,
        jitter: 25,
        mill: 0,
        verticalDrag: 2
    },
    {
        name: "goby",
        cruise: 26,
        maxSpeed: 56,
        minSpeed: 10,
        weight: 1,
        schoolSize: [
            8,
            12
        ],
        spacing: [
            1.4,
            1.1
        ],
        align: 0.35,
        cohesion: 1.4,
        jitter: 110,
        mill: 0,
        verticalDrag: 0.3
    }
];
const TOTAL_WEIGHT = SPECIES.reduce((sum, s)=>sum + s.weight, 0);
function pickSpecies() {
    let r = rng() * TOTAL_WEIGHT;
    for(let i = 0; i < SPECIES.length; i++){
        r -= SPECIES[i].weight;
        if (r <= 0) return i;
    }
    return 0;
}


// --- life.ts ---
const GLIDER = [
    ".O.",
    "..O",
    "OOO"
];
const LWSS = [
    ".O..O",
    "O....",
    "O...O",
    "OOOO."
];
const flipH = (p)=>p.map((row)=>[
            ...row
        ].reverse().join(""));
const flipV = (p)=>[
        ...p
    ].reverse();
class Life {
    cols = 0;
    rows = 0;
    cells = new Uint8Array(0);
    age = new Uint8Array(0);
    next = new Uint8Array(0);
    rate = 12;
    sowing = false;
    sowAbove = 0.6;
    sowChance = 0.05;
    generation = 0;
    acc = 0;
    seed;
    constructor(seed = ()=>{}){
        this.seed = seed;
    }
    resize(cols, rows) {
        this.cols = cols;
        this.rows = rows;
        this.cells = new Uint8Array(cols * rows);
        this.age = new Uint8Array(cols * rows);
        this.next = new Uint8Array(cols * rows);
        this.reset();
    }
    reset() {
        this.cells.fill(0);
        this.age.fill(0);
        this.generation = 0;
        this.acc = 0;
        this.seed(this);
    }
    set(c, r) {
        if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
        this.cells[r * this.cols + c] = 1;
        this.age[r * this.cols + c] = 0;
    }
    put(pattern, col, row) {
        for(let r = 0; r < pattern.length; r++){
            for(let c = 0; c < pattern[r].length; c++){
                if (pattern[r][c] === "O") this.set(col + c, row + r);
            }
        }
    }
    soup(c0, r0, c1, r1, density) {
        for(let r = Math.floor(r0); r < r1; r++){
            for(let c = Math.floor(c0); c < c1; c++){
                if (rng() < density) this.set(c, r);
            }
        }
    }
    population() {
        let n = 0;
        for(let i = 0; i < this.cells.length; i++)n += this.cells[i];
        return n;
    }
    step(dt, occupied, field) {
        this.acc += dt;
        const period = 1 / this.rate;
        if (this.acc < period) return;
        this.acc = Math.min(this.acc - period, period);
        const { cols, rows, cells, next, age } = this;
        for(let r = 0; r < rows; r++){
            const up = r > 0;
            const down = r < rows - 1;
            for(let c = 0; c < cols; c++){
                const i = r * cols + c;
                const left = c > 0;
                const right = c < cols - 1;
                let n = 0;
                if (up) {
                    n += cells[i - cols];
                    if (left) n += cells[i - cols - 1];
                    if (right) n += cells[i - cols + 1];
                }
                if (left) n += cells[i - 1];
                if (right) n += cells[i + 1];
                if (down) {
                    n += cells[i + cols];
                    if (left) n += cells[i + cols - 1];
                    if (right) n += cells[i + cols + 1];
                }
                next[i] = n === 3 || n === 2 && cells[i] === 1 ? 1 : 0;
            }
        }
        if (occupied) {
            for(let i = 0; i < next.length; i++)if (occupied[i]) next[i] = 0;
        }
        if (this.sowing && field) {
            for(let i = 0; i < next.length; i++){
                if (!next[i] && field[i] > this.sowAbove && !(occupied && occupied[i]) && rng() < this.sowChance) {
                    next[i] = 1;
                    cells[i] = 0;
                }
            }
        }
        for(let i = 0; i < next.length; i++)age[i] = next[i] ? cells[i] ? Math.min(255, age[i] + 1) : 0 : 0;
        this.cells = next;
        this.next = cells;
        this.generation++;
    }
}


// --- world.ts ---


const SHARK_NODES = 20;
const DEFAULT_SHARKS = [
    {
        kind: "classic",
        size: 1
    },
    {
        kind: "classic",
        size: 0.7
    },
    {
        kind: "classic",
        size: 0.84
    },
    {
        kind: "classic",
        size: 0.77
    }
];
const FISH_SEPARATION_K = 420;
const FISH_ALIGN_K = 1.4;
const FISH_COHESION_K = 1;
const FISH_FLEE_K = 1100;
const BLIND_COS = -0.6;
class World {
    sharkSpecs;
    fishCount;
    clearCentre;
    contain;
    width = 0;
    height = 0;
    time = 0;
    fish = [];
    sharks = [];
    events = [];
    pointer = {
        x: 0,
        y: 0,
        active: false
    };
    perception = 60;
    sepX = [];
    sepY = [];
    foreignSep = 40;
    bucketCols = 0;
    bucketRows = 0;
    bucketHead = new Int32Array(0);
    bucketCount = new Uint16Array(0);
    bucketNext = new Int32Array(0);
    lastSpawn = 0;
    tmp = {
        x: 0,
        y: 0
    };
    constructor(sharkSpecs = DEFAULT_SHARKS, fishCount, clearCentre = true, contain = false){
        this.sharkSpecs = sharkSpecs;
        this.fishCount = fishCount;
        this.clearCentre = clearCentre;
        this.contain = contain;
    }
    insetFor(length) {
        return length * 0.3;
    }
    fitInFrame(nodes, inset) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for(let k = 0; k < SHARK_NODES; k++){
            const x = nodes[k * 2];
            const y = nodes[k * 2 + 1];
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        const sx = minX < inset ? inset - minX : maxX > this.width - inset ? this.width - inset - maxX : 0;
        const sy = minY < inset ? inset - minY : maxY > this.height - inset ? this.height - inset - maxY : 0;
        if (sx === 0 && sy === 0) return;
        for(let k = 0; k < SHARK_NODES; k++){
            nodes[k * 2] += sx;
            nodes[k * 2 + 1] += sy;
        }
    }
    resize(width, height, cellW, cellH) {
        const first = this.width === 0;
        this.width = width;
        this.height = height;
        this.sepX = SPECIES.map((sp)=>sp.spacing[0] * cellW);
        this.sepY = SPECIES.map((sp)=>sp.spacing[1] * cellH);
        this.perception = Math.max(cellH * 3, cellW * 5.5);
        this.foreignSep = cellW * 3;
        if (first || this.fish.length === 0) {
            this.seed();
            return;
        }
        for (const f of this.fish){
            f.x = clamp(f.x, 0, width);
            f.y = clamp(f.y, 0, height);
        }
    }
    seed() {
        const { width: W, height: H } = this;
        const minSide = Math.min(W, H);
        const baseLength = clamp(minSide * 0.44, 170, 430);
        const sharkCount = this.sharkSpecs.length;
        this.sharks = [];
        for(let i = 0; i < sharkCount; i++){
            const { kind, size } = this.sharkSpecs[i];
            const length = baseLength * size;
            const inset = this.insetFor(length);
            const orbitRadius = this.contain ? Math.max(minSide * 0.1, Math.min(minSide * rand(0.28, 0.4), H / 2 - inset - length * 0.1, (W / 2 - inset) / (W / minSide * 0.9))) : minSide * rand(0.28, 0.4);
            const a = i / sharkCount * TAU + rand(-0.4, 0.4);
            const orbitDir = i % 2 === 0 ? 1 : -1;
            const x = W / 2 + Math.cos(a) * orbitRadius * (W / minSide) * 0.9;
            const y = H / 2 + Math.sin(a) * orbitRadius;
            const heading = a + orbitDir * Math.PI / 2;
            const nodes = new Float32Array(SHARK_NODES * 2);
            const seg = length / (SHARK_NODES - 1);
            for(let n = 0; n < SHARK_NODES; n++){
                nodes[n * 2] = x - Math.cos(heading) * seg * n;
                nodes[n * 2 + 1] = y - Math.sin(heading) * seg * n;
            }
            if (this.contain) this.fitInFrame(nodes, inset);
            this.sharks.push({
                id: i + 1,
                kind,
                length,
                nodes,
                heading,
                speed: 30,
                phase: rand(0, TAU),
                turn: 0,
                hunger: rand(0.25, 0.75),
                wander: 0,
                orbitDir,
                orbitRadius,
                target: null,
                retargetAt: 0,
                depth: clamp(size, 0, 1)
            });
        }
        this.sharks.sort((a, b)=>a.length - b.length);
        const total = this.fishCount ?? clamp(Math.round(W * H / 4400), 85, 340);
        this.fish = [];
        while(this.fish.length < total){
            const species = pickSpecies();
            const sp = SPECIES[species];
            const size = Math.min(randInt(sp.schoolSize[0], sp.schoolSize[1]), total - this.fish.length);
            const millDir = rng() < 0.5 ? 1 : -1;
            const cx = rand(W * 0.06, W * 0.94);
            const cy = rand(H * 0.08, H * 0.92);
            const dir = (rng() < 0.5 ? 0 : Math.PI) + rand(-0.5, 0.5);
            for(let k = 0; k < size; k++){
                this.fish.push({
                    x: cx + rand(-1, 1) * this.sepX[species] * Math.sqrt(size),
                    y: cy + rand(-1, 1) * this.sepY[species] * Math.sqrt(size) * 0.6,
                    vx: Math.cos(dir) * sp.cruise,
                    vy: Math.sin(dir) * sp.cruise,
                    species,
                    alarm: 0,
                    alive: true,
                    respawnAt: 0,
                    phase: rand(0, TAU),
                    turn: 0,
                    depth: rand(0.55, 1),
                    millDir
                });
            }
        }
        this.bucketNext = new Int32Array(this.fish.length);
    }
    splash(x, y) {
        this.events.push({
            kind: "splash",
            x,
            y
        });
        const r = 240;
        for (const f of this.fish){
            if (!f.alive) continue;
            const dx = f.x - x;
            const dy = f.y - y;
            const d = Math.hypot(dx, dy);
            if (d > r || d < 1e-3) continue;
            const k = (1 - d / r) * 260;
            f.vx += dx / d * k;
            f.vy += dy / d * k;
            f.alarm = 1;
        }
    }
    step(dt) {
        this.time += dt;
        this.rebuildHash();
        this.stepFish(dt);
        this.stepSharks(dt);
        this.respawn();
    }
    rebuildHash() {
        const size = this.perception;
        const pad = 2;
        this.bucketCols = Math.ceil(this.width / size) + pad * 2;
        this.bucketRows = Math.ceil(this.height / size) + pad * 2;
        const n = this.bucketCols * this.bucketRows;
        if (this.bucketHead.length !== n) {
            this.bucketHead = new Int32Array(n);
            this.bucketCount = new Uint16Array(n);
        }
        this.bucketHead.fill(-1);
        this.bucketCount.fill(0);
        if (this.bucketNext.length !== this.fish.length) {
            this.bucketNext = new Int32Array(this.fish.length);
        }
        for(let i = 0; i < this.fish.length; i++){
            const f = this.fish[i];
            if (!f.alive) continue;
            const b = this.bucketOf(f.x, f.y);
            this.bucketNext[i] = this.bucketHead[b];
            this.bucketHead[b] = i;
            this.bucketCount[b]++;
        }
    }
    bucketOf(x, y) {
        const size = this.perception;
        const c = clamp(Math.floor(x / size) + 2, 0, this.bucketCols - 1);
        const r = clamp(Math.floor(y / size) + 2, 0, this.bucketRows - 1);
        return r * this.bucketCols + c;
    }
    stepFish(dt) {
        const { fish, sharks, pointer, width: W, height: H, time } = this;
        const R = this.perception;
        const R2 = R * R;
        const foreignSep = this.foreignSep;
        const size = this.perception;
        const cols = this.bucketCols;
        const rows = this.bucketRows;
        const head = this.bucketHead;
        const next = this.bucketNext;
        const cur = this.tmp;
        const calmDecay = Math.exp(-dt * 0.7);
        const contagion = Math.min(1, dt * 6);
        for(let i = 0; i < fish.length; i++){
            const f = fish[i];
            if (!f.alive) continue;
            const sp = SPECIES[f.species];
            const spread = 1 + 1.8 * f.alarm;
            const sepX = this.sepX[f.species] * spread;
            const sepY = this.sepY[f.species] * spread;
            const speed = Math.hypot(f.vx, f.vy) || 1;
            const hx = f.vx / speed;
            const hy = f.vy / speed;
            let ax = 0;
            let ay = 0;
            let sx = 0;
            let sy = 0;
            let avx = 0;
            let avy = 0;
            let cx = 0;
            let cy = 0;
            let n = 0;
            let neighbourAlarm = 0;
            const bc = clamp(Math.floor(f.x / size) + 2, 0, cols - 1);
            const br = clamp(Math.floor(f.y / size) + 2, 0, rows - 1);
            for(let r = Math.max(0, br - 1); r <= Math.min(rows - 1, br + 1); r++){
                for(let c = Math.max(0, bc - 1); c <= Math.min(cols - 1, bc + 1); c++){
                    let j = head[r * cols + c];
                    while(j !== -1){
                        if (j !== i) {
                            const o = fish[j];
                            const dx = o.x - f.x;
                            const dy = o.y - f.y;
                            const d2 = dx * dx + dy * dy;
                            if (d2 < R2 && d2 > 1e-6) {
                                const d = Math.sqrt(d2);
                                if ((dx * hx + dy * hy) / d > BLIND_COS) {
                                    const qx = dx / sepX;
                                    const qy = dy / sepY;
                                    const q2 = qx * qx + qy * qy;
                                    if (q2 < 1) {
                                        const q = Math.sqrt(q2) || 1e-3;
                                        const k = (1 - q) / q;
                                        sx -= qx * k;
                                        sy -= qy * k;
                                    }
                                    if (o.species === f.species) {
                                        avx += o.vx;
                                        avy += o.vy;
                                        cx += dx;
                                        cy += dy;
                                        n++;
                                    } else if (d < foreignSep) {
                                        const k = (1 - d / foreignSep) / d * 0.6;
                                        sx -= dx * k;
                                        sy -= dy * k;
                                    }
                                    if (o.alarm > neighbourAlarm) neighbourAlarm = o.alarm;
                                }
                            }
                        }
                        j = next[j];
                    }
                }
            }
            ax += sx * FISH_SEPARATION_K;
            ay += sy * FISH_SEPARATION_K;
            if (n > 0) {
                const alignK = FISH_ALIGN_K * sp.align;
                const cohesionK = FISH_COHESION_K * sp.cohesion * (1 - 0.8 * f.alarm);
                ax += (avx / n - f.vx) * alignK + cx / n * cohesionK;
                ay += (avy / n - f.vy) * alignK + cy / n * cohesionK;
                if (sp.mill > 0) {
                    const cl = Math.hypot(cx, cy) || 1;
                    ax += -cy / cl * f.millDir * sp.mill * (1 - f.alarm);
                    ay += cx / cl * f.millDir * sp.mill * (1 - f.alarm);
                }
            }
            let fear = 0;
            for (const sh of sharks){
                const fearR = sh.length * 0.6 + 60;
                let best = Infinity;
                let bx = 0;
                let by = 0;
                for(let k = 0; k <= 12; k += 3){
                    const nx = sh.nodes[k * 2];
                    const ny = sh.nodes[k * 2 + 1];
                    const d2 = (f.x - nx) ** 2 + (f.y - ny) ** 2;
                    if (d2 < best) {
                        best = d2;
                        bx = nx;
                        by = ny;
                    }
                }
                const d = Math.sqrt(best);
                if (d >= fearR || d < 1e-3) continue;
                let w = 1 - d / fearR;
                w *= w;
                const awayX = (f.x - bx) / d;
                const awayY = (f.y - by) / d;
                const shx = Math.cos(sh.heading);
                const shy = Math.sin(sh.heading);
                const side = shx * (f.y - sh.nodes[1]) - shy * (f.x - sh.nodes[0]) >= 0 ? 1 : -1;
                ax += (awayX * 0.7 - shy * side * 0.9) * FISH_FLEE_K * w;
                ay += (awayY * 0.7 + shx * side * 0.9) * FISH_FLEE_K * w;
                fear = Math.max(fear, Math.sqrt(w));
            }
            if (pointer.active) {
                const pr = 130;
                const dx = f.x - pointer.x;
                const dy = f.y - pointer.y;
                const d = Math.hypot(dx, dy);
                if (d < pr && d > 1e-3) {
                    const w = (1 - d / pr) ** 2;
                    ax += dx / d * FISH_FLEE_K * w;
                    ay += dy / d * FISH_FLEE_K * w;
                    fear = Math.max(fear, Math.sqrt(w) * 0.8);
                }
            }
            let alarm = Math.max(f.alarm * calmDecay, fear);
            const relayed = neighbourAlarm * 0.86;
            if (relayed > alarm) alarm += (relayed - alarm) * contagion;
            f.alarm = alarm;
            const m = 36;
            if (f.x < m) ax += (m - f.x) * 7;
            else if (f.x > W - m) ax -= (f.x - (W - m)) * 7;
            if (f.y < m) ay += (m - f.y) * 7;
            else if (f.y > H - m) ay -= (f.y - (H - m)) * 7;
            current(f.x, f.y, time, cur);
            ax += cur.x * 0.5 + (rng() - 0.5) * sp.jitter;
            ay += cur.y * 0.5 + (rng() - 0.5) * sp.jitter;
            ay -= f.vy * sp.verticalDrag * (1 - 0.7 * f.alarm);
            const preferred = sp.cruise * (1 + 1.3 * f.alarm);
            ax += (preferred - speed) * hx * 1.6;
            ay += (preferred - speed) * hy * 1.6;
            const before = Math.atan2(f.vy, f.vx);
            f.vx += ax * dt;
            f.vy += ay * dt;
            const maxSpeed = sp.maxSpeed * (1 + 1.8 * f.alarm);
            const s = Math.hypot(f.vx, f.vy);
            if (s > maxSpeed) {
                f.vx *= maxSpeed / s;
                f.vy *= maxSpeed / s;
            } else if (s < sp.minSpeed && s > 1e-3) {
                f.vx *= sp.minSpeed / s;
                f.vy *= sp.minSpeed / s;
            }
            f.turn += (angleDiff(before, Math.atan2(f.vy, f.vx)) / dt - f.turn) * Math.min(1, dt * 8);
            f.phase += dt * (7 + Math.hypot(f.vx, f.vy) * 0.12);
            f.x = clamp(f.x + f.vx * dt, -60, W + 60);
            f.y = clamp(f.y + f.vy * dt, -60, H + 60);
        }
    }
    stepSharks(dt) {
        const { sharks, width: W, height: H, time } = this;
        const minSide = Math.min(W, H);
        const cxW = W / 2;
        const cyW = H / 2;
        for (const sh of sharks){
            const L = sh.length;
            const nodes = sh.nodes;
            const hx = nodes[0];
            const hy = nodes[1];
            sh.hunger = Math.min(1, sh.hunger + dt * 0.03);
            let dx = Math.cos(sh.heading);
            let dy = Math.sin(sh.heading);
            sh.wander = clamp(sh.wander + (rng() - 0.5) * dt * 3.2, -1.1, 1.1);
            dx += Math.cos(sh.heading + sh.wander) * 0.45;
            dy += Math.sin(sh.heading + sh.wander) * 0.45;
            if (time >= sh.retargetAt) {
                sh.target = this.findPrey(sh);
                sh.retargetAt = time + 0.45;
            }
            const t = sh.target;
            let hunting = false;
            let closing = 0;
            if (t && t.alive && sh.hunger > 0.3) {
                const tx = t.x + t.vx * 0.35 - hx;
                const ty = t.y + t.vy * 0.35 - hy;
                const d = Math.hypot(tx, ty) || 1;
                const w = 1.4 + 2.6 * sh.hunger;
                dx += tx / d * w;
                dy += ty / d * w;
                hunting = true;
                closing = clamp(1 - d / (L * 0.9), 0, 1);
            } else {
                const rx = (hx - cxW) / (W / minSide);
                const ry = hy - cyW;
                const r = Math.hypot(rx, ry) || 1;
                const radius = sh.orbitRadius * (1 + 0.15 * Math.sin(time * 0.05 + sh.id));
                const radial = clamp((radius - r) / radius, -1, 1);
                dx += (-ry / r * sh.orbitDir + rx / r * radial * 0.9) * 0.55;
                dy += (rx / r * sh.orbitDir + ry / r * radial * 0.9) * 0.55;
            }
            for (const other of sharks){
                if (other === sh) continue;
                for(let k = 0; k < SHARK_NODES; k += 4){
                    const ox = hx - other.nodes[k * 2];
                    const oy = hy - other.nodes[k * 2 + 1];
                    const d = Math.hypot(ox, oy);
                    const range = (L + other.length) * 0.45;
                    if (d < range && d > 1e-3) {
                        const w = (1 - d / range) * 3;
                        dx += ox / d * w;
                        dy += oy / d * w;
                    }
                }
            }
            const ex = (hx - cxW) / (W * 0.3);
            const ey = (hy - cyW) / (H * 0.16);
            const e2 = ex * ex + ey * ey;
            if (this.clearCentre && e2 < 1) {
                const e = Math.sqrt(e2) || 1e-3;
                const w = (1 - e) * (hunting ? 1 : 2.5);
                dx += ex / e * w;
                dy += ey / e * w;
            }
            const inset = this.insetFor(L);
            if (this.contain) {
                const band = L * 0.65;
                let minX = hx;
                let maxX = hx;
                let minY = hy;
                let maxY = hy;
                for(let k = 1; k < SHARK_NODES; k++){
                    const x = nodes[k * 2];
                    const y = nodes[k * 2 + 1];
                    if (x < minX) minX = x;
                    else if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    else if (y > maxY) maxY = y;
                }
                let px = 0;
                let py = 0;
                if (minX - inset < band) px += 1 - (minX - inset) / band;
                if (W - inset - maxX < band) px -= 1 - (W - inset - maxX) / band;
                if (minY - inset < band) py += 1 - (minY - inset) / band;
                if (H - inset - maxY < band) py -= 1 - (H - inset - maxY) / band;
                const m = Math.hypot(px, py);
                if (m > 1e-3) {
                    const w = Math.sqrt(Math.min(1, m)) * 8;
                    dx += px / m * w;
                    dy += py / m * w;
                }
            } else {
                const over = Math.max(-hx, hx - W, -hy, hy - H);
                if (over > -L * 0.05) {
                    const w = clamp((over + L * 0.05) / (L * 0.35), 0, 1) * 3.5;
                    const toX = cxW - hx;
                    const toY = cyW - hy;
                    const d = Math.hypot(toX, toY) || 1;
                    dx += toX / d * w;
                    dy += toY / d * w;
                }
            }
            const desired = Math.atan2(dy, dx);
            const agility = Math.min(hunting ? 1.7 + closing : 0.8, sh.speed / (L * 0.22));
            const maxTurn = agility * dt;
            const turned = clamp(angleDiff(sh.heading, desired), -maxTurn, maxTurn);
            sh.heading += turned;
            sh.turn += (turned / dt - sh.turn) * Math.min(1, dt * 3);
            const cruise = 30 + L * 0.04;
            const targetSpeed = hunting ? cruise * (1.45 + closing * 1.5) : cruise;
            sh.speed += (targetSpeed - sh.speed) * Math.min(1, dt * 1.1);
            sh.phase += dt * (2 + sh.speed / 24);
            nodes[0] += Math.cos(sh.heading) * sh.speed * dt;
            nodes[1] += Math.sin(sh.heading) * sh.speed * dt;
            if (this.contain) {
                nodes[0] = clamp(nodes[0], inset, W - inset);
                nodes[1] = clamp(nodes[1], inset, H - inset);
            }
            const seg = L / (SHARK_NODES - 1);
            const maxBend = 0.16;
            let prevAngle = sh.heading + Math.PI;
            for(let k = 1; k < SHARK_NODES; k++){
                const px = nodes[(k - 1) * 2];
                const py = nodes[(k - 1) * 2 + 1];
                let angle = Math.atan2(nodes[k * 2 + 1] - py, nodes[k * 2] - px);
                angle = prevAngle + clamp(angleDiff(prevAngle, angle), -maxBend, maxBend);
                nodes[k * 2] = px + Math.cos(angle) * seg;
                nodes[k * 2 + 1] = py + Math.sin(angle) * seg;
                prevAngle = angle;
            }
            if (this.contain) this.fitInFrame(nodes, inset);
            if (sh.hunger > 0.15) {
                const mouthR = L * 0.05 + 8;
                const mx = nodes[0];
                const my = nodes[1];
                for (const f of this.fish){
                    if (!f.alive) continue;
                    if ((f.x - mx) ** 2 + (f.y - my) ** 2 < mouthR * mouthR) {
                        f.alive = false;
                        f.respawnAt = time + rand(3, 8);
                        sh.hunger = Math.max(0, sh.hunger - 0.16);
                        this.events.push({
                            kind: "eat",
                            x: f.x,
                            y: f.y
                        });
                    }
                }
            }
        }
    }
    findPrey(sh) {
        const range = sh.length * 0.9 + 160;
        const hx = sh.nodes[0];
        const hy = sh.nodes[1];
        const fx = Math.cos(sh.heading);
        const fy = Math.sin(sh.heading);
        const inset = this.contain ? this.insetFor(sh.length) : 0;
        let best = null;
        let bestScore = Infinity;
        let currentScore = Infinity;
        for (const f of this.fish){
            if (!f.alive) continue;
            if (inset && (f.x < inset || f.x > this.width - inset || f.y < inset || f.y > this.height - inset)) continue;
            const dx = f.x - hx;
            const dy = f.y - hy;
            const d = Math.hypot(dx, dy);
            if (d > range || d < 1e-3) continue;
            const cos = (dx * fx + dy * fy) / d;
            if (cos < 0.2) continue;
            const crowd = this.bucketCount[this.bucketOf(f.x, f.y)];
            const score = d * (1 + (1 - cos) * 0.8) * (1 + crowd * 0.07);
            if (score < bestScore) {
                bestScore = score;
                best = f;
            }
            if (f === sh.target) currentScore = score;
        }
        if (sh.target && currentScore < bestScore * 1.3) return sh.target;
        return best;
    }
    respawn() {
        const { time, width: W, height: H } = this;
        const due = [];
        for (const f of this.fish)if (!f.alive && f.respawnAt <= time) due.push(f);
        if (due.length === 0) return;
        if (due.length < 6 && time - this.lastSpawn < 9) return;
        this.lastSpawn = time;
        const side = randInt(0, 3);
        const along = rand(0.15, 0.85);
        const x = side === 0 ? -20 : side === 1 ? W + 20 : along * W;
        const y = side === 2 ? -20 : side === 3 ? H + 20 : along * H;
        const inward = Math.atan2(H / 2 - y, W / 2 - x) + rand(-0.5, 0.5);
        const species = pickSpecies();
        const sp = SPECIES[species];
        const millDir = rng() < 0.5 ? 1 : -1;
        for (const f of due.slice(0, sp.schoolSize[1])){
            f.alive = true;
            f.species = species;
            f.alarm = 0;
            f.turn = 0;
            f.millDir = millDir;
            f.x = x + rand(-1, 1) * this.perception;
            f.y = y + rand(-1, 1) * this.perception;
            f.vx = Math.cos(inward) * sp.cruise * 1.4;
            f.vy = Math.sin(inward) * sp.cruise * 1.4;
        }
    }
}


// --- renderer.ts ---


const ALPHA_LEVELS = 6;
const FISH_ALPHAS = [
    0.28,
    0.42,
    0.58,
    0.74,
    0.9
];
const DOT_RGB = [
    [
        48,
        52,
        235
    ],
    [
        52,
        205,
        60
    ],
    [
        228,
        50,
        44
    ],
    [
        190,
        212,
        255
    ],
    [
        110,
        230,
        255
    ]
];
const DOT_BASE_ALPHA = [
    1,
    1,
    1,
    1,
    1
];
const WAKE = DOT_RGB.length - 1;
const ACCENTS = [
    "#e0892c",
    "#e03a32",
    "#b44ae0",
    "#33c8cc",
    "#3cb54a",
    "#3150e8",
    "#d9c14a"
];
const PAPER = [
    247,
    246,
    243
];
const INK = [
    35,
    35,
    35
];
const PALETTES = {
    dark: {
        bg: "#000",
        grid: "rgba(255,255,255,0.055)",
        fish: [
            230,
            238,
            255
        ],
        wake: [
            110,
            230,
            255
        ],
        wakeAlpha: 1,
        heatHot: [
            255,
            120,
            60
        ],
        heatCool: [
            220,
            40,
            40
        ],
        glyphLit: "#0e0f13",
        glyphShadow: "#1b1d24",
        eye: "#9aa0ad",
        fleck: "#ffffff",
        spot: "#f2f6ff",
        mouth: "#c9d2e6",
        accents: ACCENTS,
        tone: (level, tr, tg, tb)=>`rgb(${Math.min(255, Math.round(level * tr))},${Math.min(255, Math.round(level * tg))},${Math.min(255, Math.round(level * tb + 4))})`,
        line: "rgba(235,230,219,0.75)"
    },
    light: {
        bg: "#fafafa",
        grid: "rgba(35,35,35,0.042)",
        fish: [
            92,
            98,
            108
        ],
        wake: [
            106,
            122,
            138
        ],
        wakeAlpha: 0.28,
        heatHot: [
            190,
            115,
            82
        ],
        heatCool: [
            132,
            136,
            146
        ],
        glyphLit: "#ffffff",
        glyphShadow: "#f3f4f6",
        eye: "#475569",
        fleck: "#ffffff",
        spot: "#ffffff",
        mouth: "#ffffff",
        accents: [
            "#d98c3f",
            "#d45b55",
            "#a764c9",
            "#41adb3",
            "#54a65e",
            "#5270cc",
            "#c9b24e"
        ],
        tone: (level, tr, tg, tb)=>{
            const k = clamp(level / 255, 0, 1);
            const ch = (i, t)=>Math.max(82, Math.min(242, Math.round((98 + (220 - 98) * k) * (1 + (t - 1) * 0.55))));
            return `rgb(${ch(0, tr)},${ch(1, tg)},${ch(2, tb)})`;
        },
        line: "rgba(71,85,105,0.65)"
    }
};
const SKIN_RAMP = ":;t%SX8#@";
const FIN_GLYPHS = "%;tS:";
const RIDGE_GLYPHS = "@8%";
const EDGE_HEAVY = ":;";
const EDGE_LIGHT = ".',`";
const FLAG_BODY = 1;
const FLAG_EDGE = 2;
const FLAG_FIN = 3;
const FLAG_RIDGE = 4;
const FLAG_EYE = 5;
const FLAG_MARK = 6;
const MARK_GLYPHS = "#%@";
const FLAG_SPOT = 7;
const FLAG_FLECK = 8;
const FLAG_MOUTH = 9;
const SPOT_GLYPHS = "oo°";
const FLECK_GLYPHS = "·°·";
const SUBSAMPLES = [
    0.25,
    0.3,
    0.75,
    0.3,
    0.25,
    0.72,
    0.75,
    0.72
];
function classicHalfWidth(s) {
    if (s < 0.13) return 0.09 * Math.pow(Math.sin(s / 0.13 * Math.PI / 2), 0.95);
    if (s < 0.3) return 0.09 + 0.016 * smoothstep(0.13, 0.3, s);
    if (s < 0.84) return 0.019 + 0.087 * Math.pow(1 - (s - 0.3) / 0.54, 1.25);
    const k = (s - 0.84) / 0.16;
    return 0.019 * (1 - k) + 0.012 * Math.sin(k * Math.PI);
}
const WHALE_OUTLINE = [
    [
        0,
        0.074
    ],
    [
        0.025,
        0.1
    ],
    [
        0.06,
        0.115
    ],
    [
        0.12,
        0.125
    ],
    [
        0.22,
        0.128
    ],
    [
        0.35,
        0.118
    ],
    [
        0.5,
        0.096
    ],
    [
        0.62,
        0.074
    ],
    [
        0.74,
        0.05
    ],
    [
        0.82,
        0.032
    ],
    [
        0.88,
        0.024
    ],
    [
        1,
        0.012
    ]
];
function whaleHalfWidth(s) {
    for(let i = 1; i < WHALE_OUTLINE.length; i++){
        const [s1, w1] = WHALE_OUTLINE[i];
        if (s > s1) continue;
        const [s0, w0] = WHALE_OUTLINE[i - 1];
        return w0 + (w1 - w0) * smoothstep(s0, s1, s);
    }
    return WHALE_OUTLINE[WHALE_OUTLINE.length - 1][1];
}
function inLobe(s, r, lobe) {
    if (r < 0 || r > lobe.tipR) return false;
    const k = r / lobe.tipR;
    const lead = lobe.lead + (lobe.tipS - lobe.lead) * k;
    const trail = lobe.trail + (lobe.tipS - lobe.trail) * k * k;
    return s >= lead && s <= trail;
}
const SHAPES = {
    classic: {
        halfWidth: classicHalfWidth,
        pectoral: [
            0.15,
            0.43,
            0.55,
            0.26
        ],
        falcate: true,
        pelvic: [
            0.57,
            0.65,
            0.69,
            0.085
        ],
        caudal: 0.085,
        dorsal: [
            0.33,
            0.47
        ],
        secondDorsal: [
            0.71,
            0.76
        ],
        eye: [
            0.1,
            0.14
        ],
        gills: [
            0.19,
            0.29
        ],
        tint: [
            0.92,
            0.97,
            1.05
        ]
    },
    hammerhead: {
        halfWidth: (s)=>{
            if (s < 0.06) return 0.045;
            if (s < 0.3) return 0.045 + 0.061 * smoothstep(0.06, 0.3, s);
            return classicHalfWidth(s) * 0.92;
        },
        head: {
            span: 0.17,
            sweep: 0.035,
            depth: 0.09,
            notch: 0
        },
        pectoral: [
            0.17,
            0.4,
            0.5,
            0.22
        ],
        falcate: true,
        pelvic: [
            0.56,
            0.63,
            0.67,
            0.075
        ],
        caudal: 0.11,
        dorsal: [
            0.28,
            0.44
        ],
        secondDorsal: [
            0.7,
            0.74
        ],
        eye: null,
        gills: [
            0.16,
            0.26
        ],
        tint: [
            0.8,
            0.9,
            1.16
        ]
    },
    tiger: {
        halfWidth: (s)=>{
            if (s < 0.13) return 0.1 * Math.pow(Math.sin(s / 0.13 * Math.PI / 2), 0.45);
            if (s < 0.3) return 0.1 + 0.014 * smoothstep(0.13, 0.3, s);
            if (s < 0.84) return 0.019 + 0.095 * Math.pow(1 - (s - 0.3) / 0.54, 1.2);
            const k = (s - 0.84) / 0.16;
            return 0.019 * (1 - k) + 0.012 * Math.sin(k * Math.PI);
        },
        pectoral: [
            0.15,
            0.42,
            0.53,
            0.25
        ],
        falcate: true,
        pelvic: [
            0.57,
            0.65,
            0.69,
            0.085
        ],
        caudal: 0.095,
        dorsal: [
            0.33,
            0.46
        ],
        secondDorsal: [
            0.71,
            0.75
        ],
        eye: [
            0.08,
            0.12
        ],
        gills: [
            0.19,
            0.28
        ],
        tint: [
            1.02,
            0.95,
            0.84
        ]
    },
    zebra: {
        halfWidth: (s)=>{
            if (s < 0.1) return 0.075 * Math.pow(Math.sin(s / 0.1 * Math.PI / 2), 0.7);
            if (s < 0.28) return 0.075 + 0.025 * smoothstep(0.1, 0.28, s);
            if (s < 0.55) return 0.022 + 0.078 * Math.pow(1 - (s - 0.28) / 0.27, 1.1);
            const k = (s - 0.55) / 0.45;
            return 0.022 * (1 - k * k) + 0.012 * Math.sin(k * Math.PI);
        },
        pectoral: [
            0.12,
            0.3,
            0.36,
            0.19
        ],
        falcate: false,
        pelvic: [
            0.42,
            0.48,
            0.51,
            0.065
        ],
        caudal: 0,
        dorsal: [
            0.36,
            0.44
        ],
        secondDorsal: [
            0.49,
            0.53
        ],
        eye: [
            0.06,
            0.09
        ],
        gills: [
            0.13,
            0.2
        ],
        tint: [
            1.08,
            0.97,
            0.74
        ]
    },
    greathammer: {
        halfWidth: (s)=>{
            if (s < 0.05) return 0.04;
            if (s < 0.3) return 0.04 + 0.07 * smoothstep(0.05, 0.3, s);
            return classicHalfWidth(s) * 0.95;
        },
        head: {
            span: 0.21,
            sweep: 0.006,
            depth: 0.085,
            notch: 0.014
        },
        pectoral: [
            0.16,
            0.38,
            0.49,
            0.24
        ],
        falcate: true,
        pelvic: [
            0.55,
            0.62,
            0.67,
            0.085
        ],
        caudal: 0.13,
        dorsal: [
            0.24,
            0.45
        ],
        secondDorsal: [
            0.68,
            0.74
        ],
        eye: null,
        gills: [
            0.15,
            0.25
        ],
        tint: [
            0.86,
            0.93,
            1.02
        ]
    },
    mako: {
        halfWidth: (s)=>{
            if (s < 0.17) return 0.088 * Math.pow(Math.sin(s / 0.17 * Math.PI / 2), 1.5);
            if (s < 0.32) return 0.088 + 0.012 * smoothstep(0.17, 0.32, s);
            if (s < 0.86) return 0.014 + 0.086 * Math.pow(1 - (s - 0.32) / 0.54, 1.45);
            const k = (s - 0.86) / 0.14;
            return 0.014 * (1 - k) + 0.01 * Math.sin(k * Math.PI);
        },
        pectoral: [
            0.18,
            0.4,
            0.5,
            0.21
        ],
        falcate: true,
        pelvic: [
            0.58,
            0.64,
            0.68,
            0.06
        ],
        caudal: 0.13,
        dorsal: [
            0.34,
            0.45
        ],
        secondDorsal: [
            0.76,
            0.79
        ],
        eye: [
            0.11,
            0.15
        ],
        gills: [
            0.2,
            0.3
        ],
        tint: [
            0.78,
            0.9,
            1.2
        ]
    },
    thresher: {
        halfWidth: (s)=>{
            if (s < 0.08) return 0.07 * Math.pow(Math.sin(s / 0.08 * Math.PI / 2), 0.75);
            if (s < 0.2) return 0.07 + 0.02 * smoothstep(0.08, 0.2, s);
            if (s < 0.48) return 0.012 + 0.078 * Math.pow(1 - (s - 0.2) / 0.28, 1.3);
            const k = (s - 0.48) / 0.52;
            return 0.012 * (1 - k) + 0.006 * Math.sin(k * Math.PI * 0.9) + 0.002;
        },
        pectoral: [
            0.12,
            0.27,
            0.36,
            0.2
        ],
        falcate: true,
        pelvic: [
            0.37,
            0.41,
            0.44,
            0.045
        ],
        caudal: 0,
        dorsal: [
            0.24,
            0.32
        ],
        secondDorsal: [
            0.45,
            0.47
        ],
        eye: [
            0.05,
            0.1
        ],
        gills: [
            0.11,
            0.18
        ],
        tint: [
            1.0,
            0.9,
            1.08
        ]
    },
    nurse: {
        halfWidth: (s)=>{
            if (s < 0.08) return 0.085 * Math.pow(Math.sin(s / 0.08 * Math.PI / 2), 0.4);
            if (s < 0.3) return 0.085 + 0.02 * smoothstep(0.08, 0.3, s);
            if (s < 0.72) return 0.022 + 0.083 * Math.pow(1 - (s - 0.3) / 0.42, 1.1);
            const k = (s - 0.72) / 0.28;
            return 0.022 * (1 - k * k) + 0.014 * Math.sin(k * Math.PI);
        },
        pectoral: [
            0.16,
            0.34,
            0.4,
            0.17
        ],
        falcate: false,
        pelvic: [
            0.45,
            0.52,
            0.55,
            0.075
        ],
        caudal: 0,
        dorsal: [
            0.5,
            0.58
        ],
        secondDorsal: [
            0.63,
            0.69
        ],
        eye: [
            0.05,
            0.075
        ],
        gills: [
            0.14,
            0.22
        ],
        tint: [
            1.1,
            0.96,
            0.76
        ]
    },
    whale: {
        halfWidth: whaleHalfWidth,
        flatHead: true,
        mouth: 0.024,
        pectoral: [
            0.17,
            0.36,
            0.52,
            0.3
        ],
        falcate: false,
        pelvic: [
            0.6,
            0.68,
            0.74,
            0.07
        ],
        caudal: 0,
        lobes: {
            upper: {
                tipS: 0.99,
                tipR: 0.27,
                lead: 0.85,
                trail: 0.965
            },
            lower: {
                tipS: 0.985,
                tipR: 0.17,
                lead: 0.865,
                trail: 0.96
            }
        },
        dorsal: [
            0.47,
            0.57
        ],
        dorsalAcross: 0.16,
        secondDorsal: [
            0.74,
            0.77
        ],
        eye: [
            0.035,
            0.062
        ],
        eyeAcross: 0.8,
        gills: [
            0.11,
            0.2
        ],
        ridges: true,
        spots: true,
        tint: [
            0.8,
            0.92,
            1.12
        ]
    }
};
const KINDS = Object.keys(SHAPES);
function inTriangle(px, py, ax, ay, bx, by, cx, cy) {
    const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
    const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
    const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
}
function paintGrid(g, W, H, cw, ch, dpr, stroke = "rgba(255,255,255,0.055)") {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.beginPath();
    for(let c = 0; c <= Math.ceil(W / cw); c++){
        const x = Math.round(c * cw * dpr) + 0.5;
        g.moveTo(x, 0);
        g.lineTo(x, H * dpr);
    }
    for(let r = 0; r <= Math.ceil(H / ch); r++){
        const y = Math.round(r * ch * dpr) + 0.5;
        g.moveTo(0, y);
        g.lineTo(W * dpr, y);
    }
    g.stroke();
}
class AsciiRenderer {
    canvas;
    ctx;
    bg;
    dpr = 1;
    width = 0;
    height = 0;
    cw = 12;
    ch = 18;
    cols = 0;
    rows = 0;
    fontFamily = "ui-monospace, Menlo, monospace";
    palette = PALETTES.dark;
    stage = "full";
    sharkOpacity = 1;
    life = null;
    lifeOpacity = 1;
    dotKind = new Uint8Array(0);
    dotPhase = new Float32Array(0);
    dotFreq = new Float32Array(0);
    energy = new Float32Array(0);
    energyTmp = new Float32Array(0);
    heat = new Float32Array(0);
    bucketOf = new Uint8Array(0);
    bucketOrder = new Int32Array(0);
    bucketCounts = new Int32Array(DOT_RGB.length * ALPHA_LEVELS + 1);
    dotStyles = [];
    sharkFlag = new Uint8Array(0);
    sharkShade = new Float32Array(0);
    sharkKey = new Uint32Array(0);
    sharkDepth = new Float32Array(0);
    sharkKind = new Uint8Array(0);
    sharkShadow = new Uint8Array(0);
    spine = new Float32Array(SHARK_NODES * 2);
    arc = new Float32Array(SHARK_NODES);
    arcTotal = 1;
    shape = SHAPES.classic;
    sharkId = 0;
    finTipLeft = 0;
    finTipRight = 0;
    hitFlag = 0;
    hitShade = 0;
    hitS = 0;
    hitV = 0;
    hitDist = 0;
    fishStamp = new Uint32Array(0);
    frameId = 0;
    fishBuckets = FISH_ALPHAS.map(()=>[]);
    fishStyles = [];
    constructor(canvas){
        this.canvas = canvas;
        const ctx = canvas.getContext("2d", {
            alpha: false
        });
        if (!ctx) throw new Error("2D canvas unavailable");
        this.ctx = ctx;
        this.bg = document.createElement("canvas");
        this.viewX = 0;
        this.viewY = 0;
        this.setTheme("dark");
    }
    setTheme(theme) {
        const p = this.palette = PALETTES[theme];
        this.dotStyles = [];
        for(let c = 0; c < DOT_RGB.length; c++){
            const [r, g, b] = c === WAKE ? p.wake : DOT_RGB[c];
            const base = c === WAKE ? p.wakeAlpha : DOT_BASE_ALPHA[c];
            for(let l = 0; l < ALPHA_LEVELS; l++){
                const a = base * (l + 1) / ALPHA_LEVELS;
                this.dotStyles.push(`rgba(${r},${g},${b},${a.toFixed(3)})`);
            }
        }
        const [fr, fg, fb] = p.fish;
        this.fishStyles = FISH_ALPHAS.map((a)=>`rgba(${fr},${fg},${fb},${a})`);
        if (this.cols > 0) this.paintBackground();
    }
    get cellWidth() {
        return this.cw;
    }
    get cellHeight() {
        return this.ch;
    }
    setFontFamily(family) {
        if (family) this.fontFamily = family;
    }
    resize(width, height, dpr) {
        const prevCols = this.cols;
        const prevRows = this.rows;
        this.width = width;
        this.height = height;
        this.dpr = dpr;
        this.cw = this.fixedCellWidth > 0 ? this.fixedCellWidth : clamp(Math.round(width / 230), 7, 9);
        this.ch = Math.round(this.cw * 1.42);
        this.cols = Math.ceil(width / this.cw);
        this.rows = Math.ceil(height / this.ch);
        this.canvas.width = Math.round(width * dpr);
        this.canvas.height = Math.round(height * dpr);
        this.bg.width = this.canvas.width;
        this.bg.height = this.canvas.height;
        const n = this.cols * this.rows;
        if (this.cols !== prevCols || this.rows !== prevRows) {
            this.dotKind = new Uint8Array(n);
            this.dotPhase = new Float32Array(n);
            this.dotFreq = new Float32Array(n);
            this.energy = new Float32Array(n);
            this.energyTmp = new Float32Array(n);
            this.heat = new Float32Array(n);
            this.bucketOf = new Uint8Array(n);
            this.bucketOrder = new Int32Array(n);
            this.sharkFlag = new Uint8Array(n);
            this.sharkShade = new Float32Array(n);
            this.sharkKey = new Uint32Array(n);
            this.sharkDepth = new Float32Array(n);
            this.sharkKind = new Uint8Array(n);
            this.sharkShadow = new Uint8Array(n);
            this.fishStamp = new Uint32Array(n);
        }
        if (this.life && (this.cols !== prevCols || this.rows !== prevRows)) this.life.resize(this.cols, this.rows);
        for(let i = 0; i < n; i++){
            const col = i % this.cols;
            const row = i / this.cols | 0;
            this.dotKind[i] = 0;
            this.dotPhase[i] = hash3(col, row, 23) * Math.PI * 2;
            this.dotFreq[i] = 0.3 + hash3(col, row, 37) * 1.1;
        }
        this.paintBackground();
    }
    paintBackground() {
        const g = this.bg.getContext("2d");
        if (!g) return;
        const { width: W, height: H, dpr, cw, ch } = this;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = this.palette.bg;
        g.fillRect(0, 0, W, H);
        paintGrid(g, W, H, cw, ch, dpr, this.palette.grid);
    }
    render(world, dt) {
        const { ctx, dpr, cols, ch } = this;
        if (cols === 0) return;
        const t = world.time;
        this.consumeEvents(world);
        if (this.stage === "spine" || this.sharkOpacity <= 0) {
            this.sharkFlag.fill(0);
            this.sharkShadow.fill(0);
        } else {
            this.rasterizeSharks(world.sharks, t);
        }
        this.depositWake(world);
        this.diffuse(dt);
        this.life?.step(dt, this.sharkOpacity > 0.5 ? this.sharkFlag : null, this.energy);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(this.bg, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.markFish(world);
        this.drawDots(t);
        ctx.font = `600 ${Math.round(ch * 0.74)}px ${this.fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        this.drawLife();
        this.drawHeat();
        this.drawFish();
        if (this.sharkOpacity > 0) {
            ctx.globalAlpha = this.sharkOpacity;
            if (this.stage === "spine") this.drawSpines(world);
            else this.drawSharks(t);
            ctx.globalAlpha = 1;
        }
    }
    drawLife() {
        const { ctx, life, cols, cw, ch, palette } = this;
        if (!life || this.lifeOpacity <= 0) return;
        const { cells, age } = life;
        ctx.globalAlpha = this.lifeOpacity;
        for(let i = 0; i < cells.length; i++){
            if (!cells[i]) continue;
            const a = age[i];
            const level = a < 2 ? 228 : 228 - 128 * Math.min(1, (a - 2) / 36);
            ctx.fillStyle = palette.tone(level, 1, 1, 1);
            ctx.fillRect(i % cols * cw + 1, (i / cols | 0) * ch + 1, cw - 1, ch - 1);
        }
        ctx.globalAlpha = 1;
    }
    cellIndex(x, y) {
        const c = Math.floor((x - this.viewX) / this.cw);
        const r = Math.floor((y - this.viewY) / this.ch);
        if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
        return r * this.cols + c;
    }
    stamp(field, x, y, radius, amount) {
        const c0 = Math.floor((x - this.viewX) / this.cw);
        const r0 = Math.floor((y - this.viewY) / this.ch);
        for(let r = r0 - radius; r <= r0 + radius; r++){
            for(let c = c0 - radius; c <= c0 + radius; c++){
                if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
                const d = Math.hypot(c - c0, (r - r0) * 1.4);
                if (d > radius + 0.5) continue;
                const i = r * this.cols + c;
                field[i] = Math.min(1.6, field[i] + amount * (1 - d / (radius + 1)));
            }
        }
    }
    consumeEvents(world) {
        for (const e of world.events){
            if (e.kind === "eat") {
                this.stamp(this.heat, e.x, e.y, 2, 1);
                this.stamp(this.energy, e.x, e.y, 3, 0.9);
            } else {
                this.stamp(this.energy, e.x, e.y, 6, 1.4);
            }
        }
        world.events.length = 0;
    }
    depositWake(world) {
        const { energy } = this;
        for (const f of world.fish){
            if (!f.alive) continue;
            const i = this.cellIndex(f.x, f.y);
            if (i >= 0) energy[i] = Math.min(1.6, energy[i] + 0.012 + f.alarm * 0.03);
        }
        for (const sh of world.sharks){
            for(let k = SHARK_NODES - 6; k < SHARK_NODES; k++){
                const i = this.cellIndex(sh.nodes[k * 2], sh.nodes[k * 2 + 1]);
                if (i >= 0) energy[i] = Math.min(1.6, energy[i] + 0.05 + sh.speed * 0.0012);
            }
        }
        if (world.pointer.active) {
            this.stamp(energy, world.pointer.x, world.pointer.y, 1, 0.08);
        }
    }
    diffuse(dt) {
        const { cols, rows, energy, energyTmp: tmp, heat } = this;
        const decay = Math.exp(-dt * 1.5);
        for(let r = 0; r < rows; r++){
            for(let c = 0; c < cols; c++){
                const i = r * cols + c;
                const l = c > 0 ? energy[i - 1] : energy[i];
                const rt = c < cols - 1 ? energy[i + 1] : energy[i];
                const u = r > 0 ? energy[i - cols] : energy[i];
                const d = r < rows - 1 ? energy[i + cols] : energy[i];
                tmp[i] = (energy[i] * 4 + l + rt + u + d) * 0.125 * decay;
            }
        }
        this.energy = tmp;
        this.energyTmp = energy;
        const heatDecay = Math.exp(-dt * 2.2);
        for(let i = 0; i < heat.length; i++)heat[i] *= heatDecay;
    }
    sampleShark(px, py, L) {
        const { spine, arc } = this;
        const N = SHARK_NODES;
        let best = Infinity;
        let bestS = 0;
        let bestSign = 1;
        let bestNx = 0;
        let bestNy = 0;
        let ahead = false;
        for(let k = 0; k < N - 1; k++){
            const ax = spine[k * 2];
            const ay = spine[k * 2 + 1];
            const sx = spine[(k + 1) * 2] - ax;
            const sy = spine[(k + 1) * 2 + 1] - ay;
            const len2 = sx * sx + sy * sy || 1;
            const raw = ((px - ax) * sx + (py - ay) * sy) / len2;
            const u = clamp(raw, 0, 1);
            const qx = ax + sx * u;
            const qy = ay + sy * u;
            const d2 = (px - qx) ** 2 + (py - qy) ** 2;
            if (d2 < best) {
                best = d2;
                const len = Math.sqrt(len2);
                bestS = (arc[k] + u * len) / this.arcTotal;
                bestSign = sx * (py - ay) - sy * (px - ax) >= 0 ? 1 : -1;
                bestNx = -sy / len * bestSign;
                bestNy = sx / len * bestSign;
                ahead = k === 0 && raw < 0;
            }
        }
        const a = Math.sqrt(best);
        const s = bestS;
        const u = s * L;
        const shape = this.shape;
        const w = shape.halfWidth(s) * L;
        this.hitDist = a;
        this.hitS = s;
        this.hitV = a * bestSign;
        if (shape.flatHead && ahead) return false;
        const head = this.shape.head;
        if (head && u < L * (head.sweep + head.depth + head.notch)) {
            const span = L * head.span;
            const r = a / span;
            const front = L * head.sweep * r * r + L * head.notch * Math.max(0, 1 - r / 0.14);
            const depth = L * head.depth * (1 - 0.2 * r * r * r * r);
            if (r <= 1 && u >= front && u <= front + depth) {
                this.hitFlag = r > 0.84 ? FLAG_EYE : FLAG_BODY;
                this.hitShade = r > 0.84 ? 0 : 0.62 - 0.2 * r + (u < front + L * 0.012 ? 0.1 : 0);
                return true;
            }
        }
        if (a <= w) {
            const across = a / (w || 1);
            const facing = (bestNx * -0.6 + bestNy * -0.8) * across;
            let shade = 0.58 - across * across * 0.42 + facing * 0.26;
            let flag = FLAG_BODY;
            const spot = shape.spots ? this.spotted(s, a * bestSign, L) : 0;
            if (shape.mouth && s < shape.mouth && across < 0.86) {
                flag = FLAG_MOUTH;
                shade = 0;
            } else if (s > shape.dorsal[0] && s < shape.dorsal[1] && across < (shape.dorsalAcross ?? 0.3)) {
                flag = FLAG_RIDGE;
                shade = 1;
            } else if (s > shape.secondDorsal[0] && s < shape.secondDorsal[1] && across < 0.4) {
                shade = Math.max(shade, 0.82);
            } else if (shape.eye && s > shape.eye[0] && s < shape.eye[1] && across > (shape.eyeAcross ?? 0.6)) {
                flag = FLAG_EYE;
                shade = 0;
            } else if (s > shape.gills[0] && s < shape.gills[1] && across > 0.58) {
                if (Math.floor((s - shape.gills[0]) / (shape.gills[1] - shape.gills[0]) * 5) % 2 === 0) shade *= 0.45;
            } else if (spot) {
                flag = spot;
            } else if (!shape.flatHead && s < 0.05) {
                shade = Math.max(shade, 0.7);
            } else if (shape === SHAPES.zebra && s > 0.08 && s < 0.55 && (across < 0.1 || Math.abs(across - 0.6) < 0.08)) {
                shade = Math.max(shade, 0.8);
            } else if (shape.ridges && s > 0.2 && s < 0.8 && (across < 0.09 || Math.abs(across - 0.5) < 0.07)) {
                shade = Math.min(1, shade + 0.14);
            } else if (this.marked(s, a * bestSign, L, across)) {
                flag = FLAG_MARK;
            }
            this.hitFlag = flag;
            this.hitShade = shade;
            return true;
        }
        const tip = bestSign > 0 ? this.finTipRight : this.finTipLeft;
        const [p0, p1, p2] = shape.pectoral;
        if (inTriangle(u, a, L * p0, 0, L * p1, 0, L * p2, tip) && !(shape.falcate && inTriangle(u, a, L * p1, 0, L * (p1 + (p2 - p1) * 0.33), tip * 0.55, L * p2, tip))) {
            this.hitFlag = shape.spots ? this.spotted(s, a * bestSign, L) || FLAG_FIN : this.marked(s, a * bestSign, L, 0) ? FLAG_MARK : FLAG_FIN;
            this.hitShade = 0.38 + 0.22 * (1 - clamp(a / tip, 0, 1));
            return true;
        }
        const [v0, v1, v2, vr] = shape.pelvic;
        if (inTriangle(u, a, L * v0, 0, L * v1, 0, L * v2, L * vr) || shape.caudal > 0 && inTriangle(u, a, L * 0.86, 0, L * 0.95, 0, L, L * shape.caudal)) {
            this.hitFlag = FLAG_FIN;
            this.hitShade = 0.36;
            return true;
        }
        if (shape.lobes) {
            const lobe = bestSign > 0 ? shape.lobes.upper : shape.lobes.lower;
            if (inLobe(s, a / L, lobe)) {
                this.hitFlag = FLAG_FIN;
                this.hitShade = 0.3 + 0.2 * (1 - a / (L * lobe.tipR));
                return true;
            }
        }
        return false;
    }
    spotted(s, v, L) {
        if (s < 0.03 || s > 0.84) return 0;
        const head = s < 0.2;
        const pu = this.cw * (head ? 1.5 : 1.9);
        const pv = this.ch * (head ? 1.15 : 1.45);
        const gu = s * L / pu;
        const gv = v / pv;
        const cu = Math.floor(gu);
        const cv = Math.floor(gv);
        if (hash3(cu, cv, 29) < 0.14) return 0;
        const du = (gu - cu - 0.25 - 0.5 * hash3(cu, cv, 5)) * pu;
        const dv = (gv - cv - 0.25 - 0.5 * hash3(cu, cv, 17)) * pv;
        const r = head ? 3.2 : 4.1;
        if (du * du + dv * dv >= r * r) return 0;
        return head ? FLAG_FLECK : FLAG_SPOT;
    }
    marked(s, v, L, across) {
        if (this.shape === SHAPES.tiger) {
            if (s < 0.2 || s > 0.9 || across > 0.85) return false;
            const wobble = 0.35 * Math.sin(v / L * 25 + s * 5);
            const bar = Math.sin(s * Math.PI * 2 * 9 + wobble);
            return bar > 0.65 - 0.5 * smoothstep(0.2, 0.42, s) + 0.4 * smoothstep(0.8, 0.9, s);
        }
        if (this.shape === SHAPES.zebra) {
            if (s < 0.07) return false;
            const gu = s * L / (L * 0.06);
            const gv = v / (L * 0.045);
            const cu = Math.floor(gu);
            const cv = Math.floor(gv);
            const jx = hash3(cu, cv, this.sharkId) * 0.5 + 0.25;
            const jy = hash3(cu, cv, this.sharkId + 11) * 0.5 + 0.25;
            return (gu - cu - jx) ** 2 + (gv - cv - jy) ** 2 < 0.08;
        }
        return false;
    }
    rasterizeSharks(sharks, t) {
        const { sharkFlag, sharkShade, sharkKey, sharkDepth, sharkKind, sharkShadow, spine, arc, cw, ch, cols, rows } = this;
        sharkFlag.fill(0);
        sharkShadow.fill(0);
        for (const sh of sharks){
            const L = sh.length;
            const N = SHARK_NODES;
            const n = sh.nodes;
            const swim = clamp(sh.speed / 60, 0.4, 1.4);
            this.shape = SHAPES[sh.kind];
            this.sharkId = sh.id;
            const kindIndex = KINDS.indexOf(sh.kind);
            for(let k = 0; k < N; k++){
                const s = k / (N - 1);
                const a = Math.max(0, k - 1);
                const b = Math.min(N - 1, k + 1);
                let tx = n[a * 2] - n[b * 2];
                let ty = n[a * 2 + 1] - n[b * 2 + 1];
                const tl = Math.hypot(tx, ty) || 1;
                tx /= tl;
                ty /= tl;
                const amp = L * 0.05 * (0.1 + 0.9 * Math.pow(s, 1.8)) * swim;
                const off = amp * Math.sin(sh.phase - s * 5.2);
                spine[k * 2] = n[k * 2] - ty * off;
                spine[k * 2 + 1] = n[k * 2 + 1] + tx * off;
            }
            arc[0] = 0;
            for(let k = 1; k < N; k++){
                arc[k] = arc[k - 1] + Math.hypot(spine[k * 2] - spine[(k - 1) * 2], spine[k * 2 + 1] - spine[(k - 1) * 2 + 1]);
            }
            this.arcTotal = arc[N - 1] || 1;
            const bank = clamp(sh.turn * 0.45, -0.35, 0.35);
            const flex = 1 + 0.06 * Math.sin(sh.phase * 0.5);
            const reachFin = this.shape.pectoral[3];
            this.finTipRight = L * reachFin * flex * (1 - bank);
            this.finTipLeft = L * reachFin * flex * (1 + bank);
            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;
            for(let k = 0; k < N; k++){
                minX = Math.min(minX, spine[k * 2]);
                maxX = Math.max(maxX, spine[k * 2]);
                minY = Math.min(minY, spine[k * 2 + 1]);
                maxY = Math.max(maxY, spine[k * 2 + 1]);
            }
            const reach = L * 0.36;
            const vx = this.viewX || 0;
            const vy = this.viewY || 0;
            const c0 = Math.max(0, Math.floor((minX - vx - reach) / cw));
            const c1 = Math.min(cols - 1, Math.floor((maxX - vx + reach) / cw));
            const r0 = Math.max(0, Math.floor((minY - vy - reach) / ch));
            const r1 = Math.min(rows - 1, Math.floor((maxY - vy + reach) / ch));
            if (c0 > c1 || r0 > r1) continue;
            const skipBeyond = reach + Math.hypot(cw, ch);
            const shadowDc = Math.round(L * 0.035 / cw) + 1;
            const shadowDr = Math.round(L * 0.02 / ch) + 1;
            for(let r = r0; r <= r1; r++){
                for(let c = c0; c <= c1; c++){
                    const x = vx + c * cw;
                    const y = vy + r * ch;
                    const centerHit = this.sampleShark(x + cw / 2, y + ch / 2, L);
                    if (!centerHit && this.hitDist > skipBeyond) continue;
                    const flag = this.hitFlag;
                    const shade = this.hitShade;
                    const s = this.hitS;
                    const v = this.hitV;
                    let hits = centerHit ? 1 : 0;
                    for(let k = 0; k < SUBSAMPLES.length; k += 2){
                        if (this.sampleShark(x + SUBSAMPLES[k] * cw, y + SUBSAMPLES[k + 1] * ch, L)) hits++;
                    }
                    if (hits === 0) continue;
                    const coverage = hits / 5;
                    const i = r * cols + c;
                    const key = hash3(Math.round(s * 52), Math.round(v / (cw * 0.9)), sh.id) * 4294967295 >>> 0;
                    sharkKey[i] = key;
                    sharkDepth[i] = sh.depth;
                    sharkKind[i] = kindIndex;
                    if (centerHit && coverage >= 0.6) {
                        sharkFlag[i] = flag;
                        const flicker = (hash3(c, r, Math.floor(t * 6)) - 0.5) * 0.06;
                        sharkShade[i] = clamp(shade + flicker, 0, 1);
                        const sc = c + shadowDc;
                        const sr = r + shadowDr;
                        if (sc < cols && sr < rows) sharkShadow[sr * cols + sc] = 1;
                    } else {
                        sharkFlag[i] = FLAG_EDGE;
                        sharkShade[i] = coverage;
                    }
                }
            }
        }
    }
    drawSharks(t) {
        const { ctx, cols, rows, cw, ch, sharkFlag, sharkShade, sharkKey, sharkDepth, sharkKind, palette, stage } = this;
        const n = cols * rows;
        for(let i = 0; i < n; i++){
            const flag = sharkFlag[i];
            if (!flag) continue;
            const col = i % cols;
            const row = i / cols | 0;
            const x = col * cw;
            const y = row * ch;
            const key = sharkKey[i];
            const shade = sharkShade[i];
            const dim = 0.7 + 0.3 * sharkDepth[i];
            const [tr, tg, tb] = SHAPES[KINDS[sharkKind[i]]].tint;
            const tick = Math.floor(t * 2.4 + key % 997 / 97);
            const roll = hash3(key, tick, 7);
            if (flag === FLAG_EDGE) {
                const set = shade >= 0.5 ? EDGE_HEAVY : EDGE_LIGHT;
                const g = (70 + shade * 80) * dim;
                ctx.fillStyle = stage === "full" && palette.accents.length && roll < 0.07 ? palette.accents[key % palette.accents.length] : palette.tone(g, tr, tg, tb);
                ctx.fillText(set[(key >>> 8) % set.length], x + cw / 2, y + ch / 2 + 1);
                continue;
            }
            let level;
            let glyph;
            if (flag === FLAG_RIDGE) {
                level = 226;
                glyph = RIDGE_GLYPHS[(key >>> 8) % RIDGE_GLYPHS.length];
            } else if (flag === FLAG_EYE) {
                level = 12;
                glyph = "o";
            } else if (flag === FLAG_MARK) {
                level = 24 + shade * 22;
                glyph = MARK_GLYPHS[(key >>> 8) % MARK_GLYPHS.length];
            } else if (flag === FLAG_SPOT || flag === FLAG_FLECK) {
                level = 40 + shade * 130;
                glyph = flag === FLAG_SPOT ? SPOT_GLYPHS[(key >>> 8) % SPOT_GLYPHS.length] : FLECK_GLYPHS[(key >>> 8) % FLECK_GLYPHS.length];
            } else if (flag === FLAG_MOUTH) {
                level = 72;
                glyph = "=";
            } else if (flag === FLAG_FIN) {
                level = 40 + shade * 120;
                glyph = FIN_GLYPHS[(key >>> 8) % FIN_GLYPHS.length];
            } else {
                level = 46 + shade * 160;
                const jitter = (key >>> 4) % 3 - 1;
                glyph = SKIN_RAMP[clamp(Math.floor((1 - shade) * 8.99) + jitter, 0, SKIN_RAMP.length - 1)];
            }
            if (stage === "silhouette") level = 150;
            level *= dim;
            ctx.fillStyle = palette.tone(level, tr, tg, tb);
            ctx.fillRect(x + 1, y + 1, cw - 1, ch - 1);
            if (stage !== "full") continue;
            let color;
            if (flag === FLAG_EYE) color = palette.eye;
            else if (flag === FLAG_MARK) color = palette.tone(70, tr, tg, tb);
            else if (flag === FLAG_SPOT || flag === FLAG_FLECK) color = palette.spot;
            else if (flag === FLAG_MOUTH) color = palette.mouth;
            else if (palette.accents.length && roll < 0.09) color = palette.accents[key % palette.accents.length];
            else if (roll < 0.13) color = palette.fleck;
            else color = shade > 0.55 ? palette.glyphLit : palette.glyphShadow;
            ctx.fillStyle = color;
            ctx.fillText(glyph, x + cw / 2, y + ch / 2 + 1);
        }
    }
    drawSpines(world) {
        const { ctx, palette } = this;
        ctx.strokeStyle = palette.line;
        ctx.fillStyle = palette.line;
        ctx.lineWidth = 1;
        for (const sh of world.sharks){
            const n = sh.nodes;
            ctx.beginPath();
            ctx.moveTo(n[0], n[1]);
            for(let k = 1; k < SHARK_NODES; k++)ctx.lineTo(n[k * 2], n[k * 2 + 1]);
            ctx.stroke();
            for(let k = 0; k < SHARK_NODES; k++)ctx.fillText(k === 0 ? "o" : "+", n[k * 2], n[k * 2 + 1]);
        }
    }
    markFish(world) {
        const { fishStamp, fishBuckets, sharkFlag } = this;
        const frame = ++this.frameId;
        for (const bucket of fishBuckets)bucket.length = 0;
        for(let pass = 0; pass < 2; pass++){
            for (const f of world.fish){
                if (!f.alive || (f.depth > 0.78 ? 0 : 1) !== pass) continue;
                const i = this.cellIndex(f.x, f.y);
                if (i < 0 || fishStamp[i] === frame || sharkFlag[i]) continue;
                fishStamp[i] = frame;
                const glint = clamp(Math.abs(f.turn) / 3.5, 0, 1);
                const v = 0.3 + 0.4 * (f.depth - 0.55) / 0.45 + 0.3 * Math.max(glint, f.alarm);
                fishBuckets[clamp(Math.floor(v * FISH_ALPHAS.length), 0, FISH_ALPHAS.length - 1)].push(i);
            }
        }
    }
    drawFish() {
        const { ctx, cw, ch, cols, fishBuckets } = this;
        for(let b = 0; b < fishBuckets.length; b++){
            const bucket = fishBuckets[b];
            if (!bucket.length) continue;
            ctx.fillStyle = this.fishStyles[b];
            for (const i of bucket){
                ctx.fillText("-", i % cols * cw + cw / 2, (i / cols | 0) * ch + ch / 2 + 1);
            }
        }
    }
    drawHeat() {
        const { ctx, heat, cols, cw, ch, palette } = this;
        for(let i = 0; i < heat.length; i++){
            const h = heat[i];
            if (h < 0.08) continue;
            const col = i % cols;
            const row = i / cols | 0;
            const [r, g, b] = h > 0.5 ? palette.heatHot : palette.heatCool;
            ctx.fillStyle = `rgba(${r},${g},${b},${(h > 0.5 ? h : h * 1.6).toFixed(2)})`;
            ctx.fillText(h > 0.6 ? "*" : "·", col * cw + cw / 2, row * ch + ch / 2 + 1);
        }
    }
    drawDots(t) {
        const { ctx, cols, rows, cw, ch, dotKind, dotPhase, dotFreq, energy, sharkFlag, sharkShadow, fishStamp, frameId } = this;
        const { bucketOf, bucketOrder, bucketCounts } = this;
        const n = cols * rows;
        const SKIP = bucketCounts.length - 1;
        bucketCounts.fill(0);
        for(let i = 0; i < n; i++){
            const e = energy[i];
            const kind = dotKind[i];
            if (sharkFlag[i] || fishStamp[i] === frameId || kind === 0 && e < 0.45) {
                bucketOf[i] = SKIP;
                continue;
            }
            let bucket;
            if (e > 0.45) {
                const level = clamp(Math.floor((e - 0.45) * 5), 0, ALPHA_LEVELS - 1);
                bucket = WAKE * ALPHA_LEVELS + level;
            } else {
                const col = i % cols;
                const row = i / cols | 0;
                const twinkle = 0.5 + 0.5 * Math.sin(t * dotFreq[i] + dotPhase[i]);
                const caustic = 0.85 + 0.15 * Math.sin(col * 0.11 + t * 0.35) * Math.sin(row * 0.17 - t * 0.27);
                let v = clamp((0.55 + 0.45 * twinkle) * caustic + e * 2, 0, 1);
                if (sharkShadow[i]) v *= 0.2;
                bucket = (kind - 1) * ALPHA_LEVELS + clamp(Math.floor(v * ALPHA_LEVELS), 0, ALPHA_LEVELS - 1);
            }
            bucketOf[i] = bucket;
            bucketCounts[bucket]++;
        }
        const starts = new Int32Array(bucketCounts.length);
        for(let b = 1; b < bucketCounts.length; b++)starts[b] = starts[b - 1] + bucketCounts[b - 1];
        const cursor = starts.slice();
        for(let i = 0; i < n; i++){
            const b = bucketOf[i];
            if (b !== SKIP) bucketOrder[cursor[b]++] = i;
        }
        const small = Math.max(2, Math.round(cw * 0.19));
        const large = small + 1;
        for(let b = 0; b < SKIP; b++){
            const count = bucketCounts[b];
            if (!count) continue;
            ctx.fillStyle = this.dotStyles[b];
            const size = b >= WAKE * ALPHA_LEVELS ? large : small;
            const start = starts[b];
            for(let k = start; k < start + count; k++){
                const i = bucketOrder[k];
                const col = i % cols;
                const row = i / cols | 0;
                ctx.fillRect(Math.round(col * cw + cw * 0.66 - size / 2), Math.round(row * ch + ch * 0.64 - size / 2), size, size);
            }
        }
    }
}


// --- engine.ts ---



const STEP = 1 / 60;
const MAX_STEPS = 8;
class OceanEngine {
    canvas;
    world;
    renderer;
    raf = 0;
    last = 0;
    acc = 0;
    visible = true;
    still;
    pointer;
    reducedMotion;
    resizeObserver;
    intersectionObserver;
    disposed = false;
    maxDpr = 1;
    maxFps = 28;
    idleFps = 6;
    windowFocused = typeof document !== "undefined" ? document.hasFocus() : true;
    docHidden = typeof document !== "undefined" ? Boolean(document.hidden) : false;
    lastDraw = 0;
    syncMode = false;
    syncSeed = 0;
    syncEpoch = 0;
    syncStep = 0;
    originX = 0;
    originY = 0;
    fixedViewX = null;
    fixedViewY = null;
    worldWidth = 0;
    worldHeight = 0;
    sharkSpecs = null;
    fishOpt = undefined;
    clearCentreOpt = true;
    containOpt = false;
    constructor(canvas, sharks, options = {}){
        this.canvas = canvas;
        this.sharkSpecs = sharks;
        this.fishOpt = options.fish;
        this.clearCentreOpt = options.clearCentre ?? true;
        this.containOpt = options.contain ?? false;
        this.syncMode = Boolean(options.syncMode && Number.isFinite(options.syncSeed) && Number.isFinite(options.syncEpoch));
        this.syncSeed = options.syncSeed || 0;
        this.syncEpoch = options.syncEpoch || 0;
        this.syncStep = 0;
        this.originX = Number.isFinite(options.originX) ? options.originX : 0;
        this.originY = Number.isFinite(options.originY) ? options.originY : 0;
        this.fixedViewX = typeof options.fixedViewX === "number" && Number.isFinite(options.fixedViewX) ? options.fixedViewX : null;
        this.fixedViewY = typeof options.fixedViewY === "number" && Number.isFinite(options.fixedViewY) ? options.fixedViewY : null;
        this.worldWidth = options.worldWidth || 0;
        this.worldHeight = options.worldHeight || 0;
        if (this.syncMode) setSeededRng(this.syncSeed);
        else setSeededRng(null);
        this.world = new World(sharks, options.fish, this.clearCentreOpt, this.containOpt);
        this.renderer = new AsciiRenderer(canvas);
        this.renderer.setFontFamily(getComputedStyle(canvas).fontFamily);
        this.renderer.setTheme(options.theme ?? "dark");
        this.renderer.stage = options.stage ?? "full";
        if (options.life) this.renderer.life = new Life(options.life);
        this.still = options.still ?? false;
        this.pointer = this.syncMode ? false : (options.pointer ?? true);
        this.maxDpr = options.maxDpr ?? 1.5;
        this.maxFps = options.maxFps ?? 60;
        this.idleFps = options.idleFps ?? 60;
        this.renderer.fixedCellWidth = options.cellWidth ?? 8;
        this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        this.resizeObserver = new ResizeObserver(()=>this.resize());
        this.resizeObserver.observe(canvas);
        this.intersectionObserver = new IntersectionObserver(([entry])=>{
            this.visible = entry.isIntersecting;
            this.schedule();
        });
        this.intersectionObserver.observe(canvas);
        this.reducedMotion.addEventListener("change", this.onMotionPreference);
        document.addEventListener("visibilitychange", this.onVisibilityChange);
        window.addEventListener("focus", this.onWindowFocus);
        window.addEventListener("blur", this.onWindowBlur);
        if (this.pointer) {
            window.addEventListener("pointermove", this.onPointerMove, {
                passive: true
            });
            window.addEventListener("pointerdown", this.onPointerDown, {
                passive: true
            });
            document.documentElement.addEventListener("pointerleave", this.onPointerLeave);
            window.addEventListener("blur", this.onPointerLeave);
        }
        this.resize();
        document.fonts?.load(`600 16px ${getComputedStyle(canvas).fontFamily}`).then(()=>{
            if (!this.disposed && this.frozen) this.drawStill();
        });
        this.schedule();
    }
    resync(syncSeed, syncEpoch, worldWidth, worldHeight, originX, originY, fixedViewX, fixedViewY) {
        if (!Number.isFinite(syncSeed) || !Number.isFinite(syncEpoch)) return;
        this.syncMode = true;
        this.syncSeed = syncSeed;
        this.syncEpoch = syncEpoch;
        this.syncStep = 0;
        if (Number.isFinite(originX)) this.originX = originX;
        if (Number.isFinite(originY)) this.originY = originY;
        this.fixedViewX = typeof fixedViewX === "number" && Number.isFinite(fixedViewX) ? fixedViewX : null;
        this.fixedViewY = typeof fixedViewY === "number" && Number.isFinite(fixedViewY) ? fixedViewY : null;
        if (worldWidth > 0) this.worldWidth = worldWidth;
        if (worldHeight > 0) this.worldHeight = worldHeight;
        setSeededRng(this.syncSeed);
        this.world = new World(this.sharkSpecs, this.fishOpt, this.clearCentreOpt, this.containOpt);
        const wW = this.worldWidth || (window.screen && window.screen.width) || this.renderer.width || 1920;
        const wH = this.worldHeight || (window.screen && window.screen.height) || this.renderer.height || 1080;
        this.world.resize(wW, wH, this.renderer.cellWidth, this.renderer.cellHeight);
        this.updateViewportOffset();
    }
    updateViewportOffset() {
        if (!this.syncMode) {
            this.renderer.viewX = 0;
            this.renderer.viewY = 0;
            return;
        }
        const maxVx = Math.max(0, (this.world.width || 0) - (this.renderer.width || 0));
        const maxVy = Math.max(0, (this.world.height || 0) - (this.renderer.height || 0));
        if (this.fixedViewX !== null) {
            this.renderer.viewX = clamp(Math.round(this.fixedViewX), 0, maxVx);
            this.renderer.viewY = clamp(Math.round(this.fixedViewY || 0), 0, maxVy);
            return;
        }
        const rect = this.canvas.getBoundingClientRect();
        const sx = (typeof window.screenX === "number" ? window.screenX : 0) - this.originX + rect.left;
        const sy = (typeof window.screenY === "number" ? window.screenY : 0) - this.originY + rect.top;
        this.renderer.viewX = clamp(Math.round(sx), 0, maxVx);
        this.renderer.viewY = clamp(Math.round(sy), 0, maxVy);
    }
    destroy() {
        this.disposed = true;
        cancelAnimationFrame(this.raf);
        this.resizeObserver.disconnect();
        this.intersectionObserver.disconnect();
        this.reducedMotion.removeEventListener("change", this.onMotionPreference);
        document.removeEventListener("visibilitychange", this.onVisibilityChange);
        window.removeEventListener("focus", this.onWindowFocus);
        window.removeEventListener("blur", this.onWindowBlur);
        window.removeEventListener("pointermove", this.onPointerMove);
        window.removeEventListener("pointerdown", this.onPointerDown);
        document.documentElement.removeEventListener("pointerleave", this.onPointerLeave);
        window.removeEventListener("blur", this.onPointerLeave);
    }
    get frozen() {
        return this.still || this.reducedMotion.matches;
    }
    resize() {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;
        const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
        this.renderer.resize(rect.width, rect.height, dpr);
        if (this.syncMode) {
            const wW = this.worldWidth || (window.screen && window.screen.width) || rect.width;
            const wH = this.worldHeight || (window.screen && window.screen.height) || rect.height;
            if (this.world.width !== wW || this.world.height !== wH || this.world.fish.length === 0) {
                setSeededRng(this.syncSeed);
                this.syncStep = 0;
                this.world = new World(this.sharkSpecs, this.fishOpt, this.clearCentreOpt, this.containOpt);
                this.world.resize(wW, wH, this.renderer.cellWidth, this.renderer.cellHeight);
            }
            this.updateViewportOffset();
        } else {
            this.world.resize(rect.width, rect.height, this.renderer.cellWidth, this.renderer.cellHeight);
        }
        if (this.frozen) this.drawStill();
    }
    schedule() {
        cancelAnimationFrame(this.raf);
        if (this.disposed || !this.visible || this.docHidden || this.frozen) return;
        const now = performance.now();
        this.last = now;
        this.lastDraw = 0;
        this.raf = requestAnimationFrame(this.frame);
    }
    frame = (now)=>{
        if (this.disposed || !this.visible || this.docHidden || this.frozen) return;
        const targetFps = this.windowFocused ? this.maxFps : this.idleFps;
        const minInterval = targetFps > 0 ? 1000 / targetFps : 0;
        if (this.lastDraw > 0 && now - this.lastDraw < minInterval - 1) {
            this.raf = requestAnimationFrame(this.frame);
            return;
        }
        const dt = Math.min(0.1, (now - this.last) / 1000);
        this.last = now;
        this.lastDraw = now;
        if (this.syncMode) {
            this.updateViewportOffset();
            const targetStep = Math.max(0, Math.floor((Date.now() - this.syncEpoch) / (STEP * 1000)));
            const diff = targetStep - this.syncStep;
            if (diff > 0) {
                if (diff <= 60) {
                    for (let s = 0; s < diff; s++) {
                        this.world.step(STEP);
                    }
                } else {
                    // Never fast-forward on screen after startup/sleep; step calmly at 1x speed
                    this.world.step(STEP);
                }
                this.syncStep = targetStep;
            }
        } else {
            this.acc += dt;
            let steps = 0;
            while(this.acc >= STEP && steps < MAX_STEPS){
                this.world.step(STEP);
                this.acc -= STEP;
                steps++;
            }
            if (steps === MAX_STEPS) this.acc = 0;
        }
        this.renderer.render(this.world, dt);
        this.raf = requestAnimationFrame(this.frame);
    };
    onVisibilityChange = ()=>{
        this.docHidden = Boolean(document.hidden);
        this.schedule();
    };
    onWindowFocus = ()=>{
        this.windowFocused = true;
    };
    onWindowBlur = ()=>{
        this.windowFocused = false;
    };
    drawStill() {
        if (this.world.time < 4) {
            for(let i = 0; i < 240; i++)this.world.step(STEP);
        }
        this.renderer.render(this.world, STEP);
    }
    onMotionPreference = ()=>{
        if (this.frozen) {
            cancelAnimationFrame(this.raf);
            this.drawStill();
        } else {
            this.schedule();
        }
    };
    toLocal(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
        return {
            x,
            y,
            inside
        };
    }
    onPointerMove = (e)=>{
        const { x, y, inside } = this.toLocal(e);
        const p = this.world.pointer;
        p.x = x;
        p.y = y;
        p.active = inside && e.pointerType !== "touch";
    };
    onPointerDown = (e)=>{
        const { x, y, inside } = this.toLocal(e);
        if (inside && !this.frozen) this.world.splash(x, y);
    };
    onPointerLeave = ()=>{
        this.world.pointer.active = false;
    };
}


  const HERO_SHARKS = [
    { kind: "whale", size: 1.0 },
    { kind: "greathammer", size: 0.9 },
    { kind: "thresher", size: 0.84 },
    { kind: "tiger", size: 0.78 },
    { kind: "hammerhead", size: 0.74 },
  ];
  return { OceanEngine, AsciiRenderer, World, HERO_SHARKS };
})();


    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useRef, useState, useSyncExternalStore } = React;

    const CONFIG_NS = 'dsh-ascii-shark-ocean';
    const LOCALE_NS = 'dsh-ascii-shark-ocean';
    const PLUGIN_CANVAS_ID = 'dsh-ascii-shark-ocean-plugin-canvas';
    const PLUGIN_STYLE_ID = 'dsh-ascii-shark-ocean-plugin-style';
    const SYNC_DEFAULT_URL = 'http://127.0.0.1:47621/sync';
    const SYNC_DEFAULT_PORT = 47621;
    const SYNC_SERVER_ID = 'dsh-ascii-shark-ocean';
    const SYNC_HEALTH_PATH = '/sync/health';
    const SYNC_INTERVAL_MS = 2000;
    const SYNC_TIMEOUT_MS = 1500;
    const SYNC_BACKOFF_MAX_MS = 30000;
    const SYNC_MAX_WORLD_PX = 100000;
    const SYNC_MAX_ORIGIN_PX = 1000000;
    const SETTINGS_ID_PREFIX = 'dsh-ascii-shark-ocean-';

    const APPEARANCE_FIELDS = [
      'sharkCount',
      'fishCount',
      'cellWidth',
      'fps',
      'opacity',
      'paperOpacity',
    ];
    const SYNC_ROLES = ['auto', 'client', 'server'];

    // Same order, kinds and sizes as siyuan-ascii-sharks/src/plugin.js.
    const SHARK_POOL = [
      { kind: 'whale', size: 1.0 },
      { kind: 'greathammer', size: 0.9 },
      { kind: 'thresher', size: 0.84 },
      { kind: 'tiger', size: 0.78 },
      { kind: 'hammerhead', size: 0.74 },
      { kind: 'zebra', size: 0.72 },
      { kind: 'tiger', size: 0.68 },
      { kind: 'hammerhead', size: 0.64 },
    ];

    // Mirrors the documented defaults in siyuan-ascii-sharks (DEFAULT_CONFIG).
    const DEFAULT_CONFIG = Object.freeze({
      sharkCount: 5,
      fishCount: 95,
      cellWidth: 8,
      fps: 60,
      opacity: 94,
      paperOpacity: 84,
      syncEnabled: false,
      syncRole: 'auto',
      syncUrl: SYNC_DEFAULT_URL,
      syncListenPort: SYNC_DEFAULT_PORT,
    });

    // Tiny module-level store used by the live Sync card. It is populated from
    // actual sync responses, not from optimistic configuration state.
    let syncRuntimeSnapshot = Object.freeze({ state: 'idle', reason: null, count: null });
    const syncRuntimeListeners = new Set();
    let syncSessionSerial = 0;

    function publishSyncRuntime(patch) {
      const next = {
        state: patch.state ?? 'idle',
        reason: patch.reason ?? null,
        count: Number.isFinite(patch.count) ? patch.count : null,
      };
      const previous = syncRuntimeSnapshot;
      if (previous.state === next.state && previous.reason === next.reason && previous.count === next.count) return;
      syncRuntimeSnapshot = Object.freeze(next);
      for (const listener of syncRuntimeListeners) listener();
    }

    function subscribeSyncRuntime(listener) {
      syncRuntimeListeners.add(listener);
      return () => syncRuntimeListeners.delete(listener);
    }

    function getSyncRuntimeSnapshot() {
      return syncRuntimeSnapshot;
    }

    function useSyncRuntimeStatus() {
      return useSyncExternalStore(subscribeSyncRuntime, getSyncRuntimeSnapshot, getSyncRuntimeSnapshot);
    }

    const LOCALE_TEXT = {
      en: {
        title: 'ASCII shark ocean',
        description: 'The same options, ranges and defaults as the SiYuan ASCII Sharks plugin. Changes take effect after saving.',
        sharkCount: 'Sharks',
        sharkCountHint: 'Number of sharks swimming at once (1–8; keep 5 when syncing to match Antigravity / DSH exactly).',
        fishCount: 'Companion fish',
        fishCountHint: 'Number of smaller fish (0–200; 0 shows only sharks).',
        cellWidth: 'Pixel density (cell size)',
        cellWidthHint: 'Smaller values make finer ASCII cells; larger values look more retro (6–14 px).',
        fps: 'Frame rate',
        fpsHint: '60 FPS is smoothest; 30 or 15 FPS use less power.',
        opacity: 'Shark backdrop opacity',
        opacityHint: 'How strongly the background sharks show (30%–100%).',
        paperOpacity: 'Reading-area paper opacity',
        paperOpacityHint: 'Higher values make text clearer; lower values reveal more sharks behind it (40%–98%).',
        syncTitle: 'Cross-window sync',
        syncDescription: 'Join DSH windows on this computer into one continuous ocean.',
        syncToggleLabel: 'Share this ocean',
        syncStateConnected: 'Connected',
        syncStateConnecting: 'Connecting…',
        syncStateDisconnected: 'Not connected',
        syncWindows: '{count} windows',
        syncErrorUnavailable: 'No local sync service is available.',
        syncErrorPort: 'Port {port} is in use.',
        syncErrorGeneric: 'Could not connect.',
        syncAdvanced: 'Advanced',
        syncAdvancedHide: 'Hide advanced',
        syncRole: 'Sharing mode',
        syncRoleAuto: 'Automatic (recommended)',
        syncRoleAutoHint: 'Join a running sync service, or start one here if none exists.',
        syncRoleClient: 'Connect to existing service',
        syncRoleClientHint: 'Connect to a local service without opening a port.',
        syncRoleServer: 'Serve from this machine',
        syncRoleServerHint: 'Open a loopback service for other DSH windows; this window joins it too.',
        syncUrl: 'Sync address',
        syncUrlHint: 'Loopback http address ending in /sync.',
        syncListenPort: 'Local port',
        syncListenPortHint: 'Loopback port, 1024–65535.',
        syncApply: 'Apply',
        syncApplying: 'Applying…',
        syncApplyFailed: 'Could not save. Try again.',
        syncPrivacy: 'Local loopback only. Nothing is sent over the network.',
        syncJoinAddress: 'Other windows can use {url}',
        syncInvalidUrl: 'Use a loopback http address ending in /sync.',
        syncInvalidPort: 'Enter a whole port from 1024 to 65535.',
        sceneTitle: 'Scene',
        save: 'Save',
        discard: 'Discard',
        reset: 'Restore scene defaults',
        resetStaged: 'Scene defaults were filled in. Choose Save to apply them.',
        saved: 'Saved.',
        saveFailed: 'Could not save these settings. Check the value and try again.',
        loading: 'Loading settings…',
        unavailable: 'These settings are unavailable in this window.',
        readOnly: 'This profile is read-only.',
        dirty: 'Unsaved changes',
        clean: 'No unsaved changes',
        saving: 'Saving…',
        countUnit: '',
      },
      zh: {
        title: 'ASCII 鲨鱼动态背景',
        description: '参数、范围与默认值与 SiYuan ASCII Sharks 插件保持一致。保存后立即生效。',
        sharkCount: '鲨鱼数量',
        sharkCountHint: '同时游动的鲨鱼条数（1–8 条；跨屏同步时建议保持默认 5 条以与 Antigravity / DSH 完全一致）',
        fishCount: '小鱼数量',
        fishCountHint: '伴游鱼群数量（0–200 条，0 表示只显示鲨鱼）',
        cellWidth: '像素块密度（字符格子尺寸）',
        cellWidthHint: '数值越小像素越细腻密集，数值越大越粗犷复古（6–14 px）',
        fps: '刷新帧率',
        fpsHint: '60 FPS 最丝滑；30 / 15 FPS 更省电',
        opacity: '鲨鱼背景不透明度',
        opacityHint: '控制背景鲨鱼的深浅（30%–100%）',
        paperOpacity: '正文阅读区遮罩不透明度',
        paperOpacityHint: '越高文字越清晰，越低越透出背后鲨鱼（40%–98%）',
        syncTitle: '跨屏同步',
        syncDescription: '让同一台电脑上的 DSH 窗口拼成一片连续的海。',
        syncToggleLabel: '共享这片海',
        syncStateConnected: '已连接',
        syncStateConnecting: '正在连接…',
        syncStateDisconnected: '未连接',
        syncWindows: '{count} 个窗口',
        syncErrorUnavailable: '没有可用的本机同步服务。',
        syncErrorPort: '{port} 端口被占用。',
        syncErrorGeneric: '连接没有成功。',
        syncAdvanced: '高级设置',
        syncAdvancedHide: '收起高级设置',
        syncRole: '共享方式',
        syncRoleAuto: '自动（推荐）',
        syncRoleAutoHint: '有同步服务就加入，没有就由本机提供一个。',
        syncRoleClient: '连接已有服务',
        syncRoleClientHint: '只连接本机地址，不开放端口。',
        syncRoleServer: '由本机提供',
        syncRoleServerHint: '在本机开放回环端口，当前窗口也一起加入。',
        syncUrl: '同步地址',
        syncUrlHint: '以 /sync 结尾的回环 http 地址。',
        syncListenPort: '本机端口',
        syncListenPortHint: '回环端口，1024–65535。',
        syncApply: '应用',
        syncApplying: '正在应用…',
        syncApplyFailed: '保存失败，请重试。',
        syncPrivacy: '只在本机回环地址共享，不发送到网络。',
        syncJoinAddress: '其他窗口可填写 {url}',
        syncInvalidUrl: '请填写以 /sync 结尾的回环 http 地址。',
        syncInvalidPort: '请输入 1024 到 65535 的整数端口。',
        sceneTitle: '画面',
        save: '保存',
        discard: '放弃',
        reset: '恢复画面默认值',
        resetStaged: '已填入画面默认值，点击「保存」后生效。',
        saved: '已保存。',
        saveFailed: '保存失败，请检查数值后重试。',
        loading: '正在加载设置…',
        unavailable: '当前窗口无法读取这些设置。',
        readOnly: '当前 profile 为只读，无法保存设置。',
        dirty: '有未保存的更改',
        clean: '没有未保存的更改',
        saving: '正在保存…',
        countUnit: ' 条',
      },
    };

    function clampNumber(value, lo, hi, fallback) {
      const n = Number(value);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(lo, Math.min(hi, n));
    }

    function syncUrlForPort(port) {
      return `http://127.0.0.1:${port}/sync`;
    }

    function syncHealthUrlForPort(port) {
      return `http://127.0.0.1:${port}${SYNC_HEALTH_PATH}`;
    }

    /**
     * Accept only a plain Loopback http endpoint. This keeps the optional sync
     * bridge from becoming a configurable outbound network request.
     */
    function normalizeSyncUrl(value) {
      if (typeof value !== 'string' || !value.trim()) return null;
      let url;
      try {
        url = new URL(value.trim());
      } catch (_) {
        return null;
      }
      if (url.protocol !== 'http:' || url.username || url.password || url.search || url.hash) return null;
      const host = url.hostname.toLowerCase();
      const loopbackIpv4 = /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)
        && host.split('.').every(part => Number(part) <= 255);
      if (host !== 'localhost' && host !== '[::1]' && !loopbackIpv4) return null;
      if (url.pathname !== '/sync' && url.pathname !== '/sync/') return null;
      url.pathname = '/sync';
      return url.href;
    }

    function normalizeSyncPort(value) {
      if (value === '' || value === null || value === undefined) return SYNC_DEFAULT_PORT;
      const number = Number(value);
      if (!Number.isFinite(number)) return SYNC_DEFAULT_PORT;
      return Math.round(clampNumber(number, 1024, 65535, SYNC_DEFAULT_PORT));
    }

    /**
     * v1.1 used syncEnabled=true to join the theme daemon. v1.2 replaced that
     * switch with syncMode=off/client/server. The current model separates the
     * on/off switch (syncEnabled) from the remembered role (syncRole).
     */
    function normalizeSyncPreferences(src) {
      const legacyRole = src.syncMode === 'client' || src.syncMode === 'server' ? src.syncMode : null;
      const enabled = src.syncEnabled === true || legacyRole !== null;
      let role = SYNC_ROLES.includes(src.syncRole) ? src.syncRole : 'auto';
      if (src.syncEnabled !== true && legacyRole !== null) role = legacyRole;
      return {
        syncEnabled: enabled,
        syncRole: role,
        syncUrl: normalizeSyncUrl(src.syncUrl) || DEFAULT_CONFIG.syncUrl,
        syncListenPort: normalizeSyncPort(src.syncListenPort),
      };
    }

    function normalizeAppearanceConfig(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      return {
        sharkCount: Math.round(clampNumber(src.sharkCount, 1, 8, DEFAULT_CONFIG.sharkCount)),
        fishCount: Math.round(clampNumber(src.fishCount, 0, 200, DEFAULT_CONFIG.fishCount)),
        cellWidth: Math.round(clampNumber(src.cellWidth, 6, 14, DEFAULT_CONFIG.cellWidth)),
        fps: [15, 30, 60].includes(Number(src.fps)) ? Number(src.fps) : DEFAULT_CONFIG.fps,
        opacity: Math.round(clampNumber(src.opacity, 30, 100, DEFAULT_CONFIG.opacity)),
        paperOpacity: Math.round(clampNumber(src.paperOpacity, 40, 98, DEFAULT_CONFIG.paperOpacity)),
      };
    }

    function validateSyncSettings(config) {
      if (!config.syncEnabled) return null;
      if (config.syncRole === 'client' && !normalizeSyncUrl(config.syncUrl)) return 'invalidUrl';
      if (config.syncRole === 'server') {
        const port = Number(config.syncListenPort);
        if (!Number.isInteger(port) || port < 1024 || port > 65535) return 'invalidPort';
      }
      return null;
    }

    /** Normalized runtime configuration, including the shared-ocean switch. */
    function normalizeConfig(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      return {
        ...normalizeAppearanceConfig(src),
        ...normalizeSyncPreferences(src),
      };
    }

    function syncStatusView(runtime, config) {
      if (!config.syncEnabled) {
        return { kind: 'off', labelKey: null, count: null, detailKey: null, detailPort: null };
      }
      if (runtime.state === 'connected') {
        return {
          kind: 'connected',
          labelKey: 'syncStateConnected',
          count: runtime.count > 1 ? runtime.count : null,
          detailKey: null,
          detailPort: null,
        };
      }
      if (runtime.state === 'disconnected') {
        if (runtime.reason === 'port-conflict' && config.syncRole === 'server') {
          return {
            kind: 'error', labelKey: 'syncStateDisconnected', count: null,
            detailKey: 'syncErrorPort', detailPort: config.syncListenPort,
          };
        }
        return {
          kind: 'error', labelKey: 'syncStateDisconnected', count: null,
          detailKey: runtime.reason === 'unavailable' ? 'syncErrorUnavailable' : 'syncErrorGeneric',
          detailPort: null,
        };
      }
      return { kind: 'connecting', labelKey: 'syncStateConnecting', count: null, detailKey: null, detailPort: null };
    }

    /**
     * Keep the established "ASCII Sharks Paper" look: the page, sidebar, chat
     * surfaces and composer become translucent so the canvas behind #root is
     * visible. opacity and paperOpacity are the two settings shared with the
     * SiYuan plugin; the paper maps to DSH's conversation content area.
     */
    function buildStyles(isLight, config) {
      const stageBg = isLight ? '#fafafa' : '#111114';
      const sharkOpacity = (config.opacity / 100).toFixed(2);
      const paperAlpha = (config.paperOpacity / 100).toFixed(2);
      const paperBg = isLight
        ? `rgba(255, 255, 255, ${paperAlpha})`
        : `rgba(22, 22, 26, ${paperAlpha})`;
      const sidebarBg = isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(18, 18, 22, 0.52)';
      const cardBg = isLight ? 'rgba(255, 255, 255, 0.90)' : 'rgba(26, 26, 30, 0.88)';
      const composerBg = isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(38, 38, 42, 0.92)';
      const cardBorder = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
      const cardShadow = isLight ? '0 2px 10px rgba(15, 23, 42, 0.04)' : '0 2px 10px rgba(0, 0, 0, 0.25)';

      return `
        html, body, #root {
          background: ${stageBg} !important;
        }
        #root {
          position: relative !important;
          z-index: 1 !important;
          background: transparent !important;
        }
        #${PLUGIN_CANVAS_ID} {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          z-index: 0 !important;
          pointer-events: none !important;
          /* The canvas is rendered through the document portal. DSH marks
             every body-level portal child as -webkit-app-region: no-drag to
             keep portalled UI out of window dragging. Electron's app-region
             is geometric and ignores pointer-events, so a full-window canvas
             would otherwise cancel the title-bar drag regions underneath it.
             Restore the initial (non-region) value for this pointer-transparent
             layer so drag rows inside #root keep working. */
          -webkit-app-region: initial !important;
          display: block !important;
          opacity: ${sharkOpacity} !important;
          font-family: ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace !important;
        }
        /* Prefer DSH's stable shell markers. The remaining *_column suffixes are
           private CSS Modules details of the single tested DSH 0.3.0-rc.3 shell.
           If an upgrade renames them the rules stop matching; the Canvas itself
           never depends on these selectors and stays harmless. */
        #root div:has(> [data-shell-overlay]) {
          background: transparent !important;
        }
        #root [class*="_sidebarCol"] {
          background: ${sidebarBg} !important;
        }
        #root [class*="_centerCol"],
        #root [class*="_mainPanel"],
        #root [class*="_mainPanel"] > div,
        #root [class*="_mainPanel"] [class*="kiGsTW_root"],
        #root [class*="_mainPanel"] [class*="_viewArea"],
        #root [class*="_mainPanel"] [class*="_scrollBody"],
        #root [class*="_mainPanel"] [class*="_scroll"],
        #root [class*="_rightbarCol"],
        #root [class*="_bottomRow"],
        #root [class*="_emptyTabHost"],
        #root [data-shell-bottom] {
          background: transparent !important;
          background-color: transparent !important;
        }
        #root [data-conversation-content] {
          background-color: ${paperBg} !important;
        }
        #root [class*="XNZzAa_root"] {
          background: ${cardBg} !important;
          border: 1px solid ${cardBorder} !important;
          border-radius: 12px !important;
          padding: 12px 16px !important;
          box-shadow: ${cardShadow} !important;
        }
        #root .md-code-block {
          background-color: ${cardBg} !important;
        }
        #root [class*="JZLxKW_card"] {
          background-color: ${composerBg} !important;
        }
      `;
    }

    /**
     * Optional SiYuan-compatible shared ocean. It can connect to the original
     * local theme daemon or to another DSH plugin that serves /sync. A
     * configured bridge that cannot be reached leaves the standalone ocean
     * running while backing off.
     */
    function startSyncSession(engine, {
      url, requireOwnServer = false, onState = () => {}, initialDelayMs = 0,
    }) {
      if (typeof fetch !== 'function') return null;
      const clientId = 'dsh:' + Math.random().toString(36).slice(2, 10);
      const healthUrl = new URL(url);
      healthUrl.pathname = SYNC_HEALTH_PATH;
      healthUrl.search = '';
      let stopped = false;
      let timer = 0;
      let controller = null;
      let delayMs = SYNC_INTERVAL_MS;
      let lastStitchSig = '';
      let failures = 0;
      let everConnected = false;

      const bounded = (value, fallback, min, max) => (
        Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
      );

      function schedule(delay = delayMs) {
        if (stopped) return;
        clearTimeout(timer);
        timer = setTimeout(poll, delay);
      }

      function onVisibilityChange() {
        if (!stopped && !document.hidden && !controller) schedule(0);
      }

      async function poll() {
        timer = 0;
        if (stopped || engine.disposed) return;
        if (document.hidden) {
          schedule(SYNC_INTERVAL_MS);
          return;
        }
        controller = new AbortController();
        const requestController = controller;
        const abortTimer = setTimeout(() => requestController.abort(), SYNC_TIMEOUT_MS);
        let received = false;
        let failureReason = 'unavailable';
        try {
          if (requireOwnServer) {
            const healthRes = await fetch(healthUrl.href, {
              method: 'GET',
              cache: 'no-store',
              signal: requestController.signal,
            });
            const health = await healthRes.json().catch(() => null);
            if (!healthRes.ok || health?.server !== SYNC_SERVER_ID) {
              const error = new Error('the configured port is not served by this plugin');
              error.syncReason = 'port-conflict';
              throw error;
            }
          }
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: requestController.signal,
            body: JSON.stringify({
              id: clientId,
              appName: 'dsh',
              sx: typeof window.screenX === 'number' ? window.screenX : 0,
              sy: typeof window.screenY === 'number' ? window.screenY : 0,
              iw: window.innerWidth || 1280,
              ih: window.innerHeight || 800,
            }),
          });
          if (!res.ok) throw new Error('sync bridge returned ' + res.status);
          const sync = await res.json();
          if (stopped || !sync || !Number.isFinite(sync.seed) || !Number.isFinite(sync.epoch)) {
            throw new Error('sync bridge returned an invalid payload');
          }
          if (requireOwnServer && sync.server !== SYNC_SERVER_ID) {
            const error = new Error('the configured port is not served by this plugin');
            error.syncReason = 'port-conflict';
            throw error;
          }
          received = true;
          failures = 0;
          everConnected = true;
          if (!stopped) {
            onState({
              state: 'connected',
              count: Number.isInteger(sync.clients) ? sync.clients : null,
              reason: null,
            });
          }
          const sig = `${sync.stitchSig || ''}|${sync.epoch}`;
          if (sig !== lastStitchSig) {
            lastStitchSig = sig;
            if (typeof engine.resync === 'function') {
              engine.resync(
                sync.seed,
                sync.epoch,
                bounded(sync.worldWidth, 0, 0, SYNC_MAX_WORLD_PX),
                bounded(sync.worldHeight, 0, 0, SYNC_MAX_WORLD_PX),
                bounded(sync.originX, 0, -SYNC_MAX_ORIGIN_PX, SYNC_MAX_ORIGIN_PX),
                bounded(sync.originY, 0, -SYNC_MAX_ORIGIN_PX, SYNC_MAX_ORIGIN_PX),
                Number.isFinite(sync.fixedViewX)
                  ? bounded(sync.fixedViewX, 0, 0, SYNC_MAX_WORLD_PX) : null,
                Number.isFinite(sync.fixedViewY)
                  ? bounded(sync.fixedViewY, 0, 0, SYNC_MAX_WORLD_PX) : null,
              );
            }
          }
        } catch (error) {
          // Daemon offline: keep the local engine running standalone.
          failures += 1;
          failureReason = error?.syncReason || 'unavailable';
        } finally {
          clearTimeout(abortTimer);
          if (controller === requestController) controller = null;
          if (!stopped) {
            if (!received && (everConnected || failures >= 2)) {
              onState({ state: 'disconnected', reason: failureReason, count: null });
            }
            delayMs = received
              ? SYNC_INTERVAL_MS
              : Math.min(SYNC_BACKOFF_MAX_MS, Math.max(SYNC_INTERVAL_MS, delayMs * 2));
            schedule();
          }
        }
      }

      document.addEventListener('visibilitychange', onVisibilityChange);
      if (initialDelayMs > 0) schedule(initialDelayMs);
      else poll();

      return () => {
        stopped = true;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (timer) clearTimeout(timer);
        if (controller) controller.abort();
        try {
          fetch(`${url}?id=${encodeURIComponent(clientId)}`, {
            method: 'DELETE',
            keepalive: true,
          }).catch(() => {});
        } catch (_) {}
      };
    }

    /**
     * The canvas and its engine are owned by this effect. Resource-changing
     * scene settings rebuild the engine; sync role/url changes are handled by
     * the separate effect below and do not rebuild it.
     */
    function SharkScene({ scheme, config }) {
      const canvasRef = useRef(null);
      const engineRef = useRef(null);
      const schemeRef = useRef(scheme);
      schemeRef.current = scheme;
      const configRef = useRef(config);
      configRef.current = config;

      useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const cfg = configRef.current;
        const api = __sharksEngine;
        const engine = new api.OceanEngine(canvas, SHARK_POOL.slice(0, cfg.sharkCount), {
          theme: schemeRef.current,
          fish: cfg.fishCount,
          pointer: !cfg.syncEnabled,
          clearCentre: false,
          contain: true,
          maxDpr: 1.5,
          maxFps: cfg.fps,
          idleFps: cfg.fps,
          cellWidth: cfg.cellWidth,
        });
        engineRef.current = engine;

        return () => {
          try { engine.destroy(); } catch (_) {}
          if (engineRef.current === engine) engineRef.current = null;
        };
      }, [
        config.sharkCount, config.fishCount, config.cellWidth,
        config.syncEnabled,
      ]);

      useEffect(() => {
        const engine = engineRef.current;
        const token = ++syncSessionSerial;
        if (!engine || !config.syncEnabled) {
          publishSyncRuntime({ state: 'idle' });
          return undefined;
        }
        let url = SYNC_DEFAULT_URL;
        let requireOwnServer = false;
        if (config.syncRole === 'client') {
          url = config.syncUrl;
        } else if (config.syncRole === 'server') {
          url = syncUrlForPort(config.syncListenPort);
          requireOwnServer = true;
        }
        let stopped = false;
        publishSyncRuntime({ state: 'connecting' });
        const stopSync = startSyncSession(engine, {
          url,
          requireOwnServer,
          initialDelayMs: config.syncRole === 'auto' ? 200 : 0,
          onState: (next) => {
            if (!stopped) publishSyncRuntime(next);
          },
        });
        return () => {
          stopped = true;
          if (stopSync) stopSync();
          if (token === syncSessionSerial) publishSyncRuntime({ state: 'idle' });
        };
      }, [
        config.syncEnabled, config.syncRole, config.syncUrl, config.syncListenPort,
        config.sharkCount, config.fishCount, config.cellWidth,
      ]);

      useEffect(() => {
        const engine = engineRef.current;
        if (!engine) return;
        engine.maxFps = config.fps;
        engine.idleFps = config.fps;
      }, [config.fps]);

      useEffect(() => {
        const engine = engineRef.current;
        if (!engine) return;
        engine.renderer.setTheme(scheme);
        if (engine.frozen) {
          try { engine.drawStill(); } catch (_) {}
        }
      }, [scheme]);

      return h('canvas', {
        id: PLUGIN_CANVAS_ID,
        ref: canvasRef,
        className: 'dsh-ascii-shark-ocean-canvas',
        'aria-hidden': 'true',
        'data-dsh-ascii-shark-ocean': '',
      });
    }

    /** Subscribe to the Host settings mirror owned by the settings client service. */
    function useConfigSnapshot(configForm) {
      const subscribe = useCallback((listener) => configForm.subscribe(listener), [configForm]);
      const getSnapshot = useCallback(() => configForm.getSnapshot(), [configForm]);
      return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    }

    /**
     * A slot entry that portals its children to the document body through the
     * renderer's supported hook. Both the style and canvas are portal children
     * and therefore disappear with this React tree.
     */
    function makeBackdrop(configForm) {
      return function SharkBackdrop(props) {
        const Portal = props.useDocumentPortal();
        const colorScheme = props.useTheme(snapshot => snapshot.active.colorScheme);
        const snapshot = useConfigSnapshot(configForm);
        const config = normalizeConfig(snapshot.value);
        const isLight = colorScheme !== 'dark';
        return h(Portal, null,
          h('style', { id: PLUGIN_STYLE_ID }, buildStyles(isLight, config)),
          h(SharkScene, { scheme: isLight ? 'light' : 'dark', config }),
        );
      };
    }

    const SETTINGS_CSS = `
      .dsh-ascii-shark-ocean-settings {
        display: flex; flex-direction: column; gap: 18px;
        max-width: 760px; padding: 24px 24px 40px; box-sizing: border-box;
        color: var(--dsw-alias-label-primary);
      }
      .dsh-ascii-shark-ocean-settings * { box-sizing: border-box; }
      .dsh-ascii-shark-ocean-settings-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; }
      .dsh-ascii-shark-ocean-settings-description { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
      .dsh-ascii-shark-ocean-settings-card {
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden;
      }
      .dsh-ascii-shark-ocean-setting { padding: 16px 18px; border-top: 1px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; gap: 8px; }
      .dsh-ascii-shark-ocean-setting:first-child { border-top: 0; }
      .dsh-ascii-shark-ocean-setting-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
      .dsh-ascii-shark-ocean-setting-label { font-size: 13px; font-weight: 600; line-height: 20px; }
      .dsh-ascii-shark-ocean-setting-value { color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .dsh-ascii-shark-ocean-setting-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-ascii-shark-ocean-range { width: 100%; margin: 0; accent-color: var(--dsw-alias-brand-primary); }
      .dsh-ascii-shark-ocean-select {
        width: 200px; max-width: 100%; height: 30px; padding: 0 8px;
        border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit;
      }
      .dsh-ascii-shark-ocean-input {
        width: 100%; max-width: 480px; height: 32px; padding: 0 10px;
        border: 1px solid var(--dsw-alias-border-l2); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit;
      }
      .dsh-ascii-shark-ocean-input[type="number"] { max-width: 200px; }
      .dsh-ascii-shark-ocean-switch-row { display: flex; align-items: flex-start; gap: 10px; padding: 16px 18px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .dsh-ascii-shark-ocean-switch { width: 16px; height: 16px; margin: 2px 0 0; accent-color: var(--dsw-alias-brand-primary); flex: 0 0 auto; }
      .dsh-ascii-shark-ocean-switch-copy { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
      .dsh-ascii-shark-ocean-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .dsh-ascii-shark-ocean-button {
        min-height: 30px; padding: 4px 12px; border-radius: 7px;
        border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary); font: inherit; cursor: pointer;
      }
      .dsh-ascii-shark-ocean-button:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
      .dsh-ascii-shark-ocean-button[data-primary] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
      .dsh-ascii-shark-ocean-button:disabled { cursor: default; opacity: 0.45; }
      .dsh-ascii-shark-ocean-button:focus-visible, .dsh-ascii-shark-ocean-range:focus-visible,
      .dsh-ascii-shark-ocean-select:focus-visible, .dsh-ascii-shark-ocean-input:focus-visible,
      .dsh-ascii-shark-ocean-switch:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px;
      }
      .dsh-ascii-shark-ocean-status { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; min-height: 18px; }
      .dsh-ascii-shark-ocean-status[data-error] { color: var(--dsw-alias-state-error-primary); }
      .dsh-ascii-shark-ocean-status[data-state="running"] { color: var(--dsw-alias-state-success-primary, var(--dsw-alias-label-secondary)); }
      .dsh-ascii-shark-ocean-section-title { margin: 6px 0 -8px; color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 600; line-height: 20px; }
      .dsh-ascii-shark-ocean-sync-card {
        padding: 18px 20px 14px; border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 14px; background: var(--dsw-alias-bg-layer-1);
      }
      .dsh-ascii-shark-ocean-sync-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
      .dsh-ascii-shark-ocean-sync-copy { min-width: 0; }
      .dsh-ascii-shark-ocean-sync-title { margin: 0; font-size: 15px; font-weight: 600; line-height: 22px; }
      .dsh-ascii-shark-ocean-sync-description { margin: 3px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .dsh-ascii-shark-ocean-switch-pill {
        position: relative; flex: 0 0 auto; width: 38px; height: 22px; padding: 0;
        border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px;
        background: var(--dsw-alias-border-l2); cursor: pointer;
        transition: background 150ms ease, border-color 150ms ease;
      }
      .dsh-ascii-shark-ocean-switch-pill[aria-checked="true"] {
        border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary);
      }
      .dsh-ascii-shark-ocean-switch-pill:disabled { cursor: default; opacity: 0.45; }
      .dsh-ascii-shark-ocean-switch-thumb {
        position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
        background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
        transition: transform 150ms ease;
      }
      .dsh-ascii-shark-ocean-switch-pill[aria-checked="true"] .dsh-ascii-shark-ocean-switch-thumb { transform: translateX(16px); }
      .dsh-ascii-shark-ocean-sync-pill:focus-visible,
      .dsh-ascii-shark-ocean-sync-link:focus-visible,
      .dsh-ascii-shark-ocean-switch-pill:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px;
      }
      .dsh-ascii-shark-ocean-sync-meta {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 6px 14px; min-height: 22px; margin-top: 12px;
      }
      .dsh-ascii-shark-ocean-sync-runtime {
        display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px;
        color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
      }
      .dsh-ascii-shark-ocean-sync-dot {
        width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto;
        background: var(--dsw-alias-label-secondary); opacity: 0.7;
      }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="connected"] .dsh-ascii-shark-ocean-sync-dot {
        background: var(--dsw-alias-state-success-primary, var(--dsw-alias-brand-primary)); opacity: 1;
      }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="connected"] { color: var(--dsw-alias-label-primary); }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="error"] .dsh-ascii-shark-ocean-sync-dot { background: var(--dsw-alias-state-error-primary); opacity: 1; }
      .dsh-ascii-shark-ocean-sync-count { color: var(--dsw-alias-label-secondary); }
      .dsh-ascii-shark-ocean-sync-detail { flex-basis: 100%; color: var(--dsw-alias-label-secondary); }
      .dsh-ascii-shark-ocean-sync-runtime[data-state="error"] .dsh-ascii-shark-ocean-sync-detail { color: var(--dsw-alias-state-error-primary); }
      .dsh-ascii-shark-ocean-sync-link {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 2px;
        border: 0; border-radius: 6px; background: transparent;
        color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer;
      }
      .dsh-ascii-shark-ocean-sync-link:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
      .dsh-ascii-shark-ocean-sync-link:disabled { cursor: default; opacity: 0.45; }
      .dsh-ascii-shark-ocean-sync-chevron { font-size: 10px; line-height: 1; }
      .dsh-ascii-shark-ocean-sync-error { margin: 10px 0 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }
      .dsh-ascii-shark-ocean-sync-advanced {
        display: flex; flex-direction: column; gap: 14px; margin-top: 13px; padding-top: 16px;
        border-top: 1px solid var(--dsw-alias-border-l1);
      }
      .dsh-ascii-shark-ocean-advanced-field { display: flex; flex-direction: column; gap: 7px; }
      .dsh-ascii-shark-ocean-inline-control { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .dsh-ascii-shark-ocean-inline-control .dsh-ascii-shark-ocean-input { flex: 1 1 280px; min-width: 0; }
      .dsh-ascii-shark-ocean-inline-control .dsh-ascii-shark-ocean-input-port { flex: 0 1 140px; max-width: 140px; }
      .dsh-ascii-shark-ocean-button-compact { flex: 0 0 auto; min-height: 32px; padding: 4px 12px; }
      .dsh-ascii-shark-ocean-sync-address {
        margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px;
        overflow-wrap: anywhere;
      }
      .dsh-ascii-shark-ocean-sync-privacy { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
      @media (prefers-reduced-motion: reduce) {
        .dsh-ascii-shark-ocean-switch-pill, .dsh-ascii-shark-ocean-switch-thumb { transition: none; }
      }
    `;

    function RangeSetting(props) {
      const id = SETTINGS_ID_PREFIX + props.name;
      const hintId = id + '-hint';
      return h('div', { className: 'dsh-ascii-shark-ocean-setting' },
        h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
          h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: id }, props.label),
          h('output', { className: 'dsh-ascii-shark-ocean-setting-value', htmlFor: id }, `${props.value}${props.unit}`),
        ),
        h('input', {
          id,
          className: 'dsh-ascii-shark-ocean-range',
          type: 'range',
          min: props.min,
          max: props.max,
          step: props.step,
          value: props.value,
          disabled: props.disabled,
          'aria-describedby': hintId,
          onChange: (event) => props.onChange(Number(event.target.value)),
        }),
        h('p', { id: hintId, className: 'dsh-ascii-shark-ocean-setting-hint' }, props.hint),
      );
    }

    function SyncSettingsCard({ configForm, t, snapshot }) {
      const sync = normalizeSyncPreferences(snapshot.value || {});
      const runtime = useSyncRuntimeStatus();
      const [advanced, setAdvanced] = useState(sync.syncEnabled && sync.syncRole !== 'auto');
      const [pending, setPending] = useState(false);
      const [error, setError] = useState(null);
      const [urlDraft, setUrlDraft] = useState(sync.syncUrl);
      const [portDraft, setPortDraft] = useState(String(sync.syncListenPort));
      const canEdit = snapshot.status === 'ready' && snapshot.writable;
      const disabled = !canEdit || pending;

      useEffect(() => {
        setUrlDraft(sync.syncUrl);
        setPortDraft(String(sync.syncListenPort));
      }, [sync.syncEnabled, sync.syncRole, sync.syncUrl, sync.syncListenPort]);

      async function applyChanges(changes) {
        if (!canEdit || pending) return false;
        const next = { ...sync, ...changes };
        const ops = [
          { op: 'set', path: ['syncEnabled'], value: next.syncEnabled },
          { op: 'set', path: ['syncRole'], value: next.syncRole },
          { op: 'set', path: ['syncMode'], value: 'off' },
          { op: 'set', path: ['syncUrl'], value: normalizeSyncUrl(next.syncUrl) || DEFAULT_CONFIG.syncUrl },
          { op: 'set', path: ['syncListenPort'], value: normalizeSyncPort(next.syncListenPort) },
        ];
        setPending(true);
        setError(null);
        try {
          const accepted = await configForm.mutate(ops, snapshot.revision);
          if (!accepted) setError('syncApplyFailed');
          return accepted;
        } catch (_) {
          setError('syncApplyFailed');
          return false;
        } finally {
          setPending(false);
        }
      }

      function toggleSync() {
        void applyChanges({ syncEnabled: !sync.syncEnabled });
      }

      function changeRole(event) {
        void applyChanges({ syncRole: event.target.value });
      }

      function applyUrl() {
        const url = normalizeSyncUrl(urlDraft);
        if (!url) {
          setError('invalidUrl');
          return;
        }
        void applyChanges({ syncUrl: url });
      }

      function applyPort() {
        const port = Number(portDraft);
        if (!Number.isInteger(port) || port < 1024 || port > 65535) {
          setError('invalidPort');
          return;
        }
        void applyChanges({ syncListenPort: port });
      }

      const status = syncStatusView(runtime, sync);
      const descriptionId = SETTINGS_ID_PREFIX + 'sync-description';
      const advancedId = SETTINGS_ID_PREFIX + 'sync-advanced';
      const statusLabel = status.labelKey ? t(status.labelKey) : '';
      const statusDetail = status.detailKey
        ? t(status.detailKey).replace('{port}', String(status.detailPort ?? sync.syncListenPort))
        : '';
      const errorText = error === 'invalidUrl' ? t('syncInvalidUrl')
        : error === 'invalidPort' ? t('syncInvalidPort')
        : error === 'syncApplyFailed' ? t('syncApplyFailed')
        : '';

      const runtimeLine = sync.syncEnabled
        ? h('div', { className: 'dsh-ascii-shark-ocean-sync-runtime', role: 'status', 'data-state': status.kind },
          h('span', { className: 'dsh-ascii-shark-ocean-sync-dot', 'aria-hidden': 'true' }),
          h('span', null, statusLabel),
          status.count
            ? h('span', { className: 'dsh-ascii-shark-ocean-sync-count' },
              ' · ' + t('syncWindows').replace('{count}', String(status.count)))
            : null,
          statusDetail
            ? h('span', { className: 'dsh-ascii-shark-ocean-sync-detail' }, statusDetail)
            : null)
        : null;

      const roleId = SETTINGS_ID_PREFIX + 'syncRole';
      const roleHintKey = sync.syncRole === 'client' ? 'syncRoleClientHint'
        : sync.syncRole === 'server' ? 'syncRoleServerHint'
        : 'syncRoleAutoHint';
      const modeControl = h('div', { className: 'dsh-ascii-shark-ocean-advanced-field', key: 'syncRole' },
        h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: roleId }, t('syncRole')),
        h('select', {
          id: roleId,
          className: 'dsh-ascii-shark-ocean-select',
          value: sync.syncRole,
          disabled,
          'aria-describedby': roleId + '-hint',
          onChange: changeRole,
        }, [
          ['auto', t('syncRoleAuto')],
          ['client', t('syncRoleClient')],
          ['server', t('syncRoleServer')],
        ].map(([value, label]) => h('option', { key: value, value }, label))),
        h('p', { id: roleId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t(roleHintKey)),
      );

      const urlId = SETTINGS_ID_PREFIX + 'syncUrl';
      const urlDirty = urlDraft !== sync.syncUrl;
      const urlControl = sync.syncRole === 'client'
        ? h('div', { className: 'dsh-ascii-shark-ocean-advanced-field', key: 'syncUrl' },
          h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: urlId }, t('syncUrl')),
          h('div', { className: 'dsh-ascii-shark-ocean-inline-control' },
            h('input', {
              id: urlId,
              className: 'dsh-ascii-shark-ocean-input',
              type: 'url',
              inputMode: 'url',
              spellCheck: false,
              autoCapitalize: 'off',
              autoCorrect: 'off',
              value: urlDraft,
              disabled,
              'aria-describedby': urlId + '-hint',
              onChange: event => { setUrlDraft(event.target.value); setError(null); },
              onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); applyUrl(); } },
            }),
            h('button', {
              type: 'button',
              className: 'dsh-ascii-shark-ocean-button dsh-ascii-shark-ocean-button-compact',
              disabled: disabled || !urlDirty,
              onClick: applyUrl,
            }, pending ? t('syncApplying') : t('syncApply')),
          ),
          h('p', { id: urlId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncUrlHint')),
        )
        : null;

      const portId = SETTINGS_ID_PREFIX + 'syncListenPort';
      const portDirty = Number(portDraft) !== sync.syncListenPort;
      const portControl = sync.syncRole === 'server'
        ? h('div', { className: 'dsh-ascii-shark-ocean-advanced-field', key: 'syncListenPort' },
          h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: portId }, t('syncListenPort')),
          h('div', { className: 'dsh-ascii-shark-ocean-inline-control' },
            h('input', {
              id: portId,
              className: 'dsh-ascii-shark-ocean-input dsh-ascii-shark-ocean-input-port',
              type: 'number',
              inputMode: 'numeric',
              min: 1024,
              max: 65535,
              step: 1,
              value: portDraft,
              disabled,
              'aria-describedby': portId + '-hint',
              onChange: event => { setPortDraft(event.target.value); setError(null); },
              onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); applyPort(); } },
            }),
            h('button', {
              type: 'button',
              className: 'dsh-ascii-shark-ocean-button dsh-ascii-shark-ocean-button-compact',
              disabled: disabled || !portDirty,
              onClick: applyPort,
            }, pending ? t('syncApplying') : t('syncApply')),
          ),
          h('p', { id: portId + '-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('syncListenPortHint')),
        )
        : null;

      const joinAddress = sync.syncRole === 'client'
        ? null
        : (sync.syncRole === 'server' ? syncUrlForPort(sync.syncListenPort) : SYNC_DEFAULT_URL);

      const advancedBody = advanced
        ? h('div', { id: advancedId, className: 'dsh-ascii-shark-ocean-sync-advanced' },
          modeControl,
          urlControl,
          portControl,
          joinAddress
            ? h('p', { className: 'dsh-ascii-shark-ocean-sync-address' },
              t('syncJoinAddress').replace('{url}', joinAddress))
            : null,
          h('p', { className: 'dsh-ascii-shark-ocean-sync-privacy' }, t('syncPrivacy')),
        )
        : null;

      return h('section', {
        className: 'dsh-ascii-shark-ocean-sync-card',
        'data-dsh-ascii-shark-ocean-sync': '',
        'data-state': status.kind,
      },
      h('div', { className: 'dsh-ascii-shark-ocean-sync-head' },
        h('div', { className: 'dsh-ascii-shark-ocean-sync-copy' },
          h('h3', { className: 'dsh-ascii-shark-ocean-sync-title' }, t('syncTitle')),
          h('p', { id: descriptionId, className: 'dsh-ascii-shark-ocean-sync-description' }, t('syncDescription')),
        ),
        h('button', {
          type: 'button',
          role: 'switch',
          className: 'dsh-ascii-shark-ocean-switch-pill',
          'aria-checked': sync.syncEnabled,
          'aria-label': t('syncToggleLabel'),
          'aria-describedby': descriptionId,
          disabled,
          onClick: toggleSync,
        }, h('span', { className: 'dsh-ascii-shark-ocean-switch-thumb', 'aria-hidden': 'true' })),
      ),
      h('div', { className: 'dsh-ascii-shark-ocean-sync-meta' },
        runtimeLine,
        h('button', {
          type: 'button',
          className: 'dsh-ascii-shark-ocean-sync-link',
          'aria-expanded': advanced,
          'aria-controls': advancedId,
          disabled,
          onClick: () => setAdvanced(open => !open),
        }, t(advanced ? 'syncAdvancedHide' : 'syncAdvanced'),
        h('span', { className: 'dsh-ascii-shark-ocean-sync-chevron', 'aria-hidden': 'true' }, advanced ? '▴' : '▾')),
      ),
      errorText
        ? h('p', { className: 'dsh-ascii-shark-ocean-sync-error', role: 'alert' }, errorText)
        : null,
      advancedBody,
      );
    }

    function makeSettingsSection(configForm, fallbackT) {
      return function SharkSettings(props) {
        const t = props.t || fallbackT;
        const snapshot = useConfigSnapshot(configForm);
        const accepted = normalizeAppearanceConfig(snapshot.value);
        const acceptedKey = JSON.stringify(accepted);
        const acceptedRef = useRef(accepted);
        acceptedRef.current = accepted;
        const acceptedKeyRef = useRef(acceptedKey);
        const [draft, setDraft] = useState(accepted);
        const [saving, setSaving] = useState(false);
        const [message, setMessage] = useState(null);
        const [resetOnSave, setResetOnSave] = useState(false);

        // Keep an untouched draft in step with host changes; never clobber edits.
        useEffect(() => {
          if (acceptedKeyRef.current === acceptedKey) return;
          const previousKey = acceptedKeyRef.current;
          acceptedKeyRef.current = acceptedKey;
          setDraft(prev => (JSON.stringify(prev) === previousKey ? acceptedRef.current : prev));
        }, [acceptedKey]);

        const dirty = JSON.stringify(draft) !== acceptedKey;
        const ready = snapshot.status === 'ready';
        const canEdit = ready && snapshot.writable;
        const setField = (field, value) => {
          setDraft(prev => ({ ...prev, [field]: value }));
          setMessage(null);
          setResetOnSave(false);
        };

        const save = async () => {
          if (!canEdit || saving || !dirty) return;
          setSaving(true);
          setMessage(null);
          try {
            const ops = resetOnSave
              ? APPEARANCE_FIELDS.map(field => ({ op: 'unset', path: [field] }))
              : APPEARANCE_FIELDS.map(field => ({
                op: 'set',
                path: [field],
                value: draft[field],
              }));
            const acceptedWrite = await configForm.mutate(ops, snapshot.revision);
            setMessage(acceptedWrite ? 'saved' : 'saveFailed');
            if (acceptedWrite) setResetOnSave(false);
          } catch (_) {
            setMessage('saveFailed');
          } finally {
            setSaving(false);
          }
        };

        const header = h('header', null,
          h('h2', { className: 'dsh-ascii-shark-ocean-settings-title' }, t('title')),
          h('p', { className: 'dsh-ascii-shark-ocean-settings-description' }, t('description')),
        );
        const style = h('style', null, SETTINGS_CSS);

        if (snapshot.status === 'loading') {
          return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
            style, header, h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('loading')));
        }
        if (snapshot.status === 'unavailable') {
          return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
            style, header, h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('unavailable')));
        }

        const disabled = !canEdit || saving;
        const countUnit = t('countUnit');
        const rows = [
          h(RangeSetting, {
            key: 'sharkCount', name: 'sharkCount', label: t('sharkCount'), hint: t('sharkCountHint'),
            value: draft.sharkCount, min: 1, max: 8, step: 1, unit: countUnit,
            disabled, onChange: value => setField('sharkCount', value),
          }),
          h(RangeSetting, {
            key: 'fishCount', name: 'fishCount', label: t('fishCount'), hint: t('fishCountHint'),
            value: draft.fishCount, min: 0, max: 200, step: 5, unit: countUnit,
            disabled, onChange: value => setField('fishCount', value),
          }),
          h(RangeSetting, {
            key: 'cellWidth', name: 'cellWidth', label: t('cellWidth'), hint: t('cellWidthHint'),
            value: draft.cellWidth, min: 6, max: 14, step: 1, unit: ' px',
            disabled, onChange: value => setField('cellWidth', value),
          }),
          h('div', { className: 'dsh-ascii-shark-ocean-setting', key: 'fps' },
            h('div', { className: 'dsh-ascii-shark-ocean-setting-head' },
              h('label', { className: 'dsh-ascii-shark-ocean-setting-label', htmlFor: SETTINGS_ID_PREFIX + 'fps' }, t('fps')),
            ),
            h('select', {
              id: SETTINGS_ID_PREFIX + 'fps',
              className: 'dsh-ascii-shark-ocean-select',
              value: String(draft.fps),
              disabled,
              'aria-describedby': SETTINGS_ID_PREFIX + 'fps-hint',
              onChange: event => setField('fps', Number(event.target.value)),
            }, [60, 30, 15].map(fps => h('option', { key: fps, value: String(fps) }, `${fps} FPS`))),
            h('p', { id: SETTINGS_ID_PREFIX + 'fps-hint', className: 'dsh-ascii-shark-ocean-setting-hint' }, t('fpsHint')),
          ),
          h(RangeSetting, {
            key: 'opacity', name: 'opacity', label: t('opacity'), hint: t('opacityHint'),
            value: draft.opacity, min: 30, max: 100, step: 2, unit: '%',
            disabled, onChange: value => setField('opacity', value),
          }),
          h(RangeSetting, {
            key: 'paperOpacity', name: 'paperOpacity', label: t('paperOpacity'), hint: t('paperOpacityHint'),
            value: draft.paperOpacity, min: 40, max: 98, step: 2, unit: '%',
            disabled, onChange: value => setField('paperOpacity', value),
          }),
        ];

        const dirtyOrSaved = message === 'saved' ? t('saved')
          : message === 'saveFailed' ? t('saveFailed')
          : message === 'resetStaged' ? t('resetStaged')
          : dirty ? t('dirty') : t('clean');

        return h('section', { className: 'dsh-ascii-shark-ocean-settings', 'data-dsh-ascii-shark-ocean-settings': '' },
          style,
          header,
          !canEdit && h('p', { className: 'dsh-ascii-shark-ocean-status', role: 'status' }, t('readOnly')),
          h(SyncSettingsCard, { configForm, t, snapshot }),
          h('h3', { className: 'dsh-ascii-shark-ocean-section-title' }, t('sceneTitle')),
          h('div', { className: 'dsh-ascii-shark-ocean-settings-card' }, rows),
          h('div', { className: 'dsh-ascii-shark-ocean-actions' },
            h('button', {
              type: 'button', className: 'dsh-ascii-shark-ocean-button', 'data-primary': '',
              disabled: disabled || !dirty, onClick: save,
            }, saving ? t('saving') : t('save')),
            h('button', {
              type: 'button', className: 'dsh-ascii-shark-ocean-button',
              disabled: saving || !dirty,
              onClick: () => { setDraft(accepted); setMessage(null); setResetOnSave(false); },
            }, t('discard')),
            h('button', {
              type: 'button', className: 'dsh-ascii-shark-ocean-button',
              disabled: disabled || JSON.stringify(draft) === JSON.stringify(normalizeAppearanceConfig(DEFAULT_CONFIG)),
              onClick: () => {
                setDraft(normalizeAppearanceConfig(DEFAULT_CONFIG));
                setMessage('resetStaged');
                setResetOnSave(true);
              },
            }, t('reset')),
          ),
          h('p', {
            className: 'dsh-ascii-shark-ocean-status',
            'data-error': message === 'saveFailed' ? '' : undefined,
            role: 'status',
          }, dirtyOrSaved),
        );
      };
    }

    function apply(ctx) {
      const t = ctx.locale.bind(LOCALE_NS);
      ctx.effect(
        () => ctx.locale.register(LOCALE_NS, { en: LOCALE_TEXT.en, zh: LOCALE_TEXT.zh }),
        'dsh-ascii-shark-ocean: settings copy',
      );

      const configForm = ctx.configForms.get(CONFIG_NS);


      const SharkBackdrop = makeBackdrop(configForm);
      const SharkSettings = makeSettingsSection(configForm, t);

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'ascii-shark-ocean-backdrop',
        order: -100,
      }, SharkBackdrop));

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: CONFIG_NS,
        order: 80,
        locale: LOCALE_NS,
        module: 'dsh-ascii-shark-ocean',
        label: () => t('title'),
      }, SharkSettings));
    }

    return { inject: ['slots', 'theme', 'configForms', 'locale'], apply };
  },
});
