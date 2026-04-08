// ─── Canvas setup ────────────────────────────────────────────────────────────
const canvas = document.getElementById('canvas');
const ctx    = canvas.getContext('2d');

function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

/*
// ─── Audio ───────────────────────────────────────────────────────────────────
const AC = new (window.AudioContext || window.webkitAudioContext)();

function playBounce(velocity, isWall) {
    const gain = AC.createGain();
    const osc  = AC.createOscillator();
    osc.connect(gain);
    gain.connect(AC.destination);
    const speed   = Math.min(velocity / 20, 1);
    const baseHz  = isWall ? 180 + speed * 220 : 320 + speed * 400;
    osc.frequency.setValueAtTime(baseHz, AC.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.4, AC.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18 * speed + 0.04, AC.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.22);
    osc.type = isWall ? 'sine' : 'triangle';
    osc.start();
    osc.stop(AC.currentTime + 0.25);
}

function playMilestone() {
    [0, 0.1, 0.2, 0.35].forEach((t, i) => {
        const o = AC.createOscillator();
        const g = AC.createGain();
        o.connect(g); g.connect(AC.destination);
        const notes = [523, 659, 784, 1047];
        o.frequency.value = notes[i];
        o.type = 'sine';
        g.gain.setValueAtTime(0.15, AC.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + t + 0.35);
        o.start(AC.currentTime + t);
        o.stop(AC.currentTime + t + 0.4);
    });
}

function playGravityBomb() {
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.connect(g); g.connect(AC.destination);
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(80, AC.currentTime);
    o.frequency.exponentialRampToValueAtTime(400, AC.currentTime + 0.4);
    g.gain.setValueAtTime(0.25, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.5);
    o.start(); o.stop(AC.currentTime + 0.5);
}

// HONK! for klovnen
function playHonk() {
    const times = [0, 0.18];
    times.forEach(t => {
        const o = AC.createOscillator();
        const g = AC.createGain();
        o.connect(g); g.connect(AC.destination);
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(220, AC.currentTime + t);
        o.frequency.setValueAtTime(180, AC.currentTime + t + 0.05);
        o.frequency.exponentialRampToValueAtTime(140, AC.currentTime + t + 0.3);
        g.gain.setValueAtTime(0.0, AC.currentTime + t);
        g.gain.linearRampToValueAtTime(0.22, AC.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + t + 0.32);
        o.start(AC.currentTime + t);
        o.stop(AC.currentTime + t + 0.35);
    });
}
*/

// ─── State ───────────────────────────────────────────────────────────────────
let bounceCount    = 0;
let speedMult      = 1;
let slowMo         = false;
let shakeFrames    = 0;
let shakeIntensity = 0;
let gravBomb       = false;
let gravCenter     = { x: 0, y: 0 };
let gravTimer      = 0;
let mouseX = -999, mouseY = -999;

const PALETTE = [
    '#ff5e5e','#ff9a3c','#ffe156','#56f0a0',
    '#56d8ff','#9b59ff','#ff56c8','#ffffff',
];
let bgHue1 = 0, bgHue2 = 120;

// ─── Floating text popups ─────────────────────────────────────────────────────
const popups = [];

function spawnPopup(x, y, text, color = '#fff', size = 28) {
    popups.push({ x, y, text, color, size, life: 1, vy: -2.2 });
}

function updatePopups() {
    for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.y  += p.vy;
        p.vy *= 0.94;
        p.life -= 0.022;
        if (p.life <= 0) popups.splice(i, 1);
    }
}

function drawPopups() {
    popups.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.life * p.life;
        ctx.font        = `900 ${p.size}px 'Segoe UI', sans-serif`;
        ctx.textAlign   = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle   = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur  = 20;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
    });
}

// ─── Particles ────────────────────────────────────────────────────────────────
const particles = [];

function spawnParticles(x, y, color, count = 18, confetti = false) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 5;
        const col   = confetti
            ? `hsl(${Math.random() * 360},100%,65%)`
            : color;
        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: 0.025 + Math.random() * 0.035,
            r: confetti ? 3 + Math.random() * 5 : 2 + Math.random() * 4,
            color: col,
            confetti,
            rot: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 0.25,
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.93;
        p.vy *= 0.93;
        p.vy += 0.12;
        p.life -= p.decay;
        if (p.confetti) p.rot += p.rotSpeed;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle   = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur  = p.confetti ? 4 : 8;
        if (p.confetti) {
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    });
}

