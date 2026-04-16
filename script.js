/* ========================================
   Breakout Game ✨ - Game Logic
   Complete vanilla JS implementation
   ======================================== */

// ==========================================
// DOM ELEMENTS
// ==========================================
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMessage = document.getElementById('overlay-message');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');
const difficultySelect = document.getElementById('difficulty-select');
const scoreDisplay = document.getElementById('score-display');
const highscoreDisplay = document.getElementById('highscore-display');
const livesDisplay = document.getElementById('lives-display');
const comboDisplay = document.getElementById('combo-display');
const levelDisplay = document.getElementById('level-display');
const powerupWide = document.getElementById('powerup-wide');
const powerupMulti = document.getElementById('powerup-multi');
const powerupSlow = document.getElementById('powerup-slow');
const wideTimer = document.getElementById('wide-timer');
const multiTimer = document.getElementById('multi-timer');
const slowTimer = document.getElementById('slow-timer');

// ==========================================
// CANVAS SETUP
// ==========================================
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// ==========================================
// COLOR PALETTE
// ==========================================
const COLORS = {
  bg: '#1a1025',
  bgGradientTop: '#231536',
  bgGradientBot: '#1a1025',
  paddle: '#c4b5fd',
  paddleGlow: 'rgba(196, 181, 253, 0.5)',
  ball: '#f1e8ff',
  ballGlow: 'rgba(196, 181, 253, 0.6)',
  ballTrail: 'rgba(196, 181, 253, 0.15)',
  // Brick row colors (pastel)
  brickRows: [
    { fill: '#fda4af', stroke: '#fb7185', glow: 'rgba(253, 164, 175, 0.4)' }, // Rose
    { fill: '#fbbf94', stroke: '#f59e6b', glow: 'rgba(251, 191, 148, 0.4)' }, // Peach
    { fill: '#fde68a', stroke: '#fbbf24', glow: 'rgba(253, 230, 138, 0.4)' }, // Butter
    { fill: '#6ee7b7', stroke: '#34d399', glow: 'rgba(110, 231, 183, 0.4)' }, // Mint
    { fill: '#7dd3fc', stroke: '#38bdf8', glow: 'rgba(125, 211, 252, 0.4)' }, // Sky
    { fill: '#c4b5fd', stroke: '#a78bfa', glow: 'rgba(196, 181, 253, 0.4)' }, // Lavender
    { fill: '#d8b4fe', stroke: '#c084fc', glow: 'rgba(216, 180, 254, 0.4)' }, // Lilac
    { fill: '#fca5a5', stroke: '#f87171', glow: 'rgba(252, 165, 165, 0.4)' }, // Coral
  ],
  powerups: {
    wide: '#7dd3fc',
    multi: '#fbbf94',
    slow: '#6ee7b7',
  },
  particles: ['#fda4af', '#fbbf94', '#fde68a', '#6ee7b7', '#7dd3fc', '#c4b5fd', '#d8b4fe'],
};

// ==========================================
// DIFFICULTY SETTINGS
// ==========================================
const DIFFICULTY = {
  easy: {
    ballSpeed: 4,
    paddleWidth: 130,
    paddleSpeed: 8,
    lives: 5,
    brickRows: 4,
    brickCols: 8,
    powerupChance: 0.25,
  },
  medium: {
    ballSpeed: 5.5,
    paddleWidth: 110,
    paddleSpeed: 7,
    lives: 3,
    brickRows: 5,
    brickCols: 9,
    powerupChance: 0.18,
  },
  hard: {
    ballSpeed: 7,
    paddleWidth: 90,
    paddleSpeed: 6,
    lives: 2,
    brickRows: 6,
    brickCols: 10,
    powerupChance: 0.12,
  },
};

// ==========================================
// GAME STATE
// ==========================================
let gameState = 'idle'; // idle, running, paused, won, lost
let score = 0;
let highScore = parseInt(localStorage.getItem('breakout_highscore')) || 0;
let lives = 3;
let level = 1;
let combo = 0;
let comboTimer = 0;
let animationId = null;
let lastTime = 0;
let deltaTime = 0;

