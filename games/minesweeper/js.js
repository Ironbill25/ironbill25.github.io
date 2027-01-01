let states = ["open", 1, 2, 3, 4, 5, 6, 7, 8, "mine", "flag", "closed"];
const params = new URLSearchParams(window.location.search);
let width = params.get("width") ?? 10;
let height = params.get("height") ?? 10;
let density = (params.get("density") ?? 15) / 100;
let overState = 0;
let mineCount = Math.round((width * height) * density);
let openCount = 0;
let totalMines = mineCount;
let firstClick = true;
let timerInt = 0;
let timer = 0;
let grid = new Array(height);
let $ = q => document.querySelector(q);
let gridEl = $("#grid");
let minesEl = $("#remaining");
let timerEl = $("#time");

window.setDiff = function(w,h,d) {
  let url = new URL(window.location.href);
  url.searchParams.set("width", w);
  url.searchParams.set("height", h);
  url.searchParams.set("density", d);
  window.location.href = url.toString();
}

for (let i = 0; i < height; i++) {
  grid[i] = new Array(width);
}
gridEl.setAttribute(
  "style",
  `grid-template-columns: repeat(${width}, 26px)`,
);

function updateAll() {
  grid.forEach((row) => {
    row.forEach((cell) => {
      cell.update();
    });
  });
}

function firstUpdateAll() {
  grid.forEach((row) => {
    row.forEach((cell) => {
      cell.calcMines();
      cell.update();
    });
  });
}

function checkWin() {
  if (openCount === (width * height) - mineCount) {
    overState = 2;
    doOver();
  }
}

function doOver() {
  clearInterval(timerInt);
  updateAll();
  $("#win").innerText = (overState === 1 ? "BOOM! Click to restart." : "You Win! Click to restart.");
  $("#win").classList.add("finished");
}

function placeMines(sx, sy) {
  let placed = 0;
  while (placed < mineCount) {
    let rx = Math.floor(Math.random() * width);
    let ry = Math.floor(Math.random() * height);
    if (Math.abs(rx - sx) <= 1 && Math.abs(ry - sy) <= 1) continue;
    if (grid[ry][rx].isMine) continue;
    grid[ry][rx].isMine = true;
    placed++;
  }
  timerInt = setInterval(() => {timer++;timerEl.textContent="Time: "+timer;}, 1000);
  $("#difficulties").remove();
}

class Cell {
  constructor(x, y, el) {
    this.x = x;
    this.y = y;
    this.el = el;
    this.state = "closed";
    this.isMine = false;
    this.minesAround = 0;
    this.open = false;
  }

