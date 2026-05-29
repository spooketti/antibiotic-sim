
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const graphCanvas = document.getElementById("graphCanvas");

const graphCtx = graphCanvas.getContext("2d");

const gridSize = 100;
const cellSize = canvas.width / gridSize;

const EMPTY = 0;
const SUSCEPTIBLE = 1;
const RESISTANT = 2;


let rs = 0.5;
let rr = 0.4;
let K = 7000;
let mu = 0.001;

let ticksPerSecond = 30;

let antibioticStrengthS = 0.85;
let antibioticStrengthR = 0.10;

let paused = false;


let grid = [];
let antibioticGrid = [];

let tick = 0;

let graphDataS = [];
let graphDataR = [];



function initializeWorld() {

    grid = [];
    antibioticGrid = [];

    for (let y = 0; y < gridSize; y++) {

        grid[y] = [];
        antibioticGrid[y] = [];

        for (let x = 0; x < gridSize; x++) {

            antibioticGrid[y][x] = 0;

            if (Math.random() < 0.20) {
                grid[y][x] = SUSCEPTIBLE;
            }

            else if (Math.random() < 0.002) {
                grid[y][x] = RESISTANT;
            }

            else {
                grid[y][x] = EMPTY;
            }
        }
    }

    graphDataS = [];
    graphDataR = [];
}

initializeWorld();

function bindSlider(sliderId, inputId, callback) {

    const slider = document.getElementById(sliderId);

    const input = document.getElementById(inputId);

    function update(value) {

        slider.value = value;
        input.value = value;

        callback(parseFloat(value));
    }

    slider.addEventListener("input", e => {
        update(e.target.value);
    });

    input.addEventListener("input", e => {
        update(e.target.value);
    });
}

bindSlider("rsSlider", "rsInput",
    v => rs = v);

bindSlider("rrSlider", "rrInput",
    v => rr = v);

bindSlider("muSlider", "muInput",
    v => mu = v);

bindSlider("speedSlider", "speedInput",
    v => ticksPerSecond = v);

document
    .getElementById("pauseBtn")
    .addEventListener("click", () => {

        paused = !paused;

        document.getElementById("pauseBtn")
            .textContent =
            paused ? "Resume" : "Pause";
    });

document
    .getElementById("resetBtn")
    .addEventListener("click", () => {

        initializeWorld();
    });

document
    .getElementById("antibioticBtn")
    .addEventListener("click", () => {

        addAntibiotic(
            Math.floor(gridSize / 2),
            Math.floor(gridSize / 2),
            18
        );
    });



function addAntibiotic(cx, cy, radius) {

    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {

            const dx = x - cx;
            const dy = y - cy;

            const dist =
                Math.sqrt(dx * dx + dy * dy);

            if (dist < radius) {

                const strength =
                    1 - (dist / radius);

                antibioticGrid[y][x] =
                    Math.max(
                        antibioticGrid[y][x],
                        strength
                    );
            }
        }
    }
}

function diffuseAntibiotic() {

    let newGrid =
        structuredClone(antibioticGrid);

    for (let y = 1; y < gridSize - 1; y++) {
        for (let x = 1; x < gridSize - 1; x++) {

            let sum = 0;

            for (let oy = -1; oy <= 1; oy++) {
                for (let ox = -1; ox <= 1; ox++) {

                    sum +=
                        antibioticGrid
                        [y + oy]
                        [x + ox];
                }
            }

            newGrid[y][x] =
                (sum / 9) * 0.995;
        }
    }

    antibioticGrid = newGrid;
}


function countPopulations() {

    let S = 0;
    let R = 0;

    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {

            if (grid[y][x] === SUSCEPTIBLE)
                S++;

            if (grid[y][x] === RESISTANT)
                R++;
        }
    }

    return { S, R };
}


