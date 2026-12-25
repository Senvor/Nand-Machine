<div align="center">

# Nand Machine

**A computer made of nothing but NAND gates.**

<img src="images/icon.svg" alt="Nand Machine logo" width="96" />

A 16-bit computer simulated from 3,621 NAND gates and 124 flip-flops, shown as a 3D dev board in your browser. It plays Snake, draws fractals, burns fire and runs Conway's Life.

**[Website](https://nandmachine.senvor.dev/)**

<a href="https://nandmachine.senvor.dev/"><img src="images/preview.jpg" alt="The board running the fractal program" width="800" /></a>

</div>

---

## What is it?

Nand Machine is a 16-bit computer where every bit of logic is built from NAND gates: 3,621 of them, plus 124 flip-flops. It sits on a 3D dev board in your browser that you can spin, zoom into until single gates fill the screen, slow down, and break. It comes with four programs: Snake, fractals, fire and Conway's Life.

## Why I Built It

I always wondered how a computer actually works under all the layers, and I kept hearing that you can build the whole thing out of just one gate. So I tried it.

I didn't want it to be just a diagram either. I wanted something you can see and poke at, so it became a 3D board you can zoom into until single gates fill the screen, slow down, and break on purpose.

## Features

- **Play:** pick a program with the four glowing keys, then steer with the joystick, by swiping the screen, or with your arrow keys. Auto hands the snake back to the autopilot.
- **Fry:** the red button breaks a random gate, choosing one that changes what the program does when it can find one. Repair puts it right.
- **Chip:** pinch or scroll to dive in, drag to turn, and tap a gate to see its inputs and output or to jam it.
- **Slow motion:** pull the clock down, or pause and step, to watch signals travel through the gates one instruction at a time.
- **Code:** edit any program, or write your own, and run it on the chip.

## Getting Started

Serve the folder, then open http://localhost:8000:

```sh
python3 -m http.server
```

There is nothing to build. Opening `index.html` straight from disk works too, but it runs slower because browsers block the background worker there. The page loads three.js and one font from a CDN, so it needs an internet connection.

## How it works

Every piece of logic in `cpu.js` is made by one function, `nand(a, b)`. The adder, shifter, multiplier, registers and decoder are built up from it, then sorted by depth and evaluated once per instruction. A signal passes through up to 132 gates in a row.

Two parts are not made of gates. Program memory and RAM are ordinary arrays, and each flip-flop is simulated as one unit.

| Block | NAND gates |
| --- | ---: |
| Multiplier | 1,292 |
| Register read | 695 |
| Register write | 398 |
| Result bus | 341 |
| Shifter | 295 |
| Adder | 208 |
| Program counter | 134 |
| Logic | 128 |
| Branch | 69 |
| Decoder | 61 |

The computer runs in a web worker, so the 3D view stays smooth while it works.

## Instructions

There are seven 16-bit registers, `r1` to `r7`. `r0` is always zero. The last value in a maths instruction can be a register or a number.

| Instruction | What it does |
| --- | --- |
| `li r1, 5` | Put a number in a register |
| `mov r1, r2` | Copy a register |
| `add` `sub` `mul` `and` `or` `xor` | `add r1, r2, r3` |
| `shl` `shr` `sar` | Shift left, shift right, shift right keeping the sign |
| `ld r1, [r2+8]` | Read memory |
| `st r1, [r2+8]` | Write memory |
| `beq` `bne` `blt` | Jump if equal, different or less: `blt r1, r2, loop` |
| `jmp` `call` `ret` `jr` | Jump, call a routine, return, jump to a register |
| `.data 0x300 1 2 3` | Fill memory before the program starts |

Put several instructions on one line with `|`, and start a comment with `;`.

| Address | What is there |
| --- | --- |
| `0x8000` to `0x8FFF` | The 64 by 64 screen, one RGB565 word per pixel |
| `0xFFF0` | Last key: 1 up, 2 right, 3 down, 4 left. Write 0 to take the next one |
| `0xFFF1` | A new random number on every read |
| `0xFFF2` | Timer, 60 ticks a second |
| `0xFFF3` | Speaker pitch in hertz, 0 for silence |

This one fills the screen with a pattern made by the multiplier:

```asm
start: li r1, 0
loop:  mul r2, r1, r1
       st r2, [r1+0x8000]
       add r1, r1, 1
       and r1, r1, 4095
       jmp loop
```

## Tech Stack

- **three.js** for the 3D board and chip
- **Plain JavaScript** for the gates, the assembler and the engine, in a **web worker**
- **HTML and CSS**, no framework and no build step
- Hosted on **GitHub Pages**

## Project Structure

```
Nand-Machine/
├── index.html      # The page and its layout
├── style.css       # All the styles
├── script.js       # The 3D scene and the controls
├── cpu.js          # The gates, the assembler, the four programs and the engine
├── images/         # Logo, link preview and README picture
└── CNAME           # Custom domain (nandmachine.senvor.dev)
```

## What I Learned

- How every other gate, an adder and a whole ALU can be built from just NAND
- How flip-flops hold a bit, and how registers come out of them
- Sorting gates by depth so the whole chip can be worked out once per instruction
- Writing programs like Snake, fractals, fire and Life for my own CPU
- Keeping thousands of gates running smoothly in Three.js

## License

[MIT](LICENSE)
