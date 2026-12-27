<div align="center">

# Nand Machine

**A computer made of nothing but NAND gates.**

<img src="images/icon.svg" alt="Nand Machine logo" width="96" />

What happens when you build a whole computer out of one tiny gate? It plays Snake, it turns out.

**[Website](https://nandmachine.senvor.dev/)**

<a href="https://nandmachine.senvor.dev/"><img src="images/preview.jpg" alt="The board running the fractal program" width="800" /></a>

</div>

---

## What is it?

Nand Machine is a 16-bit computer where every bit of logic is built from NAND gates: 3,621 of them, plus 124 flip-flops. It runs in your browser on a 3D Dev Board.

You can spin the board, zoom in until single gates fill the screen, slow it down, and even break it. It comes with four programs: Snake, fractals, fire and Conway's Life. You can also write your own Programs and run them on the Chip.

## Why I Built It

I always wondered how a computer actually works under all the layers, and I kept hearing that you can build the whole thing out of just one gate. So I tried it.

I didn't want it to be just a diagram either. I wanted something you can see and poke at, so it became a 3D board you can zoom into until single gates fill the screen, slow down, and break on purpose.

## Features

- **Play**: pick a program with the four glowing keys, then steer it. Auto hands the snake back to the autopilot.
- **Fry**: the red button breaks a random gate, and it picks one that changes what the program does when it can find one. Repair puts it right.
- **Chip**: dive into the chip and tap a gate to see its inputs and output, or to jam it.
- **Slow motion**: pull the clock down, or pause and step, to watch signals travel through the gates one instruction at a time.
- **Code**: edit any program, or write your own, and run it on the chip.

## Controls

- **Four glowing keys** - pick a program
- **Joystick, swipe, arrow keys or WASD** - steer
- **Red button** - fry a random gate, **Repair** fixes it
- **Pinch or scroll** - zoom into the chip
- **Drag** - turn the board
- **Tap a gate** - see its inputs and output, or jam it
- **Esc** - back to Play

## How it works

Every piece of logic in `cpu.js` is made by one function, `nand(a, b)`. The adder, shifter, multiplier, registers and decoder are built up from it, then sorted by depth and worked out once per instruction. A signal passes through up to 132 gates in a row.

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

## Getting Started

### Dependencies

- A modern browser with WebGL 2 (Chrome, Firefox, Edge or Safari)
- An internet connection, because the page loads [three.js](https://threejs.org/) (0.149.0) and one font from a CDN
- Optional: Python, or any other local server

### Installing

```
git clone https://github.com/Senvor/Nand-Machine.git
cd Nand-Machine
```

There's nothing to build and no packages.

### Running it

- The quickest way is the live site at https://nandmachine.senvor.dev/
- To run it locally, serve the folder:

```sh
python3 -m http.server
```

Then open http://localhost:8000

Opening `index.html` straight from disk works too, but it runs slower because browsers block the background worker there.

## Help

- Seeing a flat version instead of the 3D board? Your browser has WebGL 2 turned off, or three.js didn't load. Reload, or try another browser.
- Slow when opened from disk? Serve the folder with the command above so the worker can run.
- Program acting weird? You (or the red button) probably fried a gate. Press **Repair**.

## Tech Stack

- **three.js** - the 3D board and chip
- **JavaScript** - the gates, the assembler and the engine, running in a **web worker**
- **HTML + CSS** - the page, no framework and no build step
- **GitHub Pages** - hosting

## Project Structure

```
Nand-Machine/
├── index.html      # The page and its layout
├── style.css       # All the styles
├── script.js       # The 3D scene and the controls
├── cpu.js          # The gates, the assembler, the four programs and the engine
├── images/         # Logo, link preview and README picture
├── CNAME           # Custom domain (nandmachine.senvor.dev)
└── LICENSE
```

## What I Learned

- How every other gate, an adder and a whole ALU can be built from just NAND
- How flip-flops hold a bit, and how registers come out of them
- Sorting gates by depth so the whole chip can be worked out once per instruction
- Writing programs like Snake, fractals, fire and Life for my own CPU
- Keeping thousands of gates running smoothly in Three.js

## AI Usage

<!-- TODO: one or two lines on how you used AI here -->

## License

This project is licensed under the [MIT License](LICENSE). You're free to use, modify, and share it, as long as the original copyright notice is kept.