// Input tracking
const keys = {};
let mouseX = CANVAS_WIDTH / 2;
let useMouseControl = false;

// Game objects
let paddle = {};
let balls = [];
let bricks = [];
let particles = [];
let powerups = [];
let activePowerups = { wide: 0, multi: 0, slow: 0 };
let trailPoints = [];

// Audio context for sound effects
let audioCtx = null;

// ==========================================
// SOUND EFFECTS (Web Audio API)
// ==========================================

/** Initialize audio context on user interaction */
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

/** Play a bounce sound effect */
function playBounce() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.08);
  gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.1);
}

/** Play a brick break sound effect */
function playBreak() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'square';
  osc.frequency.setValueAtTime(800, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.15);
  gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.15);
}

/** Play a power-up collect sound */
function playPowerup() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(400, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(900, audioCtx.currentTime + 0.2);
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.25);
}

/** Play a life lost sound */
function playLifeLost() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(400, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.4);
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.5);
}

/** Play a win fanfare */
function playWin() {
  if (!audioCtx) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime + i * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.12 + 0.3);
    osc.start(audioCtx.currentTime + i * 0.12);
    osc.stop(audioCtx.currentTime + i * 0.12 + 0.3);
  });
}

// ==========================================
// GAME INITIALIZATION
// ==========================================

/** Get the current difficulty settings, adjusted for level */
function getDiffSettings() {
  const base = DIFFICULTY[difficultySelect.value];
  return {
    ...base,
    ballSpeed: base.ballSpeed + (level - 1) * 0.5,
    brickRows: Math.min(base.brickRows + Math.floor((level - 1) / 2), 8),
  };
}

/** Initialize / reset the entire game */
function initGame() {
  const diff = getDiffSettings();

  score = 0;
  lives = diff.lives;
  combo = 0;
  comboTimer = 0;
  particles = [];
  powerups = [];
  activePowerups = { wide: 0, multi: 0, slow: 0 };
  trailPoints = [];

  // Paddle
  paddle = {
    x: CANVAS_WIDTH / 2 - diff.paddleWidth / 2,
    y: CANVAS_HEIGHT - 45,
    width: diff.paddleWidth,
    baseWidth: diff.paddleWidth,
    height: 16,
    speed: diff.paddleSpeed,
    targetX: CANVAS_WIDTH / 2 - diff.paddleWidth / 2,
  };

  // Balls
  balls = [];
  createBall();

  // Bricks
  createBricks(diff.brickRows, diff.brickCols);

  // Update UI
  updateScoreUI();
  updateLivesUI();
  updateComboUI();
  updatePowerupUI();
  levelDisplay.textContent = level;

  // Show overlay
  showOverlay('Ready? 🎮', 'Press Start or Space to begin');
}

/** Create a new ball at the paddle */
function createBall(x, y, dx, dy) {
  const diff = getDiffSettings();
  const speed = diff.ballSpeed;
  const ball = {
    x: x || CANVAS_WIDTH / 2,
    y: y || paddle.y - 12,
    radius: 9,
    dx: dx || speed * (Math.random() > 0.5 ? 1 : -1) * 0.7,
    dy: dy || -speed,
    speed: speed,
    attached: !x, // attached to paddle if no position given
  };
  balls.push(ball);
  return ball;
}

/** Generate the brick grid */
function createBricks(rows, cols) {
  bricks = [];
  const brickPadding = 6;
  const totalPaddingX = brickPadding * (cols + 1);
  const brickWidth = (CANVAS_WIDTH - totalPaddingX) / cols;
  const brickHeight = 26;
  const topOffset = 60;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const colorIdx = r % COLORS.brickRows.length;
      bricks.push({
        x: brickPadding + c * (brickWidth + brickPadding),
        y: topOffset + r * (brickHeight + brickPadding),
        width: brickWidth,
        height: brickHeight,
        alive: true,
        color: COLORS.brickRows[colorIdx],
        row: r,
        col: c,
        // Animation state
        opacity: 1,
        scale: 1,
        shakeX: 0,
        shakeY: 0,
      });
    }
  }
}