function update() {

    diffuseAntibiotic();

    let newGrid = structuredClone(grid);

    const { S, R } = countPopulations();

    graphDataS.push(S);
    graphDataR.push(R);

    if (graphDataS.length > 500) {
        graphDataS.shift();
        graphDataR.shift();
    }

    const logisticFactor =
        1 - ((S + R) / K);

    const susceptibleBirthChance =
        Math.max(0, rs * logisticFactor);

    const resistantBirthChance =
        Math.max(0, rr * logisticFactor);

    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {

            const cell = grid[y][x];

            if (cell === EMPTY)
                continue;

            const antibiotic =
                antibioticGrid[y][x];

            if (cell === SUSCEPTIBLE) {

                if (
                    Math.random() <
                    antibiotic *
                    antibioticStrengthS
                ) {

                    newGrid[y][x] = EMPTY;
                    continue;
                }
            }

            else if (cell === RESISTANT) {

                if (
                    Math.random() <
                    antibiotic *
                    antibioticStrengthR
                ) {

                    newGrid[y][x] = EMPTY;
                    continue;
                }
            }


            const dirs = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1]
            ];

            const dir =
                dirs[Math.floor(
                    Math.random() * dirs.length
                )];

            const nx = x + dir[0];
            const ny = y + dir[1];

            if (
                nx >= 0 &&
                ny >= 0 &&
                nx < gridSize &&
                ny < gridSize
            ) {

                if (grid[ny][nx] === EMPTY) {

                    if (
                        cell === SUSCEPTIBLE
                    ) {

                        if (
                            Math.random() <
                            susceptibleBirthChance
                        ) {

                            if (
                                Math.random() < mu
                            ) {

                                newGrid[ny][nx] =
                                    RESISTANT;
                            }

                            else {

                                newGrid[ny][nx] =
                                    SUSCEPTIBLE;
                            }
                        }
                    }

                    else if (
                        cell === RESISTANT
                    ) {

                        if (
                            Math.random() <
                            resistantBirthChance
                        ) {

                            newGrid[ny][nx] =
                                RESISTANT;
                        }
                    }
                }
            }
        }
    }

    grid = newGrid;
    tick++;
}


function draw() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {

            const cell = grid[y][x];

            if (cell === EMPTY) {
                ctx.fillStyle = "#000";
            }

            else if (
                cell === SUSCEPTIBLE
            ) {

                ctx.fillStyle = "#4da6ff";
            }

            else if (
                cell === RESISTANT
            ) {

                ctx.fillStyle = "#ff4444";
            }

            ctx.fillRect(
                x * cellSize,
                y * cellSize,
                cellSize,
                cellSize
            );



            const antibiotic =
                antibioticGrid[y][x];

            if (antibiotic > 0.01) {

                ctx.fillStyle =
                    `rgba(255,255,0,${antibiotic * 0.6
                    })`;

                ctx.fillRect(
                    x * cellSize,
                    y * cellSize,
                    cellSize,
                    cellSize
                );
            }
        }
    }
}



function drawGraph() {

    graphCtx.clearRect(
        0,
        0,
        graphCanvas.width,
        graphCanvas.height
    );

    const maxPopulation =
        gridSize * gridSize;

    graphCtx.beginPath();

    for (let i = 0;
        i < graphDataS.length;
        i++) {

        const x =
            i;

        const y =
            graphCanvas.height -
            (graphDataS[i] /
                maxPopulation)
            * graphCanvas.height;

        if (i === 0)
            graphCtx.moveTo(x, y);

        else
            graphCtx.lineTo(x, y);
    }

    graphCtx.strokeStyle = "#4da6ff";
    graphCtx.stroke();

    graphCtx.beginPath();

    for (let i = 0;
        i < graphDataR.length;
        i++) {

        const x = i;

        const y =
            graphCanvas.height -
            (graphDataR[i] /
                maxPopulation)
            * graphCanvas.height;

        if (i === 0)
            graphCtx.moveTo(x, y);

        else
            graphCtx.lineTo(x, y);
    }

    graphCtx.strokeStyle = "#ff4444";
    graphCtx.stroke();
}



let lastUpdate = 0;

function loop(timestamp) {

    const interval =
        1000 / ticksPerSecond;

    if (!paused && timestamp - lastUpdate >= interval) {

        update();
        lastUpdate = timestamp;
    }

    draw();
    drawGraph();

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
