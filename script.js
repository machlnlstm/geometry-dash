const canvas = document.getElementById("game"), ctx = canvas.getContext("2d");
const SPEED = 2, GRAVITY = 0.5, JUMP = -12, FINISH = 3000, GROUND = 450, CYAN = "#4ddfff";
const RESTART_DELAY = 300; // мс після кінця гри, коли тап ще не перезапускає
const shapes = [
    [60, 120, 180, 120, 60],
    [60, 140, 100, 180, 80],
    [100, 180, 140, 80, 60],
    [60, 100, 160, 160, 100, 60],
    [80, 160, 120, 180, 120, 60]
];
const start = { x: 100, y: 390, vy: 0, ground: false, rotation: 0 };
const p = { ...start, w: 40, h: 40 };
let camera = 0, over = false, win = false, endAt = 0, objects = [];

const rnd = n => Math.floor(Math.random() * n);

// ===== РІВНІ =====
function generate() {
    objects = [];
    const spike = x => objects.push({ type: "spike", x });
    const block = (x, h) => objects.push({ type: "block", x, y: GROUND - h, w: 100, h });
    let x = 750;

    while (x < FINISH - 300) {
        const type = rnd(4), h = 60 + rnd(3) * 20;

        if (type === 0) {                       // шип (іноді два)
            spike(x);
            if (Math.random() < .35) { spike(x + 200); x += 450; }
            else x += 350;
        } else if (type === 1) {                // один блок
            block(x, h);
            x += 400;
        } else if (type === 2) {                // підйом і спуск
            for (const sh of shapes[rnd(shapes.length)]) { block(x, sh); x += 110; }
            x += 300;
        } else {                                // блок + шип
            block(x, h);
            spike(x + 300);
            x += 550;
        }
    }
    objects = objects.filter(o => o.x + (o.w || 40) < FINISH - 120);
}

// ===== КЕРУВАННЯ =====
function jump() {
    if (p.ground && !over && !win) { p.vy = JUMP; p.ground = false; }
}

addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); jump(); }
    if (e.code === "KeyR") restart();
});

canvas.addEventListener("pointerdown", () => {
    if (over || win) {
        if (performance.now() - endAt > RESTART_DELAY) restart();
    } else jump();
});

// ===== ЛОГІКА =====
const hit = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function update() {
    if (over || win) return;

    const oldX = p.x, oldY = p.y;
    p.x += SPEED;
    p.vy = Math.min(p.vy + GRAVITY, 8);
    p.y += p.vy;
    p.ground = false;

    if (p.y + p.h >= GROUND) { p.y = 410; p.vy = 0; p.ground = true; }

    for (const o of objects) {
        if (o.type === "spike") {
            if (hit(p, { x: o.x + 8, y: 425, w: 24, h: 25 })) over = true;
        } else if (hit(p, o)) {
            if (oldY + p.h <= o.y) { p.y = o.y - p.h; p.vy = 0; p.ground = true; }  // зверху
            else if (oldX + p.w <= o.x) over = true;                                 // удар у блок
        }
    }

    p.rotation = p.ground
        ? Math.round(p.rotation / (Math.PI / 2)) * (Math.PI / 2)
        : p.rotation + .07;

    camera = Math.max(0, p.x - 200);
    if (p.x >= FINISH) win = true;

    if (over || win) endAt = performance.now();
}

// ===== МАЛЮВАННЯ =====
const rect = (color, ...r) => { ctx.fillStyle = color; ctx.fillRect(...r); };

function draw() {
    const { width: W, height: H } = canvas;

    rect("#3949ab", 0, 0, W, H);          // фон
    rect("#222", 0, GROUND, W, 50);       // земля
    rect(CYAN, 0, GROUND, W, 4);

    for (const o of objects) {
        const x = o.x - camera;
        if (o.type === "spike") {
            ctx.fillStyle = "white";
            ctx.beginPath();
            ctx.moveTo(x, GROUND);
            ctx.lineTo(x + 20, 420);
            ctx.lineTo(x + 40, GROUND);
            ctx.fill();
        } else {
            rect("#222", x, o.y, o.w, o.h);
            ctx.strokeStyle = CYAN;
            ctx.strokeRect(x, o.y, o.w, o.h);
        }
    }

    rect("#4caf50", FINISH - camera, 300, 12, 150);   // фініш

    // гравець
    ctx.save();
    ctx.translate(p.x - camera + p.w / 2, p.y + p.h / 2);
    ctx.rotate(p.rotation);
    rect("#ffeb3b", -20, -20, 40, 40);
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 4;
    ctx.strokeRect(-20, -20, 40, 40);
    ctx.fillStyle = "#111";                           // обличчя
    ctx.fillRect(-12, -10, 7, 8);
    ctx.fillRect(6, -10, 7, 8);
    ctx.fillRect(-8, 7, 17, 5);
    ctx.restore();

    ctx.fillStyle = "white";
    ctx.font = "20px Arial, sans-serif";
    ctx.fillText("Відстань: " + Math.floor(p.x), 20, 35);

    if (over || win) {
        rect("rgba(0,0,0,.7)", 0, 0, W, H);
        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.font = "45px Arial, sans-serif";
        ctx.fillText(win ? "ПЕРЕМОГА!" : "ГРА ЗАВЕРШЕНА", W / 2, 220);
        ctx.font = "22px Arial, sans-serif";
        ctx.fillText("Тап / R — новий рівень", W / 2, 270);
        ctx.textAlign = "left";
    }
}

// ===== RESTART / LOOP =====
function restart() {
    Object.assign(p, start);
    camera = 0;
    over = win = false;
    endAt = 0;
    generate();
}

generate();

// фіксований крок — швидкість гри не залежить від частоти екрана.
// TPS = кількість оновлень логіки за секунду: більше = швидша гра, менше = повільніша
const TPS = 144, STEP = 1000 / TPS;
let last = performance.now(), acc = 0;

function loop(now) {
    acc += Math.min(now - last, 100);   // обмеження, щоб після паузи вкладки не було «стрибка»
    last = now;
    while (acc >= STEP) { update(); acc -= STEP; }
    draw();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);