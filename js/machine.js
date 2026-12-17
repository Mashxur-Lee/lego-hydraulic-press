/* The press as a drawing that obeys the project's real numbers.
   Gears, bores and strokes share one scale inside each drawing, and every part moves by the true ratio. */

const PRESS = (() => {
  const reducer = 3; // motor turns per turn of the worm
  const wormTeeth = 36; // worm turns per turn of the 36-tooth gear
  const gear = { big: 36, small: 12, module: 1 }; // Lego gears: 1 mm of diameter per tooth
  const bore = { small: 12, big: 29 }; // mm
  const volume = 5; // ml, the small syringe
  const area = (d) => (Math.PI * d * d) / 4;

  const rBig = (gear.big * gear.module) / 2;
  const rSmall = (gear.small * gear.module) / 2;
  const a1 = area(bore.small);
  const a2 = area(bore.big);
  const hydraulic = a2 / a1;
  const rackPerTurn = (2 * Math.PI * rSmall) / (reducer * wormTeeth); // mm of rack per motor turn

  return {
    reducer,
    wormTeeth,
    gear,
    bore,
    rBig,
    rSmall,
    a1,
    a2,
    hydraulic,
    rackPerTurn,
    stroke1: (volume * 1000) / a1,
    stroke2: (volume * 1000) / a2,
    maxTurns: (volume * 1000) / a1 / rackPerTurn,
    gain: reducer * wormTeeth * (rBig / rSmall) * hydraulic,
  };
})();

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(parent, tag, attrs = {}, text) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  parent.appendChild(el);
  return el;
}

/** outline of a spur gear centred on 0,0 with a tooth pointing along +x */
function gearPath(teeth, module) {
  const r = (teeth * module) / 2;
  const tip = r + module * 0.9;
  const root = r - module * 1.1;
  const step = (2 * Math.PI) / teeth;
  const at = (radius, a) => `${(radius * Math.cos(a)).toFixed(2)} ${(radius * Math.sin(a)).toFixed(2)}`;
  const points = [];
  for (let k = 0; k < teeth; k++) {
    const a = k * step;
    points.push(at(root, a - 0.33 * step), at(tip, a - 0.14 * step), at(tip, a + 0.14 * step), at(root, a + 0.33 * step));
  }
  return `M${points.join("L")}Z`;
}