// ─── Trail ───────────────────────────────────────────────────────────────────
function spawnTrail(ball) {
    ball.trail.push({
        x: ball.x, y: ball.y, life: 1,
        hue: ball.clown ? (performance.now() * 2) % 360 : null,
    });
    if (ball.trail.length > 20) ball.trail.shift();
}

function drawTrail(ball) {
    ball.trail.forEach((t, i) => {
        const a = (i / ball.trail.length) * 0.4 * t.life;
        ctx.save();
        ctx.globalAlpha = a;
        const color = t.hue !== null ? `hsl(${t.hue},100%,60%)` : ball.glow;
        ctx.fillStyle   = color;
        ctx.shadowColor = color;
        ctx.shadowBlur  = ball.clown ? 22 : 18;
        const r = (ball.size * 0.35) * (i / ball.trail.length);
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, r, r * 0.7, ball.angle, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        t.life -= 0.055;
    });
    ball.trail = ball.trail.filter(t => t.life > 0);
}

// ─── Clown overlay ────────────────────────────────────────────────────────────
function drawClownOverlay(ball) {
    const t   = performance.now() * 0.001;
    const cx  = ball.x;
    const cy  = ball.y;
    const sz  = ball.size;
    const s   = Math.min(ball.squishX, ball.squishY);

    // spinning rainbow halo / wig
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ball.angle);
    const wigColors = ['#ff3b3b','#ff9500','#ffe600','#4dff6e','#00cfff','#c050ff'];
    for (let i = 0; i < wigColors.length; i++) {
        const a  = (i / wigColors.length) * Math.PI * 2 + t * 1.8;
        const rx = Math.cos(a) * sz * 0.52;
        const ry = Math.sin(a) * sz * 0.52 * 0.6 - sz * 0.38;
        ctx.save();
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(rx, ry, sz * 0.13, 0, Math.PI * 2);
        ctx.fillStyle   = wigColors[i];
        ctx.shadowColor = wigColors[i];
        ctx.shadowBlur  = 16;
        ctx.fill();
        ctx.restore();
    }

    // red nose
    const noseX = 0;
    const noseY = sz * 0.08 * ball.squishY;
    const noseR = sz * 0.10;
    const noseGrad = ctx.createRadialGradient(
        noseX - noseR * 0.3, noseY - noseR * 0.3, noseR * 0.1,
        noseX, noseY, noseR
    );
    noseGrad.addColorStop(0, '#ff8080');
    noseGrad.addColorStop(0.5, '#ff1a1a');
    noseGrad.addColorStop(1, '#990000');
    ctx.beginPath();
    ctx.arc(noseX, noseY, noseR, 0, Math.PI * 2);
    ctx.fillStyle   = noseGrad;
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur  = 18;
    ctx.fill();

    ctx.restore();
}

// ─── Milestone ────────────────────────────────────────────────────────────────
let milestoneEl = null;
let milestoneTimer = 0;
const MILESTONES = [10,25,50,100,200,500,1000];

function triggerMilestone(n) {
    if (!milestoneEl) {
        milestoneEl = document.createElement('div');
        milestoneEl.id = 'milestone';
        document.body.appendChild(milestoneEl);
    }
    const suffix = n >= 1000 ? '!!!' : n >= 100 ? '!!' : '!';
    milestoneEl.textContent = `${n} BOUNCES${suffix}`;
    milestoneEl.style.opacity = '1';
    milestoneEl.style.transform = 'translate(-50%,-50%) scale(1)';
    milestoneTimer = 120;
    // playMilestone();
    shakeFrames = 25; shakeIntensity = 8;
}

// ─── Balls ────────────────────────────────────────────────────────────────────
const SOURCES = ['image.png', 'image2.png', 'image3.png', 'image4.png', 'image5.png'];
const balls   = [];
const MAX_BALLS = 8;