// ==========================================
// GAME LOOP
// ==========================================

/** Start the game */
function startGame() {
  if (gameState === 'running') return;
  initAudio();
  gameState = 'running';
  hideOverlay();
  startBtn.disabled = true;
  pauseBtn.disabled = false;

  // Launch the ball
  balls.forEach((ball) => {
    if (ball.attached) {
      ball.attached = false;
      const diff = getDiffSettings();
      ball.dx = diff.ballSpeed * (Math.random() > 0.5 ? 0.7 : -0.7);
      ball.dy = -diff.ballSpeed;
    }
  });

  lastTime = performance.now();
  animationId = requestAnimationFrame(gameLoop);
}

/** Pause / resume the game */
function togglePause() {
  if (gameState === 'running') {
    gameState = 'paused';
    pauseBtn.textContent = '▶ Resume';
    showOverlay('Paused ⏸', 'Press P or Resume to continue');
    cancelAnimationFrame(animationId);
  } else if (gameState === 'paused') {
    gameState = 'running';
    pauseBtn.textContent = '⏸ Pause';
    hideOverlay();
    lastTime = performance.now();
    animationId = requestAnimationFrame(gameLoop);
  }
}

/** Main game loop */
function gameLoop(timestamp) {
  if (gameState !== 'running') return;

  deltaTime = Math.min((timestamp - lastTime) / 16.67, 3); // Normalize to ~60fps, cap for tab switches
  lastTime = timestamp;

  update(deltaTime);
  draw();

  animationId = requestAnimationFrame(gameLoop);
}

// ==========================================
// UPDATE LOGIC
// ==========================================

/** Main update function called each frame */
function update(dt) {
  movePaddle(dt);
  moveBalls(dt);
  detectCollisions();
  updateParticles(dt);
  updatePowerups(dt);
  updatePowerupTimers(dt);
  updateComboTimer(dt);
  updateTrail();
  checkWinCondition();
}

/** Move the paddle based on input */
function movePaddle(dt) {
  const speed = paddle.speed * dt;

  if (useMouseControl) {
    // Smooth mouse follow
    const targetX = mouseX - paddle.width / 2;
    paddle.x += (targetX - paddle.x) * 0.15 * dt;
  } else {
    if (keys['ArrowLeft'] || keys['KeyA']) {
      paddle.x -= speed;
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
      paddle.x += speed;
    }
  }

  // Clamp paddle within canvas
  paddle.x = Math.max(0, Math.min(CANVAS_WIDTH - paddle.width, paddle.x));

  // Update attached balls
  balls.forEach((ball) => {
    if (ball.attached) {
      ball.x = paddle.x + paddle.width / 2;
      ball.y = paddle.y - ball.radius - 2;
    }
  });
}