/* ───────── The whole drive train: motor, reducer, worm, gears, rack, two syringes ───────── */
function drawMachine(host) {
  const S = 3.2; // px per mm
  const id = `m${Math.random().toString(36).slice(2, 7)}`;
  const svg = svgEl(host, "svg", {
    viewBox: "0 0 950 292",
    role: "img",
    "aria-label":
      "Diagram of the press: motor, 3 to 1 reducer, worm, 36-tooth gear, 12-tooth gear, rack, small syringe, tube and large syringe.",
  });
  const defs = svgEl(svg, "defs");

  const cx = 300;
  const cy = 136;
  const r36 = PRESS.rBig * S;
  const r12 = PRESS.rSmall * S;
  const pitch = Math.PI * S; // one tooth along a rack or a worm
  const wormR = 18;
  const wormY = cy - r36 - wormR;
  const dark = "#22313d";
  const steel = "#8fa3b0";

  // motor and reducer, seen from the side: gears are edge-on
  const motorY = wormY + 52;
  svgEl(svg, "rect", { x: 108, y: motorY - 3, width: 46, height: 6, fill: steel });
  svgEl(svg, "rect", { x: 16, y: motorY - 30, width: 96, height: 60, rx: 5, fill: dark });
  svgEl(svg, "rect", { x: 8, y: motorY - 10, width: 10, height: 20, rx: 2, fill: steel });
  svgEl(svg, "text", { x: 64, y: motorY + 7, "text-anchor": "middle", "font-size": 20, style: "fill:#fff" }, "Motor");
  svgEl(svg, "rect", { x: 130, y: wormY - 3, width: 260, height: 6, fill: steel });

  const edgeGear = (x, y, r, teeth, fill, line) => {
    svgEl(svg, "rect", { x, y: y - r, width: 24, height: 2 * r, rx: 2, fill });
    const marks = Array.from({ length: teeth }, () => svgEl(svg, "line", { x1: x, x2: x + 24, stroke: line, "stroke-width": 2 }));
    return (angle) =>
      marks.forEach((m, k) => {
        const a = angle + (k * 2 * Math.PI) / teeth;
        const yy = (y + r * Math.sin(a)).toFixed(2);
        m.setAttribute("y1", yy);
        m.setAttribute("y2", yy);
        m.setAttribute("opacity", Math.cos(a) > 0 ? 1 : 0);
      });
  };
  const turnBig = edgeGear(142, wormY, 39, 24, "var(--stage-reducer)", "#7d0a10");
  const turnSmall = edgeGear(142, motorY, 13, 8, "#e88a8f", "#7d0a10");

  // 36-tooth gear, then the worm that drives it
  const big = svgEl(svg, "g");
  svgEl(big, "path", { d: gearPath(PRESS.gear.big, S), fill: "var(--stage-worm)" });
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 6;
    svgEl(big, "circle", { cx: 37 * Math.cos(a), cy: 37 * Math.sin(a), r: 8.5, fill: "var(--color-bg)" });
  }

  const wormX = cx - 66;
  const wormW = 132;
  const clip = svgEl(defs, "clipPath", { id: `${id}-worm` });
  svgEl(clip, "rect", { x: wormX, y: wormY - wormR - 3, width: wormW, height: 2 * wormR + 6, rx: 2 });
  svgEl(svg, "rect", { x: wormX, y: wormY - wormR + 3, width: wormW, height: 2 * wormR - 6, fill: "#b98f00" });
  const wormClip = svgEl(svg, "g", { "clip-path": `url(#${id}-worm)` });
  const threads = svgEl(wormClip, "g");
  let d = "";
  for (let x = wormX - 2 * pitch; x < wormX + wormW + 2 * pitch; x += pitch) {
    const onGrid = cx + Math.round((x - cx) / pitch) * pitch + pitch / 2;
    d += `M${(onGrid - pitch / 2).toFixed(2)} ${wormY - wormR}L${onGrid.toFixed(2)} ${wormY + wormR}`;
  }
  svgEl(threads, "path", { d, stroke: "var(--stage-worm)", "stroke-width": 5.4, "stroke-linecap": "round" });

  // rack, rod and the small syringe
  const rackY = cy + r12;
  const rodY = rackY + 16;
  const travel = PRESS.stroke1 * S;
  const rackRight = cx + 68;
  const rackLeft = cx - travel - 16;
  const rack = svgEl(svg, "g");
  let teeth = `M${rackLeft} ${rackY + 28}L${rackLeft} ${rackY + S * 1.1}`;
  for (let k = Math.ceil((rackLeft - cx) / pitch); cx + (k + 1) * pitch < rackRight; k++) {
    const gap = cx + k * pitch; // at rest a tooth of the small gear sits in the gap at cx
    teeth += `L${gap + pitch * 0.17} ${rackY + S * 1.1}L${gap + pitch * 0.36} ${rackY - S * 0.9}`;
    teeth += `L${gap + pitch * 0.64} ${rackY - S * 0.9}L${gap + pitch * 0.83} ${rackY + S * 1.1}`;
  }
  svgEl(rack, "path", { d: `${teeth}L${rackRight} ${rackY + S * 1.1}L${rackRight} ${rackY + 28}Z`, fill: "var(--stage-rack)" });

  const small = svgEl(svg, "g");
  svgEl(small, "path", { d: gearPath(PRESS.gear.small, S), fill: "#083f78", stroke: "#dce8ee", "stroke-width": 1.2 });
  svgEl(small, "path", { d: "M-6-2H-2V-6H2V-2H6V2H2V6H-2V2H-6Z", fill: "var(--color-bg)" });

  const b1 = (PRESS.bore.small * S) / 2;
  const barrel1 = 528;
  const piston1 = barrel1 + 20;
  const end1 = piston1 + travel + 10;
  const fluid1 = svgEl(svg, "rect", { y: rodY - b1, height: 2 * b1, fill: "var(--stage-fluid)", opacity: 0.78 });
  const plunger = svgEl(svg, "g");
  svgEl(plunger, "rect", { x: rackRight, y: rodY - 17, width: 6, height: 34, rx: 2, fill: "#fff", stroke: steel, "stroke-width": 1.5 });
  svgEl(plunger, "rect", { x: rackRight + 6, y: rodY - 6, width: piston1 - rackRight - 14, height: 12, fill: "#fff", stroke: steel, "stroke-width": 1.5 });
  svgEl(plunger, "rect", { x: piston1 - 10, y: rodY - b1, width: 10, height: 2 * b1, rx: 2, fill: dark });
  svgEl(svg, "path", {
    d: `M${barrel1} ${rodY - b1 - 12}V${rodY - b1}H${end1}V${rodY - 4}H${end1 + 14}M${barrel1} ${rodY + b1 + 12}V${rodY + b1}H${end1}V${rodY + 4}H${end1 + 14}`,
    fill: "none",
    stroke: "var(--color-accent)",
    "stroke-width": 2.5,
  });

  // tube and the large syringe, standing up
  const bx = 850;
  const b2 = (PRESS.bore.big * S) / 2;
  const floor = 252;
  const lift = PRESS.stroke2 * S;
  const rest = floor - 16;
  const tube = `M${end1 + 12} ${rodY}H${end1 + 42}C${end1 + 78} ${rodY} ${end1 + 40} 276 ${end1 + 84} 276H${bx - 12}Q${bx} 276 ${bx} 264V${floor - 2}`;
  svgEl(svg, "path", { d: tube, fill: "none", stroke: "var(--color-accent)", "stroke-width": 11 });
  svgEl(svg, "path", { d: tube, fill: "none", stroke: "#5fb398", "stroke-width": 6 });
  const fluid2 = svgEl(svg, "rect", { x: bx - b2, width: 2 * b2, fill: "var(--stage-fluid)", opacity: 0.78 });
  const ram = svgEl(svg, "g");
  svgEl(ram, "rect", { x: bx - 11, y: rest - 136, width: 22, height: 128, fill: "#fff", stroke: steel, "stroke-width": 1.5 });
  svgEl(ram, "rect", { x: bx - 52, y: rest - 146, width: 104, height: 11, rx: 2, fill: dark });
  svgEl(ram, "rect", { x: bx - b2, y: rest - 12, width: 2 * b2, height: 12, rx: 2, fill: dark });
  svgEl(ram, "path", { d: `M${bx - 11} ${rest - 154}v-18h-15l26-26l26 26h-15v18Z`, fill: "var(--stage-fluid)" });
  svgEl(svg, "path", {
    d: `M${bx - b2 - 12} 130H${bx - b2}V${floor}H${bx - 5}M${bx + b2 + 12} 130H${bx + b2}V${floor}H${bx + 5}`,
    fill: "none",
    stroke: "var(--color-accent)",
    "stroke-width": 2.5,
  });

  /** show the machine after this many motor turns from rest */
  function set(turns) {
    const t = Math.min(Math.max(turns, 0), PRESS.maxTurns);
    const s = t * PRESS.rackPerTurn * S;
    const wormAngle = (t / PRESS.reducer) * 2 * Math.PI;
    const gearDeg = (-(s / r12) * 180) / Math.PI;
    turnSmall(-t * 2 * Math.PI);
    turnBig(wormAngle);
    threads.setAttribute("transform", `translate(${-(((t / PRESS.reducer) % 1) * pitch).toFixed(3)} 0)`);
    big.setAttribute("transform", `translate(${cx} ${cy}) rotate(${gearDeg.toFixed(3)})`);
    small.setAttribute("transform", `translate(${cx} ${cy}) rotate(${gearDeg.toFixed(3)})`);
    rack.setAttribute("transform", `translate(${s.toFixed(2)} 0)`);
    plunger.setAttribute("transform", `translate(${s.toFixed(2)} 0)`);
    fluid1.setAttribute("x", piston1 + s);
    fluid1.setAttribute("width", end1 - piston1 - s);
    const up = (s / travel) * lift;
    ram.setAttribute("transform", `translate(0 ${-up.toFixed(2)})`);
    fluid2.setAttribute("y", rest - up);
    fluid2.setAttribute("height", floor - rest + up);
  }
  set(0);
  return { set };
}