function randomColor() {
    return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

function createBall(src, x, y) {
    const img   = new Image();
    img.src     = src;
    const isClown = src.includes('image4.png') || src.includes('image5.png'); // designate images 4 and 5 as the clown
    const size  = isClown ? 150 + Math.random() * 40 : 120 + Math.random() * 60;
    const angle = Math.random() * Math.PI * 2;
    const speed = (3 + Math.random() * 4) * speedMult;
    const ball  = {
        img,
        x:    x ?? Math.random() * (canvas.width  - size) + size / 2,
        y:    y ?? Math.random() * (canvas.height - size) + size / 2,
        vx:   Math.cos(angle) * speed,
        vy:   Math.sin(angle) * speed,
        size,
        angle: 0,
        spin:  (Math.random() - 0.5) * 0.06,
        squishX: 1, squishY: 1,
        glow:  isClown ? '#ff3b3b' : randomColor(),
        trail: [],
        ready: false,
        clown: isClown,
        src,
    };
    img.onload = () => { ball.ready = true; };
    return ball;
}

balls.push(createBall('image.png'));
balls.push(createBall('image2.png'));
balls.push(createBall('image3.png'));
balls.push(createBall('image4.png'));  
balls.push(createBall('image5.png'));

// ─── Physics ─────────────────────────────────────────────────────────────────
function step(ball, dt) {
    const SM   = slowMo ? 0.2 : 1;
    const W    = canvas.width;
    const H    = canvas.height;
    const half = ball.size / 2;
    const MOUSE_REPEL = 130;

    if (gravBomb) {
        const dx = gravCenter.x - ball.x;
        const dy = gravCenter.y - ball.y;
        const dist = Math.sqrt(dx*dx + dy*dy) || 1;
        const force = 600 / (dist + 1);
        ball.vx += (dx / dist) * force * dt * SM;
        ball.vy += (dy / dist) * force * dt * SM;
    }

    const mdx   = ball.x - mouseX;
    const mdy   = ball.y - mouseY;
    const mdist = Math.sqrt(mdx*mdx + mdy*mdy) || 1;
    if (mdist < MOUSE_REPEL) {
        const f = (1 - mdist / MOUSE_REPEL) * 8;
        ball.vx += (mdx / mdist) * f;
        ball.vy += (mdy / mdist) * f;
    }

    const MAX_SPEED = 28;
    const spd = Math.sqrt(ball.vx*ball.vx + ball.vy*ball.vy);
    if (spd > MAX_SPEED) {
        ball.vx = (ball.vx / spd) * MAX_SPEED;
        ball.vy = (ball.vy / spd) * MAX_SPEED;
    }

    ball.x += ball.vx * SM;
    ball.y += ball.vy * SM;
    ball.angle += ball.spin * SM;

    let wallHit = false;
    if (ball.x - half < 0) {
        ball.x = half; ball.vx = Math.abs(ball.vx) * 0.97;
        ball.spin = (Math.random() - 0.5) * 0.12;
        ball.squishX = 0.6; ball.squishY = 1.35;
        wallHit = true;
    } else if (ball.x + half > W) {
        ball.x = W - half; ball.vx = -Math.abs(ball.vx) * 0.97;
        ball.spin = (Math.random() - 0.5) * 0.12;
        ball.squishX = 0.6; ball.squishY = 1.35;
        wallHit = true;
    }
    if (ball.y - half < 0) {
        ball.y = half; ball.vy = Math.abs(ball.vy) * 0.97;
        ball.spin = (Math.random() - 0.5) * 0.12;
        ball.squishX = 1.35; ball.squishY = 0.6;
        wallHit = true;
    } else if (ball.y + half > H) {
        ball.y = H - half; ball.vy = -Math.abs(ball.vy) * 0.97;
        ball.spin = (Math.random() - 0.5) * 0.12;
        ball.squishX = 1.35; ball.squishY = 0.6;
        wallHit = true;
    }

    if (wallHit) {
        const vel = Math.sqrt(ball.vx*ball.vx + ball.vy*ball.vy);
        bounceCount++;
        updateUI();
        checkMilestone(bounceCount);
        shakeFrames = Math.max(shakeFrames, 6);
        shakeIntensity = Math.max(shakeIntensity, vel * 0.3);

        if (ball.clown) {
            spawnParticles(ball.x, ball.y, '#fff', 28, true);
            // playHonk();
            spawnPopup(ball.x, ball.y - ball.size * 0.6, 'HONK!', '#ffe600', 36);
            ball.glow = `hsl(${Math.random()*360},100%,60%)`;
        } else {
            spawnParticles(ball.x, ball.y, ball.glow, 10);
            // playBounce(vel, true);
            ball.glow = randomColor();
        }
    }

    ball.squishX += (1 - ball.squishX) * 0.2;
    ball.squishY += (1 - ball.squishY) * 0.2;
}

function ballCollisions() {
    for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j];
            const dx   = b.x - a.x;
            const dy   = b.y - a.y;
            const dist = Math.sqrt(dx*dx + dy*dy) || 0.001;
            const minD = (a.size + b.size) / 2;
            if (dist < minD) {
                const overlap = (minD - dist) / 2;
                const nx = dx / dist, ny = dy / dist;
                a.x -= nx * overlap; a.y -= ny * overlap;
                b.x += nx * overlap; b.y += ny * overlap;

                const dvx = a.vx - b.vx;
                const dvy = a.vy - b.vy;
                const dot  = dvx * nx + dvy * ny;
                if (dot > 0) {
                    a.vx -= dot * nx; a.vy -= dot * ny;
                    b.vx += dot * nx; b.vy += dot * ny;
                }

                const vel  = Math.sqrt(dvx*dvx + dvy*dvy);
                const midX = (a.x + b.x) / 2;
                const midY = (a.y + b.y) / 2;
                bounceCount++;
                updateUI();
                checkMilestone(bounceCount);
                shakeFrames = Math.max(shakeFrames, 10);
                shakeIntensity = Math.max(shakeIntensity, vel * 0.5);
                a.squishX = 0.65; a.squishY = 1.4;
                b.squishX = 0.65; b.squishY = 1.4;

                if (a.clown || b.clown) {
                    spawnParticles(midX, midY, '#fff', 35, true);
                    // playHonk();
                    spawnPopup(midX, midY - 40, 'HONK! 🤡', '#ffe600', 40);
                    if (a.clown) a.glow = `hsl(${Math.random()*360},100%,60%)`;
                    if (b.clown) b.glow = `hsl(${Math.random()*360},100%,60%)`;
                } else {
                    spawnParticles(midX, midY, '#fff', 22);
                    // playBounce(vel, false);
                    a.glow = randomColor();
                    b.glow = randomColor();
                }
            }
        }
    }
}