/** Move all balls */
function moveBalls(dt) {
  const slowFactor = activePowerups.slow > 0 ? 0.5 : 1;

  balls.forEach((ball) => {
    if (ball.attached) return;

    ball.x += ball.dx * dt * slowFactor;
    ball.y += ball.dy * dt * slowFactor;

    // Wall collisions
    // Left wall
    if (ball.x - ball.radius <= 0) {
      ball.x = ball.radius;
      ball.dx = Math.abs(ball.dx);
      playBounce();
    }
    // Right wall
    if (ball.x + ball.radius >= CANVAS_WIDTH) {
      ball.x = CANVAS_WIDTH - ball.radius;
      ball.dx = -Math.abs(ball.dx);
      playBounce();
    }
    // Top wall
    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius;
      ball.dy = Math.abs(ball.dy);
      playBounce();
    }

    // Bottom - life lost
    if (ball.y + ball.radius > CANVAS_HEIGHT + 20) {
      ball.dead = true;
    }
  });

  // Remove dead balls
  const aliveBalls = balls.filter((b) => !b.dead);

  if (aliveBalls.length === 0 && gameState === 'running') {
    // Lost a life
    lives--;
    updateLivesUI();
    playLifeLost();
    combo = 0;
    updateComboUI();

    if (lives <= 0) {
      endGame(false);
    } else {
      // Reset ball on paddle
      balls = [];
      createBall();
      showOverlay(`${lives} ${lives === 1 ? 'Life' : 'Lives'} Left 💔`, 'Press Space to launch');
      gameState = 'paused';
      pauseBtn.textContent = '▶ Resume';

      // Auto-resume on space
      const handler = (e) => {
        if (e.code === 'Space') {
          e.preventDefault();
          document.removeEventListener('keydown', handler);
          balls.forEach((b) => {
            b.attached = false;
            const diff = getDiffSettings();
            b.dx = diff.ballSpeed * (Math.random() > 0.5 ? 0.7 : -0.7);
            b.dy = -diff.ballSpeed;
          });
          gameState = 'running';
          pauseBtn.textContent = '⏸ Pause';
          hideOverlay();
          lastTime = performance.now();
          animationId = requestAnimationFrame(gameLoop);
        }
      };
      document.addEventListener('keydown', handler);
    }
  } else {
    balls = aliveBalls;
  }
}

/** Detect all collisions */
function detectCollisions() {
  balls.forEach((ball) => {
    if (ball.attached) return;

    // Ball vs Paddle
    detectPaddleCollision(ball);

    // Ball vs Bricks
    detectBrickCollisions(ball);
  });
}

/** Handle ball-paddle collision with angle-based reflection */
function detectPaddleCollision(ball) {
  if (ball.dy < 0) return; // Only check when ball is moving down

  const px = paddle.x;
  const py = paddle.y;
  const pw = paddle.width;
  const ph = paddle.height;

  // Check collision box
  if (
    ball.x + ball.radius > px &&
    ball.x - ball.radius < px + pw &&
    ball.y + ball.radius > py &&
    ball.y - ball.radius < py + ph
  ) {
    // Calculate hit position (0 = left edge, 1 = right edge)
    const hitPos = (ball.x - px) / pw;
    // Map to angle (-60° to 60°)
    const angle = (hitPos - 0.5) * Math.PI * 0.67;

    const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
    ball.dx = speed * Math.sin(angle);
    ball.dy = -speed * Math.cos(angle);

    // Ensure minimum vertical speed
    if (Math.abs(ball.dy) < 1.5) {
      ball.dy = ball.dy < 0 ? -1.5 : 1.5;
    }

    // Push ball above paddle
    ball.y = py - ball.radius - 1;

    playBounce();

    // Paddle hit particles
    for (let i = 0; i < 5; i++) {
      spawnParticle(ball.x, ball.y + ball.radius, COLORS.paddle, 'small');
    }
  }
}

/** Handle ball-brick collisions */
function detectBrickCollisions(ball) {
  for (let i = 0; i < bricks.length; i++) {
    const brick = bricks[i];
    if (!brick.alive) continue;

    // AABB collision test
    const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
    const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
    const distX = ball.x - closestX;
    const distY = ball.y - closestY;
    const distSq = distX * distX + distY * distY;

    if (distSq <= ball.radius * ball.radius) {
      // Determine collision side
      const overlapLeft = ball.x + ball.radius - brick.x;
      const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
      const overlapTop = ball.y + ball.radius - brick.y;
      const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);

      const minOverlapX = Math.min(overlapLeft, overlapRight);
      const minOverlapY = Math.min(overlapTop, overlapBottom);

      if (minOverlapX < minOverlapY) {
        ball.dx = -ball.dx;
        // Push ball out
        ball.x += ball.dx > 0 ? minOverlapX : -minOverlapX;
      } else {
        ball.dy = -ball.dy;
        // Push ball out
        ball.y += ball.dy > 0 ? minOverlapY : -minOverlapY;
      }

      // Destroy brick
      brick.alive = false;

      // Score
      combo++;
      comboTimer = 120; // ~2 seconds at 60fps
      const comboMultiplier = Math.min(combo, 10);
      const points = 10 * comboMultiplier;
      score += points;
      updateScoreUI();
      updateComboUI();

      // Particles
      spawnBrickParticles(brick);

      // Sound
      playBreak();

      // Maybe spawn power-up
      maybeSpawnPowerup(brick);

      // Only break one brick per ball per frame to avoid tunneling
      break;
    }
  }
}

