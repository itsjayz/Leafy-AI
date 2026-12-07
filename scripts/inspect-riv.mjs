// Reports what a .riv file actually contains: artboards, linear animations,
// state machines and their inputs, and view models. Uses the real Rive runtime
// so names come from the asset, never from guesses.
// Usage: node scripts/inspect-riv.mjs path/to/file.riv
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import RiveFactory from '@rive-app/canvas-advanced';

const require = createRequire(import.meta.url);

// Node has no DOM image decoder. Embedded images are irrelevant to the
// structure we report, so count them and skip decoding.
let embeddedImages = 0;
globalThis.Image = class {
  width = 1;
  height = 1;
  set src(_v) {
    embeddedImages++;
    setTimeout(() => {
      try {
        this.onload?.();
      } catch {
        /* renderer hooks are unavailable in Node; ignore */
      }
    }, 0);
  }
};
URL.createObjectURL = () => 'blob:stub';
const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/inspect-riv.mjs <file.riv>');
  process.exit(1);
}

const wasmPath = require.resolve('@rive-app/canvas-advanced/rive.wasm');
const rive = await RiveFactory({ wasmBinary: readFileSync(wasmPath) });
const riv = await rive.load(new Uint8Array(readFileSync(file)), undefined, false);

const LOOP = ['oneShot', 'loop', 'pingPong'];
const INPUT = { 56: 'number', 59: 'boolean', 58: 'trigger' };

await new Promise((r) => setTimeout(r, 0));
console.log(`Embedded images: ${embeddedImages}`);
console.log(`Artboards: ${riv.artboardCount()}`);
for (let a = 0; a < riv.artboardCount(); a++) {
  const ab = riv.artboardByIndex(a);
  console.log(`\n[artboard ${a}] "${ab.name}"  ${ab.width} x ${ab.height}`);

  console.log(`  animations: ${ab.animationCount()}`);
  for (let i = 0; i < ab.animationCount(); i++) {
    const anim = ab.animationByIndex(i);
    const inst = new rive.LinearAnimationInstance(anim, ab);
    const dur = inst.duration ?? anim.duration;
    const fps = inst.fps ?? anim.fps;
    console.log(
      `    - "${anim.name}"  ${LOOP[anim.loopValue] ?? anim.loopValue}` +
        (dur != null ? `, ${(fps ? dur / fps : dur).toFixed(2)}${fps ? 's' : ''} @ ${fps}fps` : ''),
    );
    inst.delete();
  }

  console.log(`  state machines: ${ab.stateMachineCount()}`);
  for (let s = 0; s < ab.stateMachineCount(); s++) {
    const sm = ab.stateMachineByIndex(s);
    const smi = new rive.StateMachineInstance(sm, ab);
    console.log(`    - "${sm.name}"  inputs: ${smi.inputCount()}`);
    for (let k = 0; k < smi.inputCount(); k++) {
      const input = smi.input(k);
      console.log(`        * "${input.name}"  (${INPUT[input.type] ?? `type ${input.type}`})`);
    }
    smi.delete();
  }
}

const vmCount = riv.viewModelCount?.() ?? 0;
console.log(`\nView models: ${vmCount}`);
for (let v = 0; v < vmCount; v++) {
  const vm = riv.viewModelByIndex(v);
  const props = vm.getProperties().map((p) => `${p.name}:${p.type}`);
  console.log(`  - "${vm.name}"  ${props.join(', ') || '(no properties)'}`);
}
