let cellSize = 12;
let cols, rows;
let cells = [];

let pg;
let word = "GLITCH";

let lock = 0;
let lockSpeed = 0.02; 

let textSizePx = 170;

let letterCells = [];
let nonLetterCells = [];
let targets = []; 

function setup() {
  createCanvas(600, 600);
  noStroke();
  pixelDensity(1);

  cols = floor(width / cellSize);
  rows = floor(height / cellSize);

  pg = createGraphics(width, height);
  pg.pixelDensity(1);

  initCells();
  buildTextMaskCentered();

  rebuildGroupsAndTargets();
  assignTargetsToOutsideCells();
}

function initCells() {
  cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({
        x, y,
        c: randomGlitchColor(),
        glitch: 1.0,
        // NEW: target positions for migration
        tx: undefined,
        ty: undefined
      });
    }
  }
  lock = 0;
}

function rebuildGroupsAndTargets() {
  letterCells = [];
  nonLetterCells = [];
  targets = [];

  pg.loadPixels();

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];

    const px = cell.x * cellSize + floor(cellSize * 0.5);
    const py = cell.y * cellSize + floor(cellSize * 0.5);

    if (isInTextMask(px, py)) {
      letterCells.push(i);
      targets.push({ x: cell.x, y: cell.y });
    } else {
      nonLetterCells.push(i);
    }
  }
}

// OPTIONAL (nicer): assign targets center-out so it fills from the middle first
function assignTargetsToOutsideCells() {
  if (targets.length === 0) return;

  const cx = floor(cols / 2);
  const cy = floor(rows / 2);

  const sorted = targets.slice().sort((a, b) => {
    const da = dist(a.x, a.y, cx, cy);
    const db = dist(b.x, b.y, cx, cy);
    return da - db;
  });

  for (let k = 0; k < nonLetterCells.length; k++) {
    const i = nonLetterCells[k];
    const t = sorted[k % sorted.length];
    cells[i].tx = t.x;
    cells[i].ty = t.y;
  }
}

function draw() {
  background(25);

  lock = constrain(lock + lockSpeed, 0, 1);

  pg.loadPixels();

  const mx = floor(mouseX / cellSize);
  const my = floor(mouseY / cellSize);

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];

    const px = cell.x * cellSize + floor(cellSize * 0.5);
    const py = cell.y * cellSize + floor(cellSize * 0.5);

    const inLetter = isInTextMask(px, py);

    
    if (!inLetter && cell.tx !== undefined) {
      const pull = lock * lock; 
      const moveChance = 0.02 + 0.25 * pull;

      if (random() < moveChance) {
        if (cell.x < cell.tx) cell.x++;
        else if (cell.x > cell.tx) cell.x--;

        if (cell.y < cell.ty) cell.y++;
        else if (cell.y > cell.ty) cell.y--;
      }
    }

    const d = dist(mx, my, cell.x, cell.y);
    if (d < 6 && (mouseIsPressed || mouseMovedRecently())) {
      cell.glitch = min(1.0, cell.glitch + 0.35);
      if (random() < 0.25) cell.c = randomGlitchColor();
    }

    const baseRegen = inLetter ? 0.002 : 0.03;
    const regenChance = inLetter ? baseRegen * (1 - lock * 1.2) : baseRegen;

    if (random() < max(0, regenChance) * (0.6 + cell.glitch)) {
      cell.c = randomGlitchColor();
      cell.glitch = min(1.0, cell.glitch + 0.08);
    }

    if (inLetter) {
      const lockChance = lock * 0.8 + 0.15;

      if (random() < lockChance) {
        const desired = punchy(cell.c);

        const lerpAmt = 0.18 + 0.45 * lock; 
        cell.c = [
          lerp(cell.c[0], desired[0], lerpAmt),
          lerp(cell.c[1], desired[1], lerpAmt),
          lerp(cell.c[2], desired[2], lerpAmt)
        ];

        cell.glitch = max(0, cell.glitch - 0.18);
      }
    }

    fill(cell.c[0], cell.c[1], cell.c[2]);
    rect(cell.x * cellSize, cell.y * cellSize, cellSize, cellSize);
  }
}

function buildTextMaskCentered() {
  pg.clear();
  pg.background(0, 0, 0, 0);

  pg.textAlign(CENTER, CENTER);
  pg.textStyle(BOLD);
  pg.textSize(textSizePx);

  pg.fill(255);
  pg.noStroke();
  pg.text(word, width / 2, height / 2);
}

function isInTextMask(x, y) {
  x = constrain(floor(x), 0, width - 1);
  y = constrain(floor(y), 0, height - 1);

  const idx = 4 * (y * width + x);
  const r = pg.pixels[idx] ?? 0;
  const a = pg.pixels[idx + 3] ?? 0;

  return a > 10 && r > 200;
}

function randomGlitchColor() {
  const palette = [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [255, 255, 0],
    [0, 255, 255],
    [255, 0, 255],
    [255, 255, 255],
    [15, 15, 15]
  ];
  return random(palette).slice();
}

function punchy(rgb) {
  return rgb.map(v => {
    if (v < 50) return 0;
    if (v > 205) return 255;
    return v;
  });
}

let _mouseMovedTimer = 0;
function mouseMoved() {
  _mouseMovedTimer = 8;
}
function mouseMovedRecently() {
  _mouseMovedTimer = max(0, _mouseMovedTimer - 1);
  return _mouseMovedTimer > 0;
}

function mousePressed() {
  initCells();
  buildTextMaskCentered();

  rebuildGroupsAndTargets();
  assignTargetsToOutsideCells();
}

function keyPressed() {
  if (key === 'r' || key === 'R') mousePressed();
  if (key === ' ') lock = 1; 
}