/** Check if all bricks are cleared */
function checkWinCondition() {
  const remaining = bricks.filter((b) => b.alive).length;
  if (remaining === 0 && gameState === 'running') {
    // Level complete!
    level++;
    if (level > 5) {
      // Beat all levels!
      endGame(true);
    } else {
      // Next level
      levelDisplay.textContent = level;
      const diff = getDiffSettings();
      createBricks(diff.brickRows, diff.brickCols);
      balls = [];
      createBall();
      powerups = [];
      activePowerups = { wide: 0, multi: 0, slow: 0 };
      paddle.width = diff.paddleWidth;
      paddle.baseWidth = diff.paddleWidth;
      updatePowerupUI();
      showOverlay(`Level ${level} 🌟`, 'Press Space to continue');
      gameState = 'paused';
      pauseBtn.textContent = '▶ Resume';
      playWin();

      const handler = (e) => {
        if (e.code === 'Space') {
          e.preventDefault();
          document.removeEventListener('keydown', handler);
          balls.forEach((b) => {
            b.attached = false;
            const d = getDiffSettings();
            b.dx = d.ballSpeed * (Math.random() > 0.5 ? 0.7 : -0.7);
            b.dy = -d.ballSpeed;
          });
          gameState = 'running';
          pauseBtn.textContent = '⏸ Pause';
          hideOverlay();
          lastTime = performance.now();
          animationId = requestAnimationFrame(gameLoop);
        }
      };
      document.addEventListener('keydown', handler);
    }
  }
}

/** End the game (win or lose) */
function endGame(won) {
  gameState = won ? 'won' : 'lost';
  cancelAnimationFrame(animationId);

  // Update high score
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('breakout_highscore', highScore);
    highscoreDisplay.textContent = highScore;
  }

  if (won) {
    playWin();
    showOverlay('You Win! 🎉', `Final Score: ${score} · High Score: ${highScore}`);
    // Celebration particles
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * CANVAS_WIDTH;
      const y = Math.random() * CANVAS_HEIGHT * 0.5;
      spawnParticle(x, y, COLORS.particles[Math.floor(Math.random() * COLORS.particles.length)], 'large');
    }
  } else {
    playLifeLost();
    showOverlay('Game Over 💔', `Score: ${score} · High Score: ${highScore}`);
  }

  startBtn.disabled = false;
  startBtn.textContent = '▶ Start';
  pauseBtn.disabled = true;
  pauseBtn.textContent = '⏸ Pause';

  // Continue drawing for particles
  const drawLoop = () => {
    if (gameState === 'won' || gameState === 'lost') {
      updateParticles(1);
      draw();
      if (particles.length > 0) {
        requestAnimationFrame(drawLoop);
      }
    }
  };
  drawLoop();
}

/** Reset ball to paddle */
function resetBall() {
  balls = [];
  createBall();
}

// ==========================================
// PARTICLES
// ==========================================

/** Spawn a single particle */
function spawnParticle(x, y, color, size = 'medium') {
  const sizeMap = { small: 2, medium: 4, large: 6 };
  particles.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 6,
    vy: (Math.random() - 0.5) * 6 - 2,
    radius: sizeMap[size] * (0.5 + Math.random()),
    color,
    life: 1,
    decay: 0.015 + Math.random() * 0.02,
    gravity: 0.05,
  });
}

/** Spawn particles when a brick breaks */
function spawnBrickParticles(brick) {
  const cx = brick.x + brick.width / 2;
  const cy = brick.y + brick.height / 2;
  const count = 12;

  for (let i = 0; i < count; i++) {
    spawnParticle(
      cx + (Math.random() - 0.5) * brick.width,
      cy + (Math.random() - 0.5) * brick.height,
      brick.color.fill,
      'medium'
    );
  }
}