/* ───────── The two syringes up close ───────── */
function drawSyringes(host, { forces = true } = {}) {
  const S = 4.3; // px per mm
  const svg = svgEl(host, "svg", {
    viewBox: "0 0 500 440",
    role: "img",
    "aria-label": "Two connected syringes drawn to scale: a 12 millimetre piston pushes liquid under a 29 millimetre piston.",
  });
  const dark = "#22313d";
  const steel = "#8fa3b0";
  const floor = 362;
  const x1 = 80;
  const x2 = 310;
  const b1 = (PRESS.bore.small * S) / 2;
  const b2 = (PRESS.bore.big * S) / 2;
  const travel = PRESS.stroke1 * S;
  const top1 = floor - 8 - travel; // small piston at rest
  const rest2 = floor - 34;

  const tube = `M${x1} ${floor - 2}V394Q${x1} 406 ${x1 + 12} 406H${x2 - 12}Q${x2} 406 ${x2} 394V${floor - 2}`;
  svgEl(svg, "path", { d: tube, fill: "none", stroke: "var(--color-accent)", "stroke-width": 14 });
  svgEl(svg, "path", { d: tube, fill: "none", stroke: "#5fb398", "stroke-width": 8.5 });
  const fluid1 = svgEl(svg, "rect", { x: x1 - b1, width: 2 * b1, fill: "var(--stage-fluid)", opacity: 0.78 });
  const fluid2 = svgEl(svg, "rect", { x: x2 - b2, width: 2 * b2, fill: "var(--stage-fluid)", opacity: 0.78 });

  const piston = (x, b, y, rod, rodW, plate) => {
    const g = svgEl(svg, "g");
    svgEl(g, "rect", { x: x - rodW / 2, y: y - rod, width: rodW, height: rod - 8, fill: "#fff", stroke: steel, "stroke-width": 1.5 });
    svgEl(g, "rect", { x: x - plate / 2, y: y - rod - 8, width: plate, height: 9, rx: 2, fill: dark });
    svgEl(g, "rect", { x: x - b, y: y - 13, width: 2 * b, height: 13, rx: 2, fill: dark });
    return g;
  };
  const p1 = piston(x1, b1, top1, 78, 18, 58);
  const p2 = piston(x2, b2, rest2, 190, 34, 124);

  const barrel = (x, b, top) =>
    svgEl(svg, "path", {
      d: `M${x - b - 14} ${top}H${x - b}V${floor}H${x - 7}M${x + b + 14} ${top}H${x + b}V${floor}H${x + 7}`,
      fill: "none",
      stroke: "var(--color-accent)",
      "stroke-width": 3,
    });
  barrel(x1, b1, top1 - 26);
  barrel(x2, b2, 178);

  // bores, measured under each barrel
  const dim = (x, b, label) => {
    const y = 426;
    svgEl(svg, "path", { d: `M${x - b} ${y - 7}v14M${x + b} ${y - 7}v14M${x - b} ${y}H${x + b}`, stroke: "var(--color-accent)", "stroke-width": 2, fill: "none" });
    svgEl(svg, "text", { x: x + b + 12, y: y + 7, "font-size": 21 }, label);
  };
  dim(x1, b1, "12 mm");
  dim(x2, b2, "29 mm");

  if (forces) {
    // arrow areas are in the same 1 : 5.84 proportion as the forces
    const arrow = (g, x, y, k, down, label) => {
      const w = 7 * k;
      const h = 15 * k;
      const dir = down ? 1 : -1;
      svgEl(g, "path", {
        d: `M${x} ${y}l${-w * 2} ${-dir * w * 2}h${w}v${-dir * h}h${2 * w}v${dir * h}h${w}Z`,
        fill: "var(--stage-fluid)",
      });
      return svgEl(g, "text", { x: x + w * 2 + 10, y: y - dir * (w + h / 2) + 8, "font-size": 24 }, label);
    };
    arrow(p1, x1, top1 - 92, 1, true, "F₁ = 10 N");
    arrow(p2, x2, rest2 - 290, 2.417, false, "");
    svgEl(p2, "text", { x: x2 + 46, y: rest2 - 222, "font-size": 24 }, "F₂ = 58.4 N");
  }

  /** ml of liquid moved from the small syringe to the large one */
  function set(ml) {
    const part = Math.min(Math.max(ml / 5, 0), 1);
    const down = part * travel;
    const up = part * PRESS.stroke2 * S;
    p1.setAttribute("transform", `translate(0 ${down.toFixed(2)})`);
    p2.setAttribute("transform", `translate(0 ${-up.toFixed(2)})`);
    fluid1.setAttribute("y", top1 + down);
    fluid1.setAttribute("height", Math.max(floor - top1 - down, 0));
    fluid2.setAttribute("y", rest2 - up);
    fluid2.setAttribute("height", floor - rest2 + up);
  }
  set(0);
  return { set };
}
