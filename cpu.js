// A 16-bit computer described entirely as NAND gates + D flip-flops.
// Memory (ROM/RAM) is an ordinary array; every other bit of logic below is a NAND.
(function (root) {
const gates = [];            // {a,b,mod}
const dffs = [];             // {q,d,mod,name}
let nid = 2;                 // net 0 = constant 0, net 1 = constant 1
let mod = 'decode', tag = '';
const names = {};
const IN = nid; nid += 32;   // instruction word from ROM
const RD = nid; nid += 16;   // data word from RAM
const FIRST_Q = nid;
const nQ = 12 + 7 * 16;
nid += nQ;
let qn = FIRST_Q;
const GB = nid;              // first gate output (before renumbering)

const nand = (a, b) => {
  if (a === 0 || b === 0) return 1;
  if (a === 1 && b === 1) return 0;
  if (a === 1) a = b; if (b === 1) b = a;
  gates.push({ a, b, mod, tag, out: nid });
  return nid++;
};
const not = a => nand(a, a);
const and = (a, b) => not(nand(a, b));
const or = (a, b) => nand(not(a), not(b));
const xor = (a, b) => { const m = nand(a, b); return nand(nand(a, m), nand(b, m)); };
const mux = (s, ns, a, b) => nand(nand(a, ns), nand(b, s));      // s ? b : a
const full = (a, b, c) => {                                       // 9-NAND full adder
  const m = nand(a, b), x = nand(nand(a, m), nand(b, m)), k = nand(x, c);
  return [nand(nand(x, k), nand(c, k)), nand(k, m)];
};
const half = (a, b) => { const m = nand(a, b); return [nand(nand(a, m), nand(b, m)), not(m)]; };
const range = n => [...Array(n).keys()];
const inside = (m, f) => { const o = mod; mod = m; const r = f(); mod = o; return r; };

// ---- instruction fields
const imm = range(16).map(i => IN + i);
const rbS = [16, 17, 18].map(i => IN + i), raS = [19, 20, 21].map(i => IN + i), rdS = [22, 23, 24].map(i => IN + i);
const useImm = IN + 25, opb = [26, 27, 28, 29].map(i => IN + i);

// ---- flip-flops
const pc = range(12).map(i => { dffs.push({ q: qn, d: 0, mod: 'pc', name: 'PC bit ' + i }); return qn++; });
const regs = range(7).map(r => range(16).map(i => { dffs.push({ q: qn, d: 0, mod: 'regs', name: 'r' + (r + 1) + ' bit ' + i }); return qn++; }));
const zero = Array(16).fill(0);

// ---- decoder
const D = inside('decode', () => {
  tag = 'opcode decode';
  const n = opb.map(not), lo = range(4).map(i => and(i & 1 ? opb[0] : n[0], i & 2 ? opb[1] : n[1]));
  const hi = range(4).map(i => and(i & 1 ? opb[2] : n[2], i & 2 ? opb[3] : n[3]));
  return range(16).map(i => and(lo[i & 3], hi[i >> 2]));
});
const [ADD, SUB, AND, OR, XOR, SHL, SHR, SAR, MUL, LD, ST, BEQ, BNE, BLT, JAL, JR] = D;

// ---- register read ports
const port = (sel, name) => inside('read', () => {
  const ns = sel.map(not), all = [zero, ...regs];
  return range(16).map(i => {
    tag = 'read ' + name + ', bit ' + i;
    let l = all.map(r => r[i]);
    for (let k = 0; k < 3; k++) l = range(l.length / 2).map(j => mux(sel[k], ns[k], l[2 * j], l[2 * j + 1]));
    return l[0];
  });
});
const A = port(raS, 'port A'), Bv = port(rbS, 'port B');
const B = inside('read', () => { tag = 'number or register select'; const n = not(useImm); return range(16).map(i => mux(useImm, n, Bv[i], imm[i])); });

// ---- adder / subtractor
const sub = inside('decode', () => { tag = 'subtract control'; return or(or(SUB, BLT), or(BEQ, BNE)); });
const sum = inside('add', () => {
  let c = sub; return range(16).map(i => { tag = 'adder bit ' + i; const [s, k] = full(A[i], xor(B[i], sub), c); c = k; return s; });
});
// ---- logic
const L = inside('logic', () => range(16).map(i => {
  tag = 'logic bit ' + i;
  const m = nand(A[i], B[i]);
  return { and: not(m), or: or(A[i], B[i]), xor: nand(nand(A[i], m), nand(B[i], m)) };
}));
// ---- barrel shifter (left shift = reverse, shift right, reverse)
const sh = inside('shift', () => {
  tag = 'shifter fill bit'; const nl = not(SHL), fill = and(SAR, A[15]);
  let v = range(16).map(i => { tag = 'shifter input ' + i; return mux(SHL, nl, A[i], A[15 - i]); });
  for (let k = 0; k < 4; k++) {
    const s = B[k], ns = not(s);
    v = range(16).map(i => { tag = 'shift by ' + (1 << k) + ', bit ' + i; return mux(s, ns, v[i], i + (1 << k) < 16 ? v[i + (1 << k)] : fill); });
  }
  return range(16).map(i => { tag = 'shifter output ' + i; return mux(SHL, nl, v[i], v[15 - i]); });
});
// ---- 16x16 array multiplier
const mul = inside('mul', () => {
  let acc = range(16).map(i => { tag = 'partial product 0,' + i; return and(A[i], B[0]); });
  for (let j = 1; j < 16; j++) {
    let c = 0;
    for (let i = j; i < 16; i++) {
      tag = 'multiplier row ' + j + ', bit ' + i;
      const p = and(A[i - j], B[j]);
      if (i === j) { const [s, k] = half(acc[i], p); acc[i] = s; c = k; }
      else { const [s, k] = full(acc[i], p, c); acc[i] = s; c = k; }
    }
  }
  return acc;
});
// ---- branches and next PC
const taken = inside('branch', () => {
  tag = 'zero detect'; let t = L.map(l => l.xor);
  while (t.length > 1) t = range(t.length / 2).map(i => or(t[2 * i], t[2 * i + 1]));
  const ne = t[0], eq = not(ne);
  tag = 'signed less-than'; const d = xor(A[15], B[15]), lt = mux(d, not(d), sum[15], A[15]);
  tag = 'branch taken'; return or(or(and(BEQ, eq), and(BNE, ne)), or(and(BLT, lt), JAL));
});
const inc = inside('pc', () => { let c = 1; return pc.map((q, i) => { tag = 'PC increment ' + i; const [s, k] = half(q, c); c = k; return s; }); });
inside('pc', () => {
  const nt = not(taken), nj = not(JR);
  pc.forEach((q, i) => { tag = 'next PC bit ' + i; dffs[i].d = mux(JR, nj, mux(taken, nt, inc[i], imm[i]), A[i]); });
});
// ---- result bus
const res = inside('result', () => {
  tag = 'result select';
  const add = or(ADD, SUB), sft = or(or(SHL, SHR), SAR);
  return range(16).map(i => {
    tag = 'result bit ' + i;
    const n = [nand(sum[i], add), nand(L[i].and, AND), nand(L[i].or, OR), nand(L[i].xor, XOR), nand(sh[i], sft), nand(mul[i], MUL), nand(RD + i, LD), nand(i < 12 ? inc[i] : 0, JAL)];
    return nand(and(and(n[0], n[1]), and(n[2], n[3])), and(and(n[4], n[5]), and(n[6], n[7])));
  });
});
// ---- write back
inside('write', () => {
  tag = 'write enable';
  const we = or(not(opb[3]), or(or(MUL, LD), JAL)), n = rdS.map(not);
  for (let r = 1; r < 8; r++) {
    tag = 'write r' + r;
    const s = and(we, and(and(r & 1 ? rdS[0] : n[0], r & 2 ? rdS[1] : n[1]), r & 4 ? rdS[2] : n[2])), ns = not(s);
    range(16).forEach(i => { tag = 'write r' + r + ' bit ' + i; dffs[12 + (r - 1) * 16 + i].d = mux(s, ns, regs[r - 1][i], res[i]); });
  }
});

// ---- order gates: before memory read / after, then by depth; renumber
const lvl = new Int32Array(nid), ph = new Uint8Array(nid);
let memL = 0;
for (let i = 0; i < 16; i++) ph[RD + i] = 1;
for (const g of gates) if (!(ph[g.a] | ph[g.b])) { lvl[g.out] = 1 + Math.max(lvl[g.a], lvl[g.b]); } else ph[g.out] = 1;
for (const s of sum) memL = Math.max(memL, lvl[s]);
for (let i = 0; i < 16; i++) lvl[RD + i] = memL + 3;
for (const g of gates) if (ph[g.out]) lvl[g.out] = 1 + Math.max(lvl[g.a], lvl[g.b]);
const ord = gates.slice().sort((x, y) => ph[x.out] - ph[y.out] || lvl[x.out] - lvl[y.out] || x.out - y.out);
const map = new Int32Array(nid).map((_, i) => i);
ord.forEach((g, i) => { map[g.out] = GB + i; });
const G = ord.length, A0 = new Uint16Array(G), B0 = new Uint16Array(G);
const info = ord.map((g, i) => { A0[i] = map[g.a]; B0[i] = map[g.b]; return { mod: g.mod, tag: g.tag, level: lvl[g.out] }; });
let split = ord.findIndex(g => ph[g.out]); if (split < 0) split = G;
const netLevel = new Int32Array(nid); for (let i = 0; i < nid; i++) netLevel[map[i]] = lvl[i];
const M = a => a.map(x => map[x]);
const nSum = M(sum), nBv = M(Bv), nST = map[ST], dD0 = new Uint16Array(dffs.map(d => map[d.d]));
const maxLevel = Math.max(...info.map(g => g.level));

// ---- the machine
class Machine {
  constructor() {
    this.n = new Uint8Array(nid); this.a = A0.slice(); this.b = B0.slice(); this.d = dD0.slice();
    this.rom = new Uint32Array(4096); this.ram = new Uint16Array(65536); this.t = new Uint8Array(dffs.length);
    this.rand = Math.random; this.fried = new Map(); this.cycles = 0; this.pc = 0; this.reset();
  }
  load(p) { this.rom.fill(0); this.rom.set(p.words); this.data = p.data; this.reset(); }
  reset() { this.n.fill(0); this.n[1] = 1; this.ram.fill(0); for (const [a, v] of this.data || []) this.ram[a] = v; this.cycles = 0; }
  fry(i, v) { // gate index, or G + flip-flop index; v = 0 or 1, null repairs
    if (v === null) { this.fried.delete(i); if (i < G) { this.a[i] = A0[i]; this.b[i] = B0[i]; } else this.d[i - G] = dD0[i - G]; return; }
    this.fried.set(i, v);
    if (i < G) this.a[i] = this.b[i] = v ? 0 : 1; else this.d[i - G] = v ? 1 : 0;
  }
  repair() { for (const i of [...this.fried.keys()]) this.fry(i, null); }
  run(count) {
    const { n, a, b, d, rom, ram, t } = this, Q = FIRST_Q, nd = d.length;
    while (count-- > 0) {
      for (let i = 0; i < nd; i++) t[i] = n[d[i]];
      for (let i = 0; i < nd; i++) n[Q + i] = t[i];
      let p = 0; for (let i = 0; i < 12; i++) p |= n[Q + i] << i;
      this.pc = p;
      const w = rom[p]; for (let i = 0; i < 32; i++) n[IN + i] = (w >>> i) & 1;
      for (let i = 0; i < split; i++) n[GB + i] = 1 ^ (n[a[i]] & n[b[i]]);
      let ad = 0; for (let i = 0; i < 16; i++) ad |= n[nSum[i]] << i;
      if (n[nST]) { let v = 0; for (let i = 0; i < 16; i++) v |= n[nBv[i]] << i; ram[ad] = v; }
      const r = ad === 0xFFF1 ? (this.rand() * 65536) | 0 : ram[ad];
      for (let i = 0; i < 16; i++) n[RD + i] = (r >> i) & 1;
      for (let i = split; i < G; i++) n[GB + i] = 1 ^ (n[a[i]] & n[b[i]]);
      this.cycles++;
    }
  }
  reg(r) { if (!r) return 0; let v = 0; for (let i = 0; i < 16; i++) v |= this.n[FIRST_Q + 12 + (r - 1) * 16 + i] << i; return v; }
}

// ---- assembler
const OPS = { add: 0, sub: 1, and: 2, or: 3, xor: 4, shl: 5, shr: 6, sar: 7, mul: 8, ld: 9, st: 10, beq: 11, bne: 12, blt: 13, jal: 14, jr: 15 };
function assemble(src) {
  const sym = {}, code = [], data = [];
  src.split('\n').forEach((raw, ln) => {
    for (let s of raw.replace(/;.*/, '').split('|')) {
      s = s.trim(); let m;
      if (!s) continue;
      if ((m = s.match(/^(\w+)\s*=\s*(\w+)$/))) { sym[m[1]] = Number(m[2]); continue; }
      while ((m = s.match(/^(\w+):\s*/))) { sym[m[1]] = code.length; s = s.slice(m[0].length); }
      if (!s) continue;
      const [op, ...rest] = s.split(/[\s,]+/);
      if (op === '.data') { rest.slice(1).forEach((v, i) => data.push([Number(rest[0]) + i, Number(v)])); continue; }
      code.push({ op: op.toLowerCase(), x: rest.filter(Boolean), ln: ln + 1 });
    }
  });
  const bad = (c, m) => { throw new Error('Line ' + c.ln + ': ' + m); };
  const words = code.map(c => {
    const isR = t => /^r[0-7]$/.test(t || ''), R = t => isR(t) ? +t[1] : bad(c, 'expected a register r0 to r7, got "' + (t || 'nothing') + '"');
    const V = t => { if (t === undefined) bad(c, 'missing value'); return t.split('+').reduce((s, p) => { const v = p in sym ? sym[p] : Number(p); if (Number.isNaN(v) || p === '') bad(c, 'unknown name "' + p + '"'); return s + v; }, 0) & 0xFFFF; };
    const E = (op, rd, ra, rb, im, v) => ((op << 26) | (im << 25) | (rd << 22) | (ra << 19) | (rb << 16) | v) >>> 0;
    const mem = t => { const m = (t || '').match(/^\[(.+)\]$/); if (!m) bad(c, 'expected a memory address like [r1+4]'); const p = m[1].split('+'); return isR(p[0]) ? [+p[0][1], p.length > 1 ? V(p.slice(1).join('+')) : 0] : [0, V(m[1])]; };
    const x = c.x;
    switch (c.op) {
      case 'nop': return 0;
      case 'li': return E(0, R(x[0]), 0, 0, 1, V(x[1]));
      case 'mov': return E(0, R(x[0]), R(x[1]), 0, 0, 0);
      case 'jmp': return E(14, 0, 0, 0, 0, V(x[0]));
      case 'call': return E(14, 7, 0, 0, 0, V(x[0]));
      case 'ret': return E(15, 0, 7, 0, 0, 0);
      case 'jr': return E(15, 0, R(x[0]), 0, 0, 0);
      case 'ld': { const [r, v] = mem(x[1]); return E(9, R(x[0]), r, 0, 1, v); }
      case 'st': { const [r, v] = mem(x[1]); return E(10, 0, r, R(x[0]), 1, v); }
      case 'beq': case 'bne': case 'blt': return E(OPS[c.op], 0, R(x[0]), R(x[1]), 0, V(x[2]));
    }
    if (!(c.op in OPS) || OPS[c.op] > 8) bad(c, 'unknown instruction "' + c.op + '"');
    return isR(x[2]) ? E(OPS[c.op], R(x[0]), R(x[1]), R(x[2]), 0, 0) : E(OPS[c.op], R(x[0]), R(x[1]), 0, 1, V(x[2]));
  });
  if (words.length > 4096) throw new Error('Program is longer than 4096 instructions');
  return { words, data, lines: code.map(c => c.ln) };
}

const HEAD = `FB = 0x8000    ; 64x64 screen, one RGB565 word per pixel
KEY = 0xFFF0   ; 1 up, 2 right, 3 down, 4 left
RND = 0xFFF1 | TICK = 0xFFF2 | SND = 0xFFF3
`;
const programs = {
snake: HEAD + `BODY = 0x100 | GRID = 0x200
HEAD = 16 | TAIL = 17 | DIR = 18 | POS = 19 | FOOD = 21 | SCORE = 22 | T = 23 | ATE = 24
BG = 0x1043

start: li r1, 0 | li r2, 4096 | li r3, BG
clr:   st r3, [r1+FB] | add r1, r1, 1 | bne r1, r2, clr
       li r1, 0 | li r2, 256
clg:   st r0, [r1+GRID] | add r1, r1, 1 | bne r1, r2, clg
       li r6, 0
body:  add r1, r6, 0x84 | st r1, [r6+BODY] | st r1, [POS]
       li r3, 1 | st r3, [r1+GRID]
       li r2, 0x07E0 | call plot
       add r6, r6, 1 | li r3, 4 | bne r6, r3, body
       li r1, 3 | st r1, [HEAD] | st r0, [TAIL] | st r0, [SCORE]
       li r1, 1 | st r1, [DIR] | st r0, [KEY]
       call food

loop:  ld r1, [TICK] | st r1, [T]
wait:  ld r2, [TICK] | ld r1, [T] | sub r2, r2, r1 | li r1, 6 | blt r2, r1, wait
       ld r1, [KEY] | beq r1, r0, go | st r0, [KEY]   ; take the key, make room for the next
       sub r1, r1, 1 | ld r2, [DIR]
       xor r3, r1, r2 | li r4, 2 | beq r3, r4, go   ; no U-turns
       st r1, [DIR]
go:    ld r1, [POS] | ld r2, [DIR]
       and r3, r1, 15 | shr r4, r1, 4
       beq r2, r0, up
       li r5, 1 | beq r2, r5, right
       li r5, 2 | beq r2, r5, down
       sub r3, r3, 1 | jmp moved
up:    sub r4, r4, 1 | jmp moved
right: add r3, r3, 1 | jmp moved
down:  add r4, r4, 1
moved: and r3, r3, 15 | and r4, r4, 15 | shl r4, r4, 4
       or r1, r3, r4 | st r1, [POS]
       ld r3, [r1+GRID] | li r4, 1 | bne r3, r4, free
       ld r5, [TAIL] | ld r5, [r5+BODY] | bne r5, r1, dead   ; the tail is just leaving this cell
       li r3, 0
free:  st r3, [ATE] | st r4, [r1+GRID]
       ld r5, [HEAD] | add r5, r5, 1 | and r5, r5, 255 | st r5, [HEAD]
       st r1, [r5+BODY]
       and r2, r5, 31 | shl r2, r2, 11 | or r2, r2, 0x07E0   ; colour cycles
       call plot
       ld r3, [ATE] | bne r3, r0, eat
       st r0, [SND]
       ld r5, [TAIL] | ld r1, [r5+BODY]
       add r5, r5, 1 | and r5, r5, 255 | st r5, [TAIL]
       ld r2, [POS] | beq r1, r2, loop
       st r0, [r1+GRID] | li r2, BG | call plot
       jmp loop
eat:   ld r1, [SCORE] | add r1, r1, 1 | st r1, [SCORE]
       mul r2, r1, 40 | add r2, r2, 440 | st r2, [SND]
       call food | jmp loop

dead:  li r1, 110 | st r1, [SND]
       li r1, 0 | li r2, 4096
boom:  mul r3, r1, r1 | st r3, [r1+FB] | add r1, r1, 1 | bne r1, r2, boom
       st r0, [SND] | jmp start

food:  ld r1, [RND] | and r1, r1, 255
       ld r3, [r1+GRID] | bne r3, r0, food
       li r3, 2 | st r3, [r1+GRID] | st r1, [FOOD]
       li r2, 0xF9E7
plot:  shr r3, r1, 4 | shl r3, r3, 8          ; cell r1, colour r2
       and r4, r1, 15 | shl r4, r4, 2 | add r3, r3, r4
       st r2, [r3+FB] | st r2, [r3+FB+1] | st r2, [r3+FB+2]
       st r2, [r3+FB+64] | st r2, [r3+FB+65] | st r2, [r3+FB+66]
       st r2, [r3+FB+128] | st r2, [r3+FB+129] | st r2, [r3+FB+130]
       ret
`,
mandelbrot: HEAD + `CX = 16 | CY = 17 | P = 18 | K = 19 | PAL = 0x300 | JX = 0x340 | JY = 0x350
.data 0x300 0x0000 0xFFB8 0xFF76 0xFF35 0xFEF3 0xFEB1 0xFE50 0xFE0E 0xFDCC 0xFD8A 0xFD49 0xFD07 0xFCA5 0xFC45 0xF3E6 0xF387 0xEB08 0xEAA9 0xE22A 0xE1AC 0xD18D 0xC94E 0xB92F 0xA910 0x98F1 0x80D0 0x60B0 0x408F 0x1847
.data 0x340 0 -51 -26 -45     ; Julia constants, 6 fraction bits
.data 0x350 0 10 38 -25
start: st r0, [K]
draw:  st r0, [P]
pixel: ld r1, [P] | and r3, r1, 63 | mul r3, r3, 3 | sub r3, r3, 96
       shr r4, r1, 6 | mul r4, r4, 3 | sub r4, r4, 95
       ld r5, [K] | bne r5, r0, julia
       sub r3, r3, 44 | st r3, [CX] | st r4, [CY] | jmp begin
julia: ld r6, [r5+JX] | st r6, [CX] | ld r6, [r5+JY] | st r6, [CY]
begin: li r7, 28
iter:  mul r5, r3, r3 | mul r6, r4, r4
       add r1, r5, r6 | shr r1, r1, 14 | bne r1, r0, out     ; escaped?
       mul r4, r3, r4 | sar r4, r4, 5
       ld r1, [CY] | add r4, r4, r1
       sub r5, r5, r6 | sar r5, r5, 6
       ld r1, [CX] | add r3, r5, r1
       add r1, r3, 128 | shr r1, r1, 8 | bne r1, r0, out
       add r1, r4, 128 | shr r1, r1, 8 | bne r1, r0, out
       sub r7, r7, 1 | bne r7, r0, iter
out:   ld r2, [r7+PAL] | ld r1, [P] | st r2, [r1+FB]
       add r1, r1, 1 | st r1, [P] | li r2, 4096 | bne r1, r2, pixel
       ld r3, [TICK]
hold:  ld r2, [TICK] | sub r2, r2, r3 | li r1, 200 | blt r2, r1, hold
       ld r5, [K] | add r5, r5, 1 | and r5, r5, 3 | st r5, [K]
       jmp draw
`,
fire: HEAD + `HEAT = 0x400 | PAL = 0x300
.data 0x300 0x0000 0x0800 0x2000 0x3800 0x5000 0x7000 0x90A0 0xB140 0xC9E0 0xDAA0 0xE380 0xEC60 0xF545 0xFE0B 0xFF14 0xFFFF
start: li r1, 0                          ; light the bottom row
seed:  ld r2, [RND] | and r2, r2, 3 | li r3, 15 | sub r3, r3, r2
       st r3, [r1+HEAT+992] | add r1, r1, 1 | li r2, 32 | bne r1, r2, seed
       li r1, 32
cell:  ld r2, [r1+HEAT] | ld r3, [RND]
       and r4, r3, 1 | shr r5, r3, 4 | and r5, r5, 1
       and r5, r5, r4 | sub r2, r2, r5             ; cool
       blt r2, r0, cold | jmp warm
cold:  li r2, 0
warm:  shr r5, r3, 8 | and r5, r5, 1 | sub r4, r1, r5   ; drift
       st r2, [r4+HEAT-32]
       ld r3, [r2+PAL]
       shr r5, r1, 5 | shl r5, r5, 7 | and r4, r1, 31 | shl r4, r4, 1 | add r5, r5, r4
       st r3, [r5+FB] | st r3, [r5+FB+1] | st r3, [r5+FB+64] | st r3, [r5+FB+65]
       add r1, r1, 1 | li r2, 1024 | bne r1, r2, cell
       jmp start
`,
life: HEAD + `A = 0x400 | B = 0x900
start: li r1, 0 | li r2, 1024
seed:  ld r3, [RND] | and r3, r3, 1 | st r3, [r1+A] | add r1, r1, 1 | bne r1, r2, seed
       li r7, 150
gen:   li r1, 0
cell:  ld r2, [r1+A-33] | ld r3, [r1+A-32] | add r2, r2, r3
       ld r3, [r1+A-31] | add r2, r2, r3 | ld r3, [r1+A-1] | add r2, r2, r3
       ld r3, [r1+A+1] | add r2, r2, r3 | ld r3, [r1+A+31] | add r2, r2, r3
       ld r3, [r1+A+32] | add r2, r2, r3 | ld r3, [r1+A+33] | add r2, r2, r3
       ld r4, [r1+A] | or r2, r2, r4 | li r3, 3 | li r6, 0 | li r4, 0x0864
       bne r2, r3, put
       li r6, 1 | mul r4, r7, 0x0421 | or r4, r4, 0x07F0
put:   st r6, [r1+B]
       shr r5, r1, 5 | shl r5, r5, 7 | and r3, r1, 31 | shl r3, r3, 1 | add r5, r5, r3
       st r4, [r5+FB] | st r4, [r5+FB+1] | st r4, [r5+FB+64] | st r4, [r5+FB+65]
       add r1, r1, 1 | li r2, 1024 | bne r1, r2, cell
       li r1, 0
copy:  ld r3, [r1+B] | st r3, [r1+A] | add r1, r1, 1 | bne r1, r2, copy
       sub r7, r7, 1 | bne r7, r0, gen
       jmp start
`
};
for (const k in programs) programs[k] = programs[k].replace(/HEAT-32/g, 'HEAT+0xFFE0').replace(/A-(\d+)/g, (_, d) => 'A+' + (65536 - d));

// ---- the engine: clock speed, autopilot, faults. Runs in a worker, or on the page if workers are blocked.
const KEY = 0xFFF0, TICK = 0xFFF2, SND = 0xFFF3, FB = 0x8000;
function createEngine(out) {
  const m = new Machine(), w = new Machine(), prev = new Uint8Array(nid);
  let hz = 0, paused = false, auto = true, snake = false, queue = [], keyAt = 0, acc = 0, last = 0, step = 0, stepped = false, rate = 0, rc = 0, rt = 0, lines = [];
  const restart = () => { m.reset(); queue = []; stepped = false; };
  const one = () => { prev.set(m.n); m.run(1); step++; stepped = true; };

  // Snake autopilot: nearest food, but never into a pocket it cannot get out of.
  const bot = () => {
    const r = m.ram, p = r[19] & 255, d = r[18], f = r[21] & 255;
    const mv = (c, q) => { let x = c & 15, y = c >> 4; if (q === 0) y--; else if (q === 1) x++; else if (q === 2) y++; else x--; return (x & 15) | (y & 15) << 4; };
    const wrap = v => Math.min(v & 15, -v & 15), dist = (a, b) => wrap((a & 15) - (b & 15)) + wrap((a >> 4) - (b >> 4));
    let best = -1, bs = 1e9;
    for (let q = 0; q < 4; q++) {
      if ((q ^ d) === 2) continue;
      const c = mv(p, q); if (r[0x200 + c] === 1) continue;
      const need = Math.min(r[22], 240) + 12, seen = new Set([c]), st = [c];
      while (st.length && seen.size < need) { const u = st.pop(); for (let z = 0; z < 4; z++) { const v = mv(u, z); if (r[0x200 + v] !== 1 && !seen.has(v)) { seen.add(v); st.push(v); } } }
      const s = dist(c, f) + (seen.size < need - 4 ? 1000 - seen.size : 0) + (q === d ? 0 : .3);
      if (s < bs) { bs = s; best = q; }
    }
    if (best >= 0) r[KEY] = best + 1;
  };

  // Try a fault on a copy of the running machine: does it change the picture, and does the picture keep moving?
  const trial = (id, v) => {
    let seed = 7; w.rand = () => (seed = (seed * 75 + 74) % 65537) / 65537;
    w.n.set(m.n); w.ram.set(m.ram); w.rom = m.rom; w.a.set(m.a); w.b.set(m.b); w.d.set(m.d);
    if (id >= 0) { if (id < G) w.a[id] = w.b[id] = v ? 0 : 1; else w.d[id - G] = v ? 1 : 0; }
    const go = k => { while (k--) { w.ram[TICK]++; w.run(260); } return w.ram.slice(FB, FB + 4096); };
    const a = go(7), b = go(7); let live = 0;
    for (let i = 0; i < 4096; i++) if (a[i] !== b[i]) live++;
    return { b, live };
  };
  const fryRandom = () => {
    const ref = trial(-1); let pick = null;
    for (let k = 0; k < 5; k++) {
      let id; do id = Math.random() * (G + dffs.length) | 0; while (m.fried.has(id) || (id < G && info[id].mod === 'mul' && Math.random() < .8));
      const v = Math.random() < .5 ? 0 : 1;
      const t = trial(id, v); let diff = 0; for (let i = 0; i < 4096; i++) if (t.b[i] !== ref.b[i]) diff++;
      const s = (diff > 2 ? 2 : 0) + (t.live ? 1 : 0); if (!pick || s > pick.s) pick = { id, v, s };
      if (s === 3) break;
    }
    if (pick) { m.fry(pick.id, pick.v); out({ t: 'fried', id: pick.id, v: pick.v, random: true }); }
  };

  return {
    handle(o) {
      switch (o.t) {
        case 'load': try { const p = assemble(o.src); m.load(p); lines = p.lines; queue = []; stepped = false;
          snake = /DIR = 18 \| POS = 19 \| FOOD = 21/.test(o.src) && /GRID = 0x200/.test(o.src); // edited copies of Snake keep their autopilot
          out({ t: 'loaded', name: o.name, count: p.words.length, lines, snake }); } catch (e) { out({ t: 'err', msg: e.message }); } break;
        case 'hz': hz = o.hz; acc = 0; stepped = false; if (hz && hz < 20 && !paused) one(); break;
        case 'pause': paused = o.on; acc = 0; if (paused) one(); else stepped = false; break;
        case 'step': one(); break;
        case 'key': if (snake && auto) { auto = false; m.ram[KEY] = 0; } if (queue[queue.length - 1] !== o.k) queue.push(o.k); if (queue.length > 3) queue.shift(); break;
        case 'auto': auto = o.on; break;
        case 'fry': m.fry(o.id, o.v); if (o.v === null && !m.fried.size) restart(); out({ t: 'fried', id: o.id, v: o.v }); break;
        case 'fryRandom': fryRandom(); break;
        case 'repair': m.repair(); restart(); out({ t: 'repaired' }); break; // broken gates leave junk in memory, so start clean
        case 'reset': restart(); break;
        case 'warm': for (let i = 0; i < 40; i++) { m.ram[TICK] += 7; if (auto && snake) bot(); m.run(700); } break;
        case 'frame': out({ t: 'snap', n: m.n.slice(), p: stepped ? prev.slice() : null, fb: m.ram.slice(FB, FB + 4096), step, pc: m.pc, w: m.rom[m.pc], line: lines[m.pc] || 0, rate, cycles: m.cycles, score: snake ? m.ram[22] : -1, dir: snake ? m.ram[18] : -1, snd: m.ram[SND] }); break;
      }
    },
    run(now, budget) {
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      m.ram[TICK] = now * .06 & 65535;
      if (auto && snake) bot();
      else if (queue.length && (!m.ram[KEY] || now - keyAt > (snake ? 900 : 130))) { m.ram[KEY] = queue.shift(); keyAt = now; }
      const c0 = m.cycles;
      if (!paused) {
        if (!hz) { stepped = false; do m.run(120); while (performance.now() - now < budget); }
        else { acc += dt * hz; const k = Math.floor(acc); if (k) { acc -= k; if (hz < 20) one(); else { stepped = false; m.run(k); } } }
      }
      rc += m.cycles - c0; if (now - rt > 500) { rate = rc / (now - rt) * 1000; rc = 0; rt = now; }
    }
  };
}

root.NAND = { Machine, assemble, programs, G, GB, FIRST_Q, IN, RD, nid, A0, B0, dD0, dffs, info, netLevel, maxLevel, createEngine };
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  const e = createEngine(o => postMessage(o)); let seen = 0;
  onmessage = ev => { if (ev.data.t === 'frame') seen = performance.now(); e.handle(ev.data); };
  const loop = () => { const now = performance.now(), awake = now - seen < 400; if (awake) e.run(now, 8); setTimeout(loop, awake ? 0 : 80); };
  loop();
}
if (typeof module !== 'undefined') module.exports = root.NAND;
})(typeof self !== 'undefined' ? self : globalThis);