/** Update all particles */
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.life -= p.decay * dt;

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

// ==========================================
// POWER-UPS
// ==========================================

/** Maybe spawn a falling power-up from a destroyed brick */
function maybeSpawnPowerup(brick) {
  const diff = getDiffSettings();
  if (Math.random() > diff.powerupChance) return;

  const types = ['wide', 'multi', 'slow'];
  const type = types[Math.floor(Math.random() * types.length)];
  const colors = { wide: COLORS.powerups.wide, multi: COLORS.powerups.multi, slow: COLORS.powerups.slow };
  const labels = { wide: '↔', multi: '⚬⚬', slow: '🐢' };

  powerups.push({
    x: brick.x + brick.width / 2,
    y: brick.y + brick.height / 2,
    width: 30,
    height: 18,
    vy: 2,
    type,
    color: colors[type],
    label: labels[type],
    alive: true,
  });
}

/** Update falling power-ups */
function updatePowerups(dt) {
  for (let i = powerups.length - 1; i >= 0; i--) {
    const pu = powerups[i];
    pu.y += pu.vy * dt;

    // Check paddle collision
    if (
      pu.x + pu.width / 2 > paddle.x &&
      pu.x - pu.width / 2 < paddle.x + paddle.width &&
      pu.y + pu.height / 2 > paddle.y &&
      pu.y - pu.height / 2 < paddle.y + paddle.height
    ) {
      activatePowerup(pu.type);
      powerups.splice(i, 1);
      playPowerup();
      continue;
    }

    // Off screen
    if (pu.y > CANVAS_HEIGHT + 20) {
      powerups.splice(i, 1);
    }
  }
}

/** Activate a power-up effect */
function activatePowerup(type) {
  const duration = 600; // ~10 seconds at 60fps

  switch (type) {
    case 'wide':
      activePowerups.wide = duration;
      paddle.width = paddle.baseWidth * 1.5;
      // Re-clamp paddle position
      paddle.x = Math.min(paddle.x, CANVAS_WIDTH - paddle.width);
      break;

    case 'multi':
      activePowerups.multi = duration;
      // Add two extra balls
      if (balls.length > 0 && !balls[0].attached) {
        const b = balls[0];
        createBall(b.x, b.y, b.speed * 0.7, -b.speed);
        createBall(b.x, b.y, -b.speed * 0.7, -b.speed);
      }
      break;

    case 'slow':
      activePowerups.slow = duration;
      break;
  }

  updatePowerupUI();
}

/** Countdown power-up timers */
function updatePowerupTimers(dt) {
  let changed = false;

  if (activePowerups.wide > 0) {
    activePowerups.wide -= dt;
    if (activePowerups.wide <= 0) {
      activePowerups.wide = 0;
      paddle.width = paddle.baseWidth;
      paddle.x = Math.min(paddle.x, CANVAS_WIDTH - paddle.width);
      changed = true;
    }
  }

  if (activePowerups.multi > 0) {
    activePowerups.multi -= dt;
    if (activePowerups.multi <= 0) {
      activePowerups.multi = 0;
      changed = true;
    }
  }

  if (activePowerups.slow > 0) {
    activePowerups.slow -= dt;
    if (activePowerups.slow <= 0) {
      activePowerups.slow = 0;
      changed = true;
    }
  }

  if (changed) updatePowerupUI();

  // Update timer text
  if (activePowerups.wide > 0) wideTimer.textContent = Math.ceil(activePowerups.wide / 60) + 's';
  if (activePowerups.multi > 0) multiTimer.textContent = Math.ceil(activePowerups.multi / 60) + 's';
  if (activePowerups.slow > 0) slowTimer.textContent = Math.ceil(activePowerups.slow / 60) + 's';
}