// ─── Energy arcs ─────────────────────────────────────────────────────────────
function drawArcs() {
    for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j];
            const dx   = b.x - a.x, dy = b.y - a.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            const threshold = 280;
            if (dist < threshold) {
                const alpha = (1 - dist / threshold) * 0.4;
                const color = (a.clown || b.clown)
                    ? `hsl(${(performance.now() * 1.5) % 360},100%,65%)`
                    : a.glow;
                ctx.save();
                ctx.globalAlpha    = alpha;
                ctx.strokeStyle    = color;
                ctx.lineWidth      = (a.clown || b.clown) ? 2.5 : 1.5;
                ctx.shadowColor    = color;
                ctx.shadowBlur     = 14;
                ctx.setLineDash([4, 6]);
                ctx.lineDashOffset = -performance.now() * 0.06;
                ctx.beginPath();
                const mx = (a.x + b.x) / 2 + (Math.random() - 0.5) * 30;
                const my = (a.y + b.y) / 2 + (Math.random() - 0.5) * 30;
                ctx.moveTo(a.x, a.y);
                ctx.quadraticCurveTo(mx, my, b.x, b.y);
                ctx.stroke();
                ctx.restore();
            }
        }
    }
}

// ─── Custom cursor ────────────────────────────────────────────────────────────
function drawCursor() {
    const t = performance.now() * 0.003;
    ctx.save();
    ctx.translate(mouseX, mouseY);
    for (let i = 0; i < 3; i++) {
        const angle = t + (i * Math.PI * 2) / 3;
        const px = Math.cos(angle) * 14;
        const py = Math.sin(angle) * 14;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle   = PALETTE[i % PALETTE.length];
        ctx.shadowColor = PALETTE[i % PALETTE.length];
        ctx.shadowBlur  = 10;
        ctx.fill();
    }
    ctx.restore();
}

// ─── Stars ────────────────────────────────────────────────────────────────────
const stars = Array.from({ length: 130 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.5 + Math.random() * 1.5,
    twinkle: Math.random() * Math.PI * 2,
    speed:   0.01 + Math.random() * 0.03,
}));