  init() {
    this.el.cellInst = this;
    this.el.addEventListener("click", function () {
      this.cellInst.doOpen();
    });
    this.el.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      this.cellInst.doFlag();
    });
    this.update();
  }

  doOpen() {
    if (overState || this.state === "flag") return;
    if (this.open && this.minesAround > 0) this.doChord();
    if (this.open) return;
    if (firstClick) {
      firstClick = false;
      placeMines(this.x, this.y);
      firstUpdateAll();
    }
    this.open = true;
    if (this.isMine) {
      overState = 1;
      updateAll();
      doOver();
      return;
    }
    openCount++;
    this.update();
    checkWin();
    if (this.minesAround === 0 && !this.isMine) {
      this.getNeighborC(-1, -1)?.doOpen();
      this.getNeighborC(-1, 0)?.doOpen();
      this.getNeighborC(-1, 1)?.doOpen();
      this.getNeighborC(0, -1)?.doOpen();
      this.getNeighborC(0, 1)?.doOpen();
      this.getNeighborC(1, -1)?.doOpen();
      this.getNeighborC(1, 0)?.doOpen();
      this.getNeighborC(1, 1)?.doOpen();
    }
  }

  doFlag() {
    if (this.open || overState || firstClick) return;
    if (this.state === "flag") {
      totalMines++;
    } else {
      totalMines--;
    }
    minesEl.textContent = "Mines: " + totalMines;
    this.state = this.state === "flag" ? "closed" : "flag";
    this.update();
  }

  doChord() {
    let flagsAround =
      this.neighborIsFlag(-1, -1) +
      this.neighborIsFlag(-1, 0) +
      this.neighborIsFlag(-1, 1) +
      this.neighborIsFlag(0, -1) +
      this.neighborIsFlag(0, 1) +
      this.neighborIsFlag(1, -1) +
      this.neighborIsFlag(1, 0) +
      this.neighborIsFlag(1, 1);
    if (flagsAround !== this.minesAround) return;
    this.getNeighborF(-1, -1)?.doOpen();
    this.getNeighborF(-1, 0)?.doOpen();
    this.getNeighborF(-1, 1)?.doOpen();
    this.getNeighborF(0, -1)?.doOpen();
    this.getNeighborF(0, 1)?.doOpen();
    this.getNeighborF(1, -1)?.doOpen();
    this.getNeighborF(1, 0)?.doOpen();
    this.getNeighborF(1, 1)?.doOpen();
  }

  getNeighbor(xOff, yOff) {
    if (
      this.x + xOff >= width ||
      this.x + xOff < 0 ||
      this.y + yOff >= height ||
      this.y + yOff < 0
    )
      return null;
    return grid[this.y + yOff][this.x + xOff];
  }

  getNeighborC(xOff, yOff) {
    let neighbor = this.getNeighbor(xOff, yOff);
    if (neighbor === null) return null;
    if (!neighbor.open) return neighbor;
    return null;
  }

  getNeighborF(xOff, yOff) {
    let neighbor = this.getNeighbor(xOff, yOff);
    if (neighbor === null) return null;
    if (!neighbor.open && neighbor.state !== "flag") return neighbor;
    return null;
  }

  neighborIsMine(xOff, yOff) {
    let neighbor = this.getNeighbor(xOff, yOff);
    if (!neighbor) return 0;
    if (neighbor.isMine) return 1;
    return 0;
  }

  neighborIsFlag(xOff, yOff) {
    let neighbor = this.getNeighbor(xOff, yOff);
    if (!neighbor) return 0;
    if (neighbor.state === "flag") return 1;
    return 0;
  }

  calcMines() {
    this.minesAround =
      this.neighborIsMine(-1, -1) +
      this.neighborIsMine(-1, 0) +
      this.neighborIsMine(-1, 1) +
      this.neighborIsMine(0, -1) +
      this.neighborIsMine(0, 1) +
      this.neighborIsMine(1, -1) +
      this.neighborIsMine(1, 0) +
      this.neighborIsMine(1, 1);
  }

  update() {
    this.el.classList.remove("closed");
    this.el.classList.remove("flagged");
    if (!this.isMine && this.open) {
      if (this.minesAround) {
        this.state = this.minesAround;
      } else {
        this.state = "open";
      }
    } else if (!this.isMine && !this.open && this.state !== "flag") {
      this.state = "closed";
    } else if (this.isMine && overState === 1) {
      this.state = "mine";
    } else if (!this.open && this.state !== "flag") {
      this.state = "closed";
    }
    switch (true) {
      case this.state === "open":
        this.el.innerText = "";
        break;
      case typeof this.state === "number":
        this.el.innerText = this.state;
        break;
      case this.state === "mine":
        this.el.innerText = "✸";
        break;
      case this.state === "flag":
        this.el.innerText = "F";
        this.el.classList.add("flagged");
        break;
      case this.state === "closed":
        this.el.innerText = "";
        this.el.classList.add("closed");
        break;
    }
  }
}

grid.forEach((row, y) => {
  for (let x = 0; x < width; x++) {
    let el = document.createElement("div");
    el.classList.add("cell");
    gridEl.appendChild(el);
    let cell = new Cell(x, y, el);
    row[x] = cell;
  }
});

grid.forEach((row) => {
  row.forEach((cell) => {
    cell.init();
  })
});
minesEl.textContent = "Mines: " + totalMines;