/** Update power-up indicator UI */
function updatePowerupUI() {
  powerupWide.classList.toggle('active', activePowerups.wide > 0);
  powerupMulti.classList.toggle('active', activePowerups.multi > 0);
  powerupSlow.classList.toggle('active', activePowerups.slow > 0);

  if (activePowerups.wide <= 0) wideTimer.textContent = '';
  if (activePowerups.multi <= 0) multiTimer.textContent = '';
  if (activePowerups.slow <= 0) slowTimer.textContent = '';
}

// ==========================================
// BALL TRAIL
// ==========================================

/** Update the ball trail effect */
function updateTrail() {
  balls.forEach((ball) => {
    if (!ball.attached) {
      trailPoints.push({ x: ball.x, y: ball.y, life: 1 });
    }
  });

  for (let i = trailPoints.length - 1; i >= 0; i--) {
    trailPoints[i].life -= 0.06;
    if (trailPoints[i].life <= 0) {
      trailPoints.splice(i, 1);
    }
  }

  // Cap trail length
  if (trailPoints.length > 50) {
    trailPoints.splice(0, trailPoints.length - 50);
  }
}

// ==========================================
// COMBO
// ==========================================

/** Update combo timer */
function updateComboTimer(dt) {
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) {
      combo = 0;
      updateComboUI();
    }
  }
}

// ==========================================
// DRAWING
// ==========================================

/** Main draw function */
function draw() {
  // Clear canvas
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Background gradient
  drawBackground();

  // Draw order: trail → bricks → powerups → particles → ball → paddle
  drawTrail();
  drawBricks();
  drawPowerups();
  drawParticles();
  drawBalls();
  drawPaddle();
}

/** Draw the canvas background */
function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, '#231536');
  grad.addColorStop(1, '#1a1025');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle grid pattern
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = 0; x < CANVAS_WIDTH; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y < CANVAS_HEIGHT; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
}