function drawStars() {
    stars.forEach(s => {
        s.twinkle += s.speed;
        const alpha = 0.3 + 0.5 * Math.abs(Math.sin(s.twinkle));
        ctx.beginPath();
        ctx.arc(s.x * canvas.width, s.y * canvas.height, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();
    });
}

// ─── Background ───────────────────────────────────────────────────────────────
let bgPhase = 0;

function drawBackground() {
    bgPhase += 0.002;
    bgHue1 = (bgHue1 + 0.15) % 360;
    bgHue2 = (bgHue2 + 0.22) % 360;
    const c1 = `hsl(${bgHue1},70%,12%)`;
    const c2 = `hsl(${bgHue2},70%,8%)`;
    const grad = ctx.createLinearGradient(
        0, 0,
        canvas.width * Math.cos(bgPhase),
        canvas.height * Math.sin(bgPhase)
    );
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars();
}

// ─── Grav bomb indicator ──────────────────────────────────────────────────────
function drawGravBomb() {
    if (!gravBomb) return;
    const t      = performance.now() * 0.002;
    const radius = 60 + Math.sin(t * 3) * 15;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(gravCenter.x, gravCenter.y, radius, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(
        gravCenter.x, gravCenter.y, 0,
        gravCenter.x, gravCenter.y, radius
    );
    g.addColorStop(0, '#fff');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
}

// ─── Draw a ball ─────────────────────────────────────────────────────────────
function drawBall(ball) {
    if (!ball.ready) return;
    spawnTrail(ball);
    drawTrail(ball);

    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);
    ctx.scale(ball.squishX, ball.squishY);
    ctx.shadowColor = ball.glow;
    ctx.shadowBlur  = ball.clown ? 35 : 28;
    const half = ball.size / 2;
    ctx.drawImage(ball.img, -half, -half, ball.size, ball.size);
    ctx.restore();

    if (ball.clown) drawClownOverlay(ball);
}

// ─── Watermark ────────────────────────────────────────────────────────────────
/* const wm = { img: new Image(), ready: false };
wm.img.src     = 'MBlogo.png';
wm.img.onload  = () => { wm.ready = true; };

function drawWatermark() {
    if (!wm.ready) return;
    const t    = performance.now() * 0.001;
    const pad  = 20;
    const imgS = 72;
    const panW = imgS + 130;
    const panH = imgS + 18;
    const x    = canvas.width  - panW - pad;
    const y    = canvas.height - panH - pad;

    ctx.save();

    // glass panel
    ctx.beginPath();
    ctx.roundRect(x, y, panW, panH, 16);
    ctx.fillStyle = 'rgba(8, 14, 22, 0.55)';
    ctx.fill();

    // animated gold border
    const glow = 0.5 + 0.5 * Math.sin(t * 1.4);
    const borderGrad = ctx.createLinearGradient(x, y, x + panW, y + panH);
    borderGrad.addColorStop(0,   `rgba(255,220,60,${0.3 + glow * 0.5})`);
    borderGrad.addColorStop(0.5, `rgba(255,255,180,${0.1 + glow * 0.3})`);
    borderGrad.addColorStop(1,   `rgba(255,180,0,${0.3 + glow * 0.5})`);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth   = 1.4;
    ctx.stroke();

    // logo image
    const imgX = x + 10;
    const imgY = y + (panH - imgS) / 2;
    ctx.save();
    ctx.shadowColor = `rgba(255,220,60,${0.4 + glow * 0.5})`;
    ctx.shadowBlur  = 18 + glow * 14;
    ctx.drawImage(wm.img, imgX, imgY, imgS, imgS);
    ctx.restore();

    // thin divider
    const divX = imgX + imgS + 10;
    const divGrad = ctx.createLinearGradient(divX, y + 10, divX, y + panH - 10);
    divGrad.addColorStop(0,   'rgba(255,220,60,0)');
    divGrad.addColorStop(0.5, `rgba(255,220,60,${0.35 + glow * 0.25})`);
    divGrad.addColorStop(1,   'rgba(255,220,60,0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(divX, y + 12);
    ctx.lineTo(divX, y + panH - 12);
    ctx.stroke();

    const textX = divX + 14;
    const midY  = y + panH / 2;

    // main name
    ctx.font      = '700 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const nameGrad = ctx.createLinearGradient(textX, midY - 14, textX + 100, midY - 4);
    nameGrad.addColorStop(0, '#fff9e6');
    nameGrad.addColorStop(0.5, `hsl(48,100%,${72 + glow * 20}%)`);
    nameGrad.addColorStop(1, '#d4a000');
    ctx.fillStyle   = nameGrad;
    ctx.shadowColor = `rgba(255,200,0,${0.5 + glow * 0.4})`;
    ctx.shadowBlur  = 10 + glow * 8;
    ctx.fillText('MARCUS B', textX, midY - 12);

    // subtitle
    ctx.font      = '400 9px "Segoe UI", sans-serif';
    ctx.fillStyle = `rgba(255,220,80,${0.45 + glow * 0.25})`;
    ctx.shadowBlur = 0;
    ctx.letterSpacing = '2px';
    ctx.fillText('MOBO.DEV', textX, midY + 4);

    // micro tagline
    ctx.font      = '300 8px "Segoe UI", sans-serif';
    ctx.fillStyle = `rgba(255,255,255,${0.18 + glow * 0.1})`;
    ctx.fillText('BOUNCE ZONE', textX, midY + 18);

    ctx.restore();
} */

// ─── UI helpers ──────────────────────────────────────────────────────────────
function updateUI() {
    document.getElementById('bounceCount').textContent = bounceCount;
    document.getElementById('speedDisplay').textContent = speedMult.toFixed(1) + 'x';
    document.getElementById('ballCount').textContent = balls.length;
}

function checkMilestone(n) {
    if (MILESTONES.includes(n)) triggerMilestone(n);
}

// ─── Main loop ────────────────────────────────────────────────────────────────
let last = 0;

function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;

    let sx = 0, sy = 0;
    if (shakeFrames > 0) {
        sx = (Math.random() - 0.5) * shakeIntensity * 2;
        sy = (Math.random() - 0.5) * shakeIntensity * 2;
        shakeFrames--;
        if (shakeFrames === 0) shakeIntensity = 0;
    }
    ctx.save();
    ctx.translate(sx, sy);

    drawBackground();
    drawArcs();

    balls.forEach(b => step(b, dt));
    ballCollisions();

    updateParticles();
    updatePopups();
    drawParticles();

    balls.forEach(drawBall);
    drawPopups();
    drawGravBomb();
    drawCursor();
    drawWatermark();

    ctx.restore();

    if (gravBomb) {
        gravTimer--;
        if (gravTimer <= 0) gravBomb = false;
    }

    if (milestoneTimer > 0) {
        milestoneTimer--;
        if (milestoneTimer === 0 && milestoneEl) {
            milestoneEl.style.opacity = '0';
            milestoneEl.style.transform = 'translate(-50%,-50%) scale(0)';
        }
    }
}