/** Draw the ball trail */
function drawTrail() {
  trailPoints.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5 * pt.life, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(196, 181, 253, ${0.2 * pt.life})`;
    ctx.fill();
  });
}

/** Draw all bricks */
function drawBricks() {
  bricks.forEach((brick) => {
    if (!brick.alive) return;

    ctx.save();
    const cx = brick.x + brick.width / 2;
    const cy = brick.y + brick.height / 2;
    ctx.translate(cx + brick.shakeX, cy + brick.shakeY);
    ctx.scale(brick.scale, brick.scale);

    const r = 6; // border radius

    // Glow
    ctx.shadowColor = brick.color.glow;
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    // Brick body
    ctx.beginPath();
    ctx.roundRect(-brick.width / 2, -brick.height / 2, brick.width, brick.height, r);
    ctx.fillStyle = brick.color.fill;
    ctx.fill();

    // Subtle top highlight
    ctx.shadowBlur = 0;
    const highlight = ctx.createLinearGradient(0, -brick.height / 2, 0, brick.height / 2);
    highlight.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    highlight.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
    highlight.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
    ctx.fillStyle = highlight;
    ctx.fill();

    // Border
    ctx.strokeStyle = brick.color.stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  });
}

/** Draw the paddle */
function drawPaddle() {
  const { x, y, width, height } = paddle;
  const r = height / 2;

  // Glow
  ctx.shadowColor = COLORS.paddleGlow;
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 0;

  // Paddle body with gradient
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, r);
  const paddleGrad = ctx.createLinearGradient(x, y, x, y + height);
  paddleGrad.addColorStop(0, '#d8ccff');
  paddleGrad.addColorStop(0.5, '#c4b5fd');
  paddleGrad.addColorStop(1, '#a78bfa');
  ctx.fillStyle = paddleGrad;
  ctx.fill();

  // Top shine
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 2, width - 8, height / 3, r / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fill();

  ctx.shadowBlur = 0;
}

/** Draw all balls */
function drawBalls() {
  balls.forEach((ball) => {
    const { x, y, radius } = ball;

    // Outer glow
    ctx.shadowColor = COLORS.ballGlow;
    ctx.shadowBlur = 25;

    // Ball gradient
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    const ballGrad = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, radius);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.5, '#f1e8ff');
    ballGrad.addColorStop(1, '#c4b5fd');
    ctx.fillStyle = ballGrad;
    ctx.fill();

    ctx.shadowBlur = 0;

    // Inner highlight
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, radius * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();
  });
}

/** Draw falling power-ups */
function drawPowerups() {
  powerups.forEach((pu) => {
    ctx.save();
    ctx.translate(pu.x, pu.y);

    // Glow
    ctx.shadowColor = pu.color;
    ctx.shadowBlur = 15;

    // Capsule shape
    ctx.beginPath();
    ctx.roundRect(-pu.width / 2, -pu.height / 2, pu.width, pu.height, 9);
    ctx.fillStyle = pu.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Label
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1a1025';
    ctx.font = 'bold 10px Outfit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.label, 0, 0);

    ctx.restore();
  });
}

/** Draw all particles */
function drawParticles() {
  particles.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life;
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

// ==========================================
// UI UPDATES
// ==========================================

/** Update the score display */
function updateScoreUI() {
  scoreDisplay.textContent = score;
  highscoreDisplay.textContent = highScore;

  // Pop animation
  scoreDisplay.classList.remove('score-pop');
  void scoreDisplay.offsetWidth; // Force reflow
  scoreDisplay.classList.add('score-pop');
}

/** Update the lives display */
function updateLivesUI() {
  const maxLives = getDiffSettings().lives;
  let heartsHtml = '';
  for (let i = 0; i < maxLives; i++) {
    heartsHtml += `<span class="heart${i >= lives ? ' lost' : ''}">♥</span>`;
  }
  livesDisplay.innerHTML = heartsHtml;
}

/** Update the combo display */
function updateComboUI() {
  const multiplier = Math.min(combo, 10);
  comboDisplay.textContent = `x${multiplier || 1}`;

  if (combo > 1) {
    comboDisplay.classList.remove('score-pop');
    void comboDisplay.offsetWidth;
    comboDisplay.classList.add('score-pop');
  }
}

/** Show the overlay with a message */
function showOverlay(title, message) {
  overlayTitle.textContent = title;
  overlayMessage.textContent = message;
  overlay.classList.remove('hidden');
}

/** Hide the overlay */
function hideOverlay() {
  overlay.classList.add('hidden');
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Keyboard input
document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  useMouseControl = false;

  if (e.code === 'Space') {
    e.preventDefault();
    if (gameState === 'idle' || gameState === 'won' || gameState === 'lost') {
      level = 1;
      initGame();
      startGame();
    }
  }

  if (e.code === 'KeyP') {
    if (gameState === 'running' || gameState === 'paused') {
      togglePause();
    }
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mouse input
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  mouseX = (e.clientX - rect.left) * scaleX;
  useMouseControl = true;
});

// Touch input for mobile
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  mouseX = (e.touches[0].clientX - rect.left) * scaleX;
  useMouseControl = true;
}, { passive: false });

// Button events
startBtn.addEventListener('click', () => {
  initAudio();
  if (gameState === 'idle' || gameState === 'won' || gameState === 'lost') {
    level = 1;
    initGame();
    startGame();
  } else if (gameState === 'paused') {
    togglePause();
  }
});

pauseBtn.addEventListener('click', () => {
  if (gameState === 'running' || gameState === 'paused') {
    togglePause();
  }
});

restartBtn.addEventListener('click', () => {
  initAudio();
  cancelAnimationFrame(animationId);
  level = 1;
  gameState = 'idle';
  initGame();
  startBtn.disabled = false;
  startBtn.textContent = '▶ Start';
  pauseBtn.disabled = true;
  pauseBtn.textContent = '⏸ Pause';
});

difficultySelect.addEventListener('change', () => {
  if (gameState === 'idle' || gameState === 'won' || gameState === 'lost') {
    level = 1;
    initGame();
  }
});

// ==========================================
// INITIALIZATION
// ==========================================

// Load high score
highscoreDisplay.textContent = highScore;

// Init game on load
initGame();