requestAnimationFrame(loop);

// ─── Input ───────────────────────────────────────────────────────────────────
window.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

window.addEventListener('click', e => {
    AC.resume();
    if (balls.length >= MAX_BALLS) return;
    const src = SOURCES[balls.length % SOURCES.length];
    balls.push(createBall(src, e.clientX, e.clientY));
    updateUI();
    spawnParticles(e.clientX, e.clientY, randomColor(), 30);
});

window.addEventListener('keydown', e => {
    AC.resume();
    switch (e.key) {
        case ' ':
            e.preventDefault();
            gravBomb   = true;
            gravCenter = { x: canvas.width / 2, y: canvas.height / 2 };
            gravTimer  = 90;
            // playGravityBomb();
            shakeFrames = 15; shakeIntensity = 6;
            break;
        case '+':
        case '=':
            speedMult = Math.min(speedMult + 0.25, 4);
            balls.forEach(b => {
                const s    = Math.sqrt(b.vx*b.vx + b.vy*b.vy) || 0.01;
                const newS = s * (speedMult / (speedMult - 0.25));
                b.vx = (b.vx / s) * newS;
                b.vy = (b.vy / s) * newS;
            });
            updateUI();
            break;
        case '-':
            speedMult = Math.max(speedMult - 0.25, 0.25);
            balls.forEach(b => {
                const s    = Math.sqrt(b.vx*b.vx + b.vy*b.vy) || 0.01;
                const newS = s * (speedMult / (speedMult + 0.25));
                b.vx = (b.vx / s) * newS;
                b.vy = (b.vy / s) * newS;
            });
            updateUI();
            break;
        case 's':
        case 'S':
            slowMo = !slowMo;
            break;
        case 'r':
        case 'R':
            location.reload();
            break;
    }
});
