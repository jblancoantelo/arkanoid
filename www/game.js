(() => {
  'use strict';

  const LOGICAL_WIDTH = 480;
  const LOGICAL_HEIGHT = 760;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const scoreEl = document.getElementById('score-val');
  const highEl = document.getElementById('high-val');
  const levelEl = document.getElementById('level-val');
  const livesEl = document.getElementById('lives-val');

  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySubtitle = document.getElementById('overlay-subtitle');
  const overlayStats = document.getElementById('overlay-stats');
  const configPanel = document.getElementById('config-panel');
  const cfgInfiniteLives = document.getElementById('cfg-infinite-lives');
  const cfgLevel = document.getElementById('cfg-level');
  const cfgLevelDec = document.getElementById('cfg-level-dec');
  const cfgLevelInc = document.getElementById('cfg-level-inc');
  const cfgWeapons = document.getElementById('cfg-weapons');
  const presetCombo = document.getElementById('preset-combo');
  const presetAll = document.getElementById('preset-all');
  const presetNone = document.getElementById('preset-none');
  const btnCfgSave = document.getElementById('btn-cfg-save');
  const btnCfgLoad = document.getElementById('btn-cfg-load');
  const cfgFileInput = document.getElementById('cfg-file-input');
  const cfgStatus = document.getElementById('cfg-status');
  const btnStart = document.getElementById('btn-start');
  const btnMenu = document.getElementById('btn-menu');
  const btnPause = document.getElementById('btn-pause');
  const btnSound = document.getElementById('btn-sound');

  const STORAGE_KEY = 'arkanoid_neon_highscore_v1';
  const CONFIG_STORAGE_KEY = 'arkanoid_neon_config_v1';
  const CONFIG_FILE_NAME = 'arkanoid-config.json';
  const ALLOWED_WEAPONS = ['E', 'L', 'M', 'S', 'C'];

  const DEFAULT_CONFIG = {
    infiniteLives: false,
    startLevel: 1,
    defaultWeapons: []
  };

  function normalizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const lvl = Math.max(1, Math.min(50, Math.floor(Number(src.startLevel) || 1)));
    const weapons = Array.isArray(src.defaultWeapons)
      ? [...new Set(src.defaultWeapons.filter((w) => ALLOWED_WEAPONS.includes(w)))]
      : [];
    return {
      infiniteLives: Boolean(src.infiniteLives),
      startLevel: lvl,
      defaultWeapons: weapons
    };
  }

  let config = normalizeConfig(DEFAULT_CONFIG);
  let statusTimer = null;

  function showCfgStatus(msg) {
    if (!cfgStatus) return;
    cfgStatus.textContent = msg;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      if (cfgStatus.textContent === msg) cfgStatus.textContent = '';
    }, 3200);
  }

  function getCapacitorFilesystem() {
    const cap = window.Capacitor;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
      return cap.Plugins && cap.Plugins.Filesystem ? cap.Plugins.Filesystem : null;
    }
    return null;
  }

  function syncConfigUI() {
    cfgInfiniteLives.checked = config.infiniteLives;
    cfgLevel.value = String(config.startLevel);
    cfgWeapons.querySelectorAll('.weapon-chip').forEach((chip) => {
      const code = chip.dataset.weapon;
      const active = config.defaultWeapons.includes(code);
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
  }

  function saveConfigToLocalStorage() {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config, null, 2));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  async function saveConfigToNativeFile(silent = false) {
    const fs = getCapacitorFilesystem();
    if (!fs) return false;
    try {
      await fs.writeFile({
        path: CONFIG_FILE_NAME,
        data: JSON.stringify(config, null, 2),
        directory: 'DATA',
        encoding: 'utf8',
        recursive: true
      });
      if (!silent) showCfgStatus(`Guardado en ${CONFIG_FILE_NAME}`);
      return true;
    } catch (_) {
      if (!silent) showCfgStatus('No se pudo guardar el fichero local');
      return false;
    }
  }

  async function loadConfigFromNativeFile() {
    const fs = getCapacitorFilesystem();
    if (!fs) return null;
    try {
      const res = await fs.readFile({
        path: CONFIG_FILE_NAME,
        directory: 'DATA',
        encoding: 'utf8'
      });
      if (res && typeof res.data === 'string') {
        return normalizeConfig(JSON.parse(res.data));
      }
    } catch (_) {
      // File may not exist yet on first run
    }
    return null;
  }

  function downloadConfigFile() {
    const json = JSON.stringify(config, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = CONFIG_FILE_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showCfgStatus(`Descargado ${CONFIG_FILE_NAME}`);
  }

  function persistConfig(statusMsg = '') {
    config = normalizeConfig(config);
    saveConfigToLocalStorage();
    saveConfigToNativeFile(true);
    syncConfigUI();
    updateHUD();
    if (statusMsg) showCfgStatus(statusMsg);
  }

  async function initConfig() {
    const fromStorage = (() => {
      try {
        const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
        return raw ? normalizeConfig(JSON.parse(raw)) : null;
      } catch (_) {
        return null;
      }
    })();

    const fromFile = await loadConfigFromNativeFile();
    if (fromFile) {
      config = fromFile;
      saveConfigToLocalStorage();
      showCfgStatus(`Config cargada de ${CONFIG_FILE_NAME}`);
    } else if (fromStorage) {
      config = fromStorage;
    }
    syncConfigUI();
    updateHUD();
  }

  // --- Web Audio Synthesizer (zero external assets, works offline) ---
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, duration, type = 'square', gain = 0.08, slideTo = null) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const vol = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      vol.gain.setValueAtTime(gain, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(vol);
      vol.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    paddle() { this.tone(360, 0.07, 'triangle', 0.1, 480); }
    wall() { this.tone(240, 0.05, 'sine', 0.06); }
    brick(hpLeft) { this.tone(hpLeft > 0 ? 520 : 680, 0.08, 'square', 0.06, hpLeft > 0 ? 440 : 900); }
    metal() { this.tone(920, 0.07, 'triangle', 0.08, 620); }
    laser() { this.tone(1100, 0.09, 'sawtooth', 0.05, 320); }
    powerup() {
      this.tone(523, 0.08, 'triangle', 0.09);
      setTimeout(() => this.tone(659, 0.08, 'triangle', 0.09), 65);
      setTimeout(() => this.tone(784, 0.12, 'triangle', 0.09), 130);
    }
    loseLife() { this.tone(300, 0.35, 'sawtooth', 0.1, 85); }
    levelClear() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.14, 'triangle', 0.1), i * 95);
      });
    }
  }

  const sfx = new SoundFX();

  // Brick legend:
  // '.' empty, 'R' red(50), 'O' orange(60), 'Y' yellow(70), 'G' green(80),
  // 'C' cyan(90), 'B' blue(100), 'P' purple(110), 'S' silver(2hp, 150), 'M' gold(indestructible)
  const BRICK_TYPES = {
    R: { color: '#ff3b6b', glow: '#ff3b6b', hp: 1, score: 50 },
    O: { color: '#ff8c2b', glow: '#ff8c2b', hp: 1, score: 60 },
    Y: { color: '#ffd93d', glow: '#ffd93d', hp: 1, score: 70 },
    G: { color: '#38ef7d', glow: '#38ef7d', hp: 1, score: 80 },
    C: { color: '#00e5ff', glow: '#00e5ff', hp: 1, score: 90 },
    B: { color: '#4d7cff', glow: '#4d7cff', hp: 1, score: 100 },
    P: { color: '#c74dff', glow: '#c74dff', hp: 1, score: 110 },
    S: { color: '#b9c6d8', glow: '#e2ecff', hp: 2, score: 150 },
    M: { color: '#f5b82e', glow: '#ffe17d', hp: Infinity, score: 0 }
  };

  const LEVELS = [
    [
      'SSSSSSSSSS',
      'RRRRRRRRRR',
      'OOOOOOOOOO',
      'YYYYYYYYYY',
      'GGGGGGGGGG',
      'CCCCCCCCCC'
    ],
    [
      'P..PPPP..P',
      'P.SSSSSS.P',
      'B.CCCCCC.B',
      'B.GGGGGG.B',
      'O.YYYYYY.O',
      'S.RRRRRR.S',
      'M..MMMM..M'
    ],
    [
      '..CCCCCC..',
      '.CCCCCCCC.',
      'BBSSSSSSBB',
      'BBMMMMMMBB',
      'GGGGGGGGGG',
      '.YYYYYYYY.',
      '..RRRRRR..'
    ],
    [
      'M.P.P.P.P.',
      '.S.B.B.B.S',
      'C.C.S.C.C.',
      '.G.G.G.G.G',
      'Y.Y.M.Y.Y.',
      '.O.O.O.O.O',
      'R.R.S.R.R.'
    ],
    [
      'SSSSSSSSSS',
      'SMCCCCCCMS',
      'SMGGGGGGMS',
      'SMYYYYYYMS',
      'SMOOOOOOMS',
      'SMRRRRRRMS',
      'SS..MM..SS'
    ],
    // Nivel 6: Corazón Neón
    [
      '.RR....RR.',
      'RRRR..RRRR',
      'ROOORROOOR',
      'RYYYYYYYYR',
      '.RGGGGGGR.',
      '..RCCCCR..',
      '...RBBR...',
      '....PP....'
    ],
    // Nivel 7: Ajedrez Blindado
    [
      'S.P.S.P.S.',
      '.B.S.B.S.B',
      'C.S.C.S.C.',
      '.G.S.G.S.G',
      'Y.S.Y.S.Y.',
      '.O.S.O.S.O',
      'R.S.R.S.R.',
      'M..M..M..M'
    ],
    // Nivel 8: Laberinto Neón
    [
      'MMMMMMMMMM',
      'MCCCCCCCCM',
      'M.PPPPPP.M',
      'M.P.SS.P.M',
      'M.P.YY.P.M',
      'M.BBBBBB.M',
      'MGGGGGGGGM',
      'O..RRRR..O'
    ],
    // Nivel 9: Pirámide Dorada
    [
      '....SS....',
      '...SRRS...',
      '..SOOOOS..',
      '.SYYYYYYS.',
      'SGGGGGGGGS',
      'CCCCCCCCCC',
      'MBBBBBBBBM',
      '.M.PPPP.M.'
    ],
    // Nivel 10: Fortaleza Final
    [
      'SSMSSSSMSS',
      'SPPPPPPPPS',
      'SBBBBBBBBS',
      'SMCCCCCCMS',
      'SGGGGGGGGS',
      'SMYYYYYYMS',
      'SOOOOOOOOS',
      'SRR.MM.RRS'
    ],
    // Nivel 11: Cruce de Neones
    [
      'PP......PP',
      '.BB....BB.',
      '..CCCCCC..',
      '.SSSSSSSS.',
      '..GGGGGG..',
      '.YY....YY.',
      'RR......RR',
      '.M......M.'
    ],
    // Nivel 12: Filas que se mecen (filas alternas en movimiento horizontal)
    [
      '..RRRRRR..',
      '.YYYYYYYY.',
      '..GGGGGG..',
      '.CCCCCCCC.',
      '..BBBBBB..',
      '.PPPPPPPP.',
      '..SSSSSS..',
      '.M......M.'
    ],
    // Nivel 13: Ascensor Vertical (bloque inferior en movimiento vertical)
    [
      'SSSSSSSSSS',
      '.CCCCCCCC.',
      '..GGGGGG..',
      '..........',
      '..YYYYYY..',
      '..BBBBBB..',
      '..PPPPPP..',
      '..RRRRRR..'
    ],
    // Nivel 14: Diamante Roto
    [
      '....RR....',
      '...ROOR...',
      '..ROYYOR..',
      '.ROYGGYOR.',
      '.ROYGGYOR.',
      '..ROYYOR..',
      '...ROOR...',
      '....RR....'
    ],
    // Nivel 15: Órbita Doble (filas que se mecen y ascensor vertical)
    [
      'BBBBBBBBBB',
      '..........',
      '.CCCCCCCC.',
      '..........',
      '..SSSSSS..',
      '..YYYYYY..',
      '..PPPPPP..',
      '..RRRRRR..'
    ],
    // Nivel 16: Núcleo Galáctico (movimiento horizontal y vertical combinados)
    [
      'SSSSSSSSSS',
      '.PP....PP.',
      '..B.MM.B..',
      '..CCCCCC..',
      '..........',
      'RRRRRRRRRR',
      '.GGGGGGGG.',
      '..YYYYYY..'
    ]
  ];

  // Movimiento de ladrillos por nivel (clave = número de nivel dentro del ciclo).
  // Cada regla aplica a las filas indicadas: 'x' mece la fila en horizontal y 'y' la
  // desplaza en vertical. `phaseStep` desfasa las filas entre sí en los movimientos
  // horizontales; las filas que se mueven en vertical comparten fase para no solaparse.
  const LEVEL_MOTION = {
    12: [
      { rows: [0, 2, 4, 6], axis: 'x', amp: 44, period: 3.6, phase: 0, phaseStep: 0.9 },
      { rows: [1, 3, 5, 7], axis: 'x', amp: 30, period: 2.9, phase: 1.7, phaseStep: -1.1 }
    ],
    13: [
      { rows: [4, 5, 6, 7], axis: 'y', amp: 22, period: 3.4, phase: 0 }
    ],
    15: [
      { rows: [0], axis: 'x', amp: 14, period: 3.2, phase: 0 },
      { rows: [2], axis: 'x', amp: 34, period: 2.6, phase: 1.4 },
      { rows: [4, 5, 6, 7], axis: 'y', amp: 20, period: 3.6, phase: 0 }
    ],
    16: [
      { rows: [1], axis: 'x', amp: 28, period: 3.0, phase: 0.4 },
      { rows: [3], axis: 'x', amp: 40, period: 2.4, phase: 1.5 },
      { rows: [5, 6, 7], axis: 'y', amp: 18, period: 3.8, phase: 0 }
    ]
  };

  const POWERUP_DEFS = [
    { type: 'E', label: 'EXPAND', color: '#00e5ff' },
    { type: 'M', label: 'MULTI', color: '#38ef7d' },
    { type: 'L', label: 'LASER', color: '#ff3b6b' },
    { type: 'S', label: 'SLOW', color: '#ffd93d' },
    { type: 'C', label: 'CATCH', color: '#c74dff' },
    { type: 'B', label: '+LIFE', color: '#ff8c2b' }
  ];

  const state = {
    mode: 'menu', // menu | playing | paused | levelclear | gameover | victory
    score: 0,
    highScore: Number(localStorage.getItem(STORAGE_KEY) || 0),
    level: 1,
    lives: 3,
    levelTime: 0,
    shake: 0,
    keys: { left: false, right: false },
    paddle: {
      w: 94,
      baseW: 94,
      h: 16,
      x: (LOGICAL_WIDTH - 94) / 2,
      y: LOGICAL_HEIGHT - 54,
      speed: 520,
      laserTimer: 0,
      laserCooldown: 0,
      catchActive: false,
      expandTimer: 0,
      defaultExpand: false,
      defaultLaser: false,
      defaultCatch: false
    },
    balls: [],
    bricks: [],
    powerups: [],
    lasers: [],
    particles: [],
    popups: []
  };

  function resizeCanvas() {
    const container = document.getElementById('game-container');
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  }

  function updateHUD() {
    scoreEl.textContent = state.score;
    highEl.textContent = state.highScore;
    levelEl.textContent = state.level;
    livesEl.textContent = config.infiniteLives ? '∞' : state.lives;
  }

  function addScore(pts) {
    state.score += pts;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      localStorage.setItem(STORAGE_KEY, String(state.highScore));
    }
    updateHUD();
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 200;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function addPopup(x, y, text, color = '#ffffff') {
    state.popups.push({ x, y, text, color, life: 0.9 });
  }

  function hasDefaultWeapon(code) {
    return config.defaultWeapons.includes(code);
  }

  function resetPaddle() {
    const p = state.paddle;
    p.defaultExpand = hasDefaultWeapon('E');
    p.defaultLaser = hasDefaultWeapon('L');
    p.defaultCatch = hasDefaultWeapon('C');
    p.w = p.defaultExpand ? 136 : p.baseW;
    p.x = (LOGICAL_WIDTH - p.w) / 2;
    p.laserTimer = p.defaultLaser ? Infinity : 0;
    p.laserCooldown = 0;
    p.catchActive = p.defaultCatch;
    p.expandTimer = p.defaultExpand ? Infinity : 0;
  }

  function spawnBallOnPaddle() {
    const p = state.paddle;
    let baseSpeed = 350 + Math.min((state.level - 1) * 28, 160);
    if (hasDefaultWeapon('S')) {
      baseSpeed = Math.max(270, baseSpeed * 0.78);
    }
    state.balls = [{
      x: p.x + p.w / 2,
      y: p.y - 9,
      r: 8,
      vx: baseSpeed * 0.45,
      vy: -baseSpeed * 0.89,
      speed: baseSpeed,
      stuck: true,
      stuckOffset: 0,
      trail: [],
      pendingMulti: hasDefaultWeapon('M')
    }];
  }

  function loadLevel(levelNum) {
    state.bricks = [];
    state.powerups = [];
    state.lasers = [];
    state.levelTime = 0;
    const cycleIndex = (levelNum - 1) % LEVELS.length;
    const layout = LEVELS[cycleIndex];
    const motionRules = LEVEL_MOTION[cycleIndex + 1] || [];
    const rowMotion = new Map();
    for (const rule of motionRules) {
      for (const row of rule.rows) rowMotion.set(row, rule);
    }
    const cols = 10;
    const padX = 16;
    const gap = 5;
    const brickW = (LOGICAL_WIDTH - padX * 2 - gap * (cols - 1)) / cols;
    const brickH = 22;
    const startY = 64;

    const extraHp = Math.floor((levelNum - 1) / LEVELS.length);

    layout.forEach((rowStr, r) => {
      const rule = rowMotion.get(r);
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c];
        if (!ch || ch === '.') continue;
        const def = BRICK_TYPES[ch];
        if (!def) continue;
        const hp = Number.isFinite(def.hp) ? def.hp + extraHp : Infinity;
        const baseX = padX + c * (brickW + gap);
        const baseY = startY + r * (brickH + gap);
        const motion = rule
          ? {
              axis: rule.axis,
              amp: rule.amp,
              omega: (Math.PI * 2) / rule.period,
              phase: (rule.phase || 0) + (rule.phaseStep || 0) * r
            }
          : null;
        state.bricks.push({
          x: baseX,
          y: baseY,
          baseX,
          baseY,
          vx: 0,
          vy: 0,
          motion,
          w: brickW,
          h: brickH,
          color: def.color,
          glow: def.glow,
          hp,
          maxHp: hp,
          score: def.score,
          hitFlash: 0
        });
      }
    });

    resetPaddle();
    spawnBallOnPaddle();
    updateHUD();
  }

  function showOverlay(titleHtml, subtitle, btnText, statsHtml = '', opts = {}) {
    const { showConfig = false, showMenuBtn = false } = opts;
    overlayTitle.innerHTML = titleHtml;
    overlaySubtitle.textContent = subtitle;
    btnStart.textContent = btnText;
    if (statsHtml) {
      overlayStats.innerHTML = statsHtml;
      overlayStats.classList.remove('hidden');
    } else {
      overlayStats.classList.add('hidden');
    }
    configPanel.classList.toggle('hidden', !showConfig);
    btnMenu.classList.toggle('hidden', !showMenuBtn);
    overlay.classList.add('visible');
  }

  function openMenu() {
    state.mode = 'menu';
    syncConfigUI();
    showOverlay(
      'ARKANOID<br><span>NEON</span>',
      'Configura tu partida o pulsa JUGAR.',
      'JUGAR',
      '',
      { showConfig: true, showMenuBtn: false }
    );
  }

  function hideOverlay() {
    overlay.classList.remove('visible');
  }

  function startNewGame() {
    sfx.ensure();
    persistConfig();
    state.score = 0;
    state.level = config.startLevel;
    state.lives = 3;
    state.particles = [];
    state.popups = [];
    loadLevel(state.level);
    state.mode = 'playing';
    hideOverlay();
  }

  function releaseBallsOrShoot() {
    if (state.mode !== 'playing') return;
    let released = false;
    const toSpawnMulti = [];
    for (const b of state.balls) {
      if (b.stuck) {
        b.stuck = false;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.45;
        b.vx = Math.cos(angle) * b.speed;
        b.vy = Math.sin(angle) * b.speed;
        released = true;
        if (b.pendingMulti) {
          b.pendingMulti = false;
          toSpawnMulti.push(b);
        }
      }
    }
    for (const source of toSpawnMulti) {
      for (const offset of [-0.38, 0.38]) {
        if (state.balls.length >= 6) break;
        const baseAngle = Math.atan2(source.vy, source.vx) + offset;
        state.balls.push({
          x: source.x,
          y: source.y,
          r: source.r,
          vx: Math.cos(baseAngle) * source.speed,
          vy: Math.sin(baseAngle) * source.speed,
          speed: source.speed,
          stuck: false,
          stuckOffset: 0,
          trail: [],
          pendingMulti: false
        });
      }
    }
    if (released) sfx.paddle();

    if (state.paddle.laserTimer > 0 && state.paddle.laserCooldown <= 0) {
      const p = state.paddle;
      state.lasers.push(
        { x: p.x + 10, y: p.y - 8, vy: -640 },
        { x: p.x + p.w - 10, y: p.y - 8, vy: -640 }
      );
      p.laserCooldown = 0.24;
      sfx.laser();
    }
  }

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      showOverlay('PAUSA', 'Juego en pausa. Tómate un respiro.', 'CONTINUAR', '', {
        showConfig: false,
        showMenuBtn: true
      });
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      hideOverlay();
    }
  }

  function maybeSpawnPowerup(brick) {
    if (Math.random() > 0.24) return;
    const def = POWERUP_DEFS[Math.floor(Math.random() * POWERUP_DEFS.length)];
    state.powerups.push({
      x: brick.x + brick.w / 2,
      y: brick.y + brick.h / 2,
      w: 32,
      h: 16,
      vy: 155,
      ...def
    });
  }

  function applyPowerup(pu) {
    sfx.powerup();
    addScore(100);
    addPopup(pu.x, pu.y - 10, pu.label, pu.color);

    const p = state.paddle;
    switch (pu.type) {
      case 'E':
        p.w = 136;
        p.x = Math.min(p.x, LOGICAL_WIDTH - p.w);
        if (!p.defaultExpand) p.expandTimer = 14;
        break;
      case 'S':
        for (const b of state.balls) {
          b.speed = Math.max(270, b.speed * 0.78);
          const mag = Math.hypot(b.vx, b.vy) || 1;
          b.vx = (b.vx / mag) * b.speed;
          b.vy = (b.vy / mag) * b.speed;
        }
        break;
      case 'M': {
        const source = state.balls[0];
        if (source && state.balls.length < 6) {
          source.stuck = false;
          for (const offset of [-0.4, 0.4]) {
            const baseAngle = Math.atan2(source.vy, source.vx) + offset;
            state.balls.push({
              x: source.x,
              y: source.y,
              r: source.r,
              vx: Math.cos(baseAngle) * source.speed,
              vy: Math.sin(baseAngle) * source.speed,
              speed: source.speed,
              stuck: false,
              stuckOffset: 0,
              trail: [],
              pendingMulti: false
            });
          }
        }
        break;
      }
      case 'L':
        if (!p.defaultLaser) p.laserTimer = 12;
        break;
      case 'C':
        p.catchActive = true;
        break;
      case 'B':
        if (!config.infiniteLives) {
          state.lives = Math.min(state.lives + 1, 6);
          updateHUD();
        }
        break;
    }
  }

  function damageBrick(brick, isLaser = false) {
    if (!Number.isFinite(brick.hp)) {
      brick.hitFlash = 0.15;
      sfx.metal();
      spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, '#ffe17d', 4);
      return false;
    }
    brick.hp -= 1;
    brick.hitFlash = 0.15;
    sfx.brick(brick.hp);

    if (brick.hp <= 0) {
      addScore(brick.score);
      spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, isLaser ? 8 : 14);
      addPopup(brick.x + brick.w / 2, brick.y + brick.h / 2, `+${brick.score}`, brick.color);
      maybeSpawnPowerup(brick);
      state.shake = Math.min(state.shake + 2.5, 7);
      return true;
    }
    return false;
  }

  function checkLevelClear() {
    const remaining = state.bricks.some((b) => Number.isFinite(b.hp) && b.hp > 0);
    if (!remaining) {
      sfx.levelClear();
      state.level += 1;
      addScore(500);
      state.mode = 'levelclear';
      showOverlay(
        `NIVEL ${state.level - 1}<br><span>SUPERADO</span>`,
        '¡Prepárate para el siguiente sector!',
        `NIVEL ${state.level}`,
        `Puntuación actual: <strong>${state.score}</strong>`,
        { showConfig: false, showMenuBtn: true }
      );
    }
  }

  // Mueve los ladrillos con oscilación senoidal y guarda su velocidad para
  // que la bola rebote también con el movimiento del ladrillo.
  function updateMovingBricks(dt) {
    state.levelTime += dt;
    for (const br of state.bricks) {
      if (!br.motion) continue;
      const m = br.motion;
      const angle = state.levelTime * m.omega + m.phase;
      const offset = Math.sin(angle) * m.amp;
      const vel = Math.cos(angle) * m.amp * m.omega;
      if (m.axis === 'x') {
        br.x = Math.max(1, Math.min(LOGICAL_WIDTH - br.w - 1, br.baseX + offset));
        br.y = br.baseY;
        br.vx = vel;
        br.vy = 0;
      } else {
        br.x = br.baseX;
        br.y = br.baseY + offset;
        br.vx = 0;
        br.vy = vel;
      }
    }
  }

  // Mantiene la velocidad de la bola tras chocar con un ladrillo en movimiento
  // y evita trayectorias casi horizontales que la dejarían atrapada.
  function normalizeBallVelocity(b) {
    const speed = Math.hypot(b.vx, b.vy);
    if (!speed) return;
    const target = b.speed || speed;
    let vx = (b.vx / speed) * target;
    let vy = (b.vy / speed) * target;
    const minVy = target * 0.22;
    if (Math.abs(vy) < minVy) {
      vy = (vy >= 0 ? 1 : -1) * minVy;
      vx = (vx >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, target * target - minVy * minVy));
    }
    b.vx = vx;
    b.vy = vy;
  }

  function update(dt) {
    if (state.mode !== 'playing') return;

    updateMovingBricks(dt);

    const p = state.paddle;

    // Keyboard movement
    if (state.keys.left) p.x -= p.speed * dt;
    if (state.keys.right) p.x += p.speed * dt;
    p.x = Math.max(4, Math.min(LOGICAL_WIDTH - p.w - 4, p.x));

    // Timers
    if (p.expandTimer > 0 && Number.isFinite(p.expandTimer)) {
      p.expandTimer -= dt;
      if (p.expandTimer <= 0) p.w = p.defaultExpand ? 136 : p.baseW;
    }
    if (p.laserTimer > 0 && Number.isFinite(p.laserTimer)) p.laserTimer -= dt;
    if (p.laserCooldown > 0) p.laserCooldown -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 24);

    // Balls
    for (let i = state.balls.length - 1; i >= 0; i--) {
      const b = state.balls[i];

      if (b.stuck) {
        b.x = p.x + p.w / 2 + b.stuckOffset;
        b.y = p.y - b.r - 1;
        continue;
      }

      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Wall collisions
      if (b.x - b.r < 0) {
        b.x = b.r;
        b.vx = Math.abs(b.vx);
        sfx.wall();
      } else if (b.x + b.r > LOGICAL_WIDTH) {
        b.x = LOGICAL_WIDTH - b.r;
        b.vx = -Math.abs(b.vx);
        sfx.wall();
      }

      if (b.y - b.r < 0) {
        b.y = b.r;
        b.vy = Math.abs(b.vy);
        sfx.wall();
      }

      // Paddle collision
      if (
        b.vy > 0 &&
        b.y + b.r >= p.y &&
        b.y - b.r <= p.y + p.h &&
        b.x + b.r >= p.x &&
        b.x - b.r <= p.x + p.w
      ) {
        const hitPos = ((b.x - (p.x + p.w / 2)) / (p.w / 2));
        const clamped = Math.max(-0.92, Math.min(0.92, hitPos));
        const bounceAngle = clamped * (Math.PI / 3); // max 60 deg
        b.speed = Math.min(b.speed + 4, 620);

        if (p.catchActive) {
          b.stuck = true;
          b.stuckOffset = b.x - (p.x + p.w / 2);
          b.y = p.y - b.r - 1;
        } else {
          b.vx = Math.sin(bounceAngle) * b.speed;
          b.vy = -Math.cos(bounceAngle) * b.speed;
          b.y = p.y - b.r - 1;
        }
        sfx.paddle();
        spawnParticles(b.x, p.y, '#00e5ff', 6);
      }

      // Brick collisions
      for (let j = state.bricks.length - 1; j >= 0; j--) {
        const br = state.bricks[j];
        const closestX = Math.max(br.x, Math.min(b.x, br.x + br.w));
        const closestY = Math.max(br.y, Math.min(b.y, br.y + br.h));
        const dx = b.x - closestX;
        const dy = b.y - closestY;

        if (dx * dx + dy * dy <= b.r * b.r) {
          const overlapLeft = b.x + b.r - br.x;
          const overlapRight = br.x + br.w - (b.x - b.r);
          const overlapTop = b.y + b.r - br.y;
          const overlapBottom = br.y + br.h - (b.y - b.r);
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);

          if (minOverlapX < minOverlapY) {
            // Rebote en cara lateral; se saca la bola del ladrillo y se suma
            // la velocidad del ladrillo si se está moviendo.
            if (overlapLeft < overlapRight) {
              b.x -= overlapLeft;
              b.vx = -Math.abs(b.vx);
            } else {
              b.x += overlapRight;
              b.vx = Math.abs(b.vx);
            }
            if (br.vx) b.vx += 2 * br.vx;
          } else {
            // Rebote en cara superior o inferior.
            if (overlapTop < overlapBottom) {
              b.y -= overlapTop;
              b.vy = -Math.abs(b.vy);
            } else {
              b.y += overlapBottom;
              b.vy = Math.abs(b.vy);
            }
            if (br.vy) b.vy += 2 * br.vy;
          }
          if (br.motion) normalizeBallVelocity(b);

          if (damageBrick(br)) {
            state.bricks.splice(j, 1);
          }
          break;
        }
      }

      // Bottom out
      if (b.y - b.r > LOGICAL_HEIGHT) {
        state.balls.splice(i, 1);
      }
    }

    // Check life lost
    if (state.balls.length === 0) {
      sfx.loseLife();
      state.shake = 10;
      if (config.infiniteLives) {
        addPopup(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 96, '∞ VIDA EXTRA', '#00e5ff');
        resetPaddle();
        spawnBallOnPaddle();
      } else {
        state.lives -= 1;
        updateHUD();
        if (state.lives <= 0) {
          state.mode = 'gameover';
          showOverlay(
            'GAME OVER',
            'Te quedaste sin vidas.',
            'REINTENTAR',
            `Puntuación: <strong>${state.score}</strong><br>Récord: <strong>${state.highScore}</strong>`,
            { showConfig: true, showMenuBtn: false }
          );
          return;
        }
        resetPaddle();
        spawnBallOnPaddle();
      }
    }

    // Lasers
    for (let i = state.lasers.length - 1; i >= 0; i--) {
      const l = state.lasers[i];
      l.y += l.vy * dt;
      if (l.y < -16) {
        state.lasers.splice(i, 1);
        continue;
      }
      for (let j = state.bricks.length - 1; j >= 0; j--) {
        const br = state.bricks[j];
        if (l.x >= br.x && l.x <= br.x + br.w && l.y >= br.y && l.y <= br.y + br.h) {
          if (damageBrick(br, true)) {
            state.bricks.splice(j, 1);
          }
          state.lasers.splice(i, 1);
          break;
        }
      }
    }

    // Powerups
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const pu = state.powerups[i];
      pu.y += pu.vy * dt;
      if (
        pu.x + pu.w / 2 >= p.x &&
        pu.x - pu.w / 2 <= p.x + p.w &&
        pu.y + pu.h / 2 >= p.y &&
        pu.y - pu.h / 2 <= p.y + p.h
      ) {
        applyPowerup(pu);
        state.powerups.splice(i, 1);
      } else if (pu.y - pu.h > LOGICAL_HEIGHT) {
        state.powerups.splice(i, 1);
      }
    }

    // Bricks flash
    for (const br of state.bricks) {
      if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt);
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pp = state.popups[i];
      pp.y -= 34 * dt;
      pp.life -= dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }

    checkLevelClear();
  }

  function draw() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Letterbox/scale logical space to canvas
    const scale = Math.min(canvas.width / LOGICAL_WIDTH, canvas.height / LOGICAL_HEIGHT);
    const offsetX = (canvas.width - LOGICAL_WIDTH * scale) / 2;
    const offsetY = (canvas.height - LOGICAL_HEIGHT * scale) / 2;
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;

    ctx.translate(offsetX + shakeX * scale, offsetY + shakeY * scale);
    ctx.scale(scale, scale);

    // Subtle cyber grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= LOGICAL_WIDTH; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= LOGICAL_HEIGHT; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    // Bricks
    for (const br of state.bricks) {
      ctx.save();
      ctx.fillStyle = br.hitFlash > 0 ? '#ffffff' : br.color;
      ctx.shadowColor = br.glow;
      ctx.shadowBlur = 8;
      roundRect(ctx, br.x, br.y, br.w, br.h, 5);
      ctx.fill();

      // Top highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      roundRect(ctx, br.x + 2, br.y + 2, br.w - 4, 5, 2);
      ctx.fill();

      // Crack indicator for damaged silver bricks
      if (Number.isFinite(br.hp) && br.maxHp > 1 && br.hp < br.maxHp) {
        ctx.strokeStyle = '#1b2436';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(br.x + br.w * 0.3, br.y + 3);
        ctx.lineTo(br.x + br.w * 0.5, br.y + br.h * 0.55);
        ctx.lineTo(br.x + br.w * 0.72, br.y + br.h - 3);
        ctx.stroke();
      }

      // Indicador de movimiento: doble flecha tenue en el sentido de la oscilación
      if (br.motion) {
        const cx = br.x + br.w / 2;
        const cy = br.y + br.h / 2 + 1;
        const len = 7;
        ctx.strokeStyle = 'rgba(7, 16, 29, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (br.motion.axis === 'x') {
          ctx.moveTo(cx - len, cy);
          ctx.lineTo(cx + len, cy);
          ctx.moveTo(cx - len + 3, cy - 3);
          ctx.lineTo(cx - len, cy);
          ctx.lineTo(cx - len + 3, cy + 3);
          ctx.moveTo(cx + len - 3, cy - 3);
          ctx.lineTo(cx + len, cy);
          ctx.lineTo(cx + len - 3, cy + 3);
        } else {
          ctx.moveTo(cx, cy - len);
          ctx.lineTo(cx, cy + len);
          ctx.moveTo(cx - 3, cy - len + 3);
          ctx.lineTo(cx, cy - len);
          ctx.lineTo(cx + 3, cy - len + 3);
          ctx.moveTo(cx - 3, cy + len - 3);
          ctx.lineTo(cx, cy + len);
          ctx.lineTo(cx + 3, cy + len - 3);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Powerups
    for (const pu of state.powerups) {
      ctx.save();
      ctx.fillStyle = pu.color;
      ctx.shadowColor = pu.color;
      ctx.shadowBlur = 10;
      roundRect(ctx, pu.x - pu.w / 2, pu.y - pu.h / 2, pu.w, pu.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#07101d';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pu.type, pu.x, pu.y + 0.5);
      ctx.restore();
    }

    // Lasers
    ctx.save();
    ctx.fillStyle = '#ff3b6b';
    ctx.shadowColor = '#ff3b6b';
    ctx.shadowBlur = 10;
    for (const l of state.lasers) {
      ctx.fillRect(l.x - 2, l.y, 4, 14);
    }
    ctx.restore();

    // Paddle
    const p = state.paddle;
    ctx.save();
    const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    grad.addColorStop(0, p.laserTimer > 0 ? '#ff7096' : '#6cf3ff');
    grad.addColorStop(1, p.laserTimer > 0 ? '#d91b4c' : '#0088cc');
    ctx.fillStyle = grad;
    ctx.shadowColor = p.laserTimer > 0 ? '#ff3b6b' : '#00e5ff';
    ctx.shadowBlur = 14;
    roundRect(ctx, p.x, p.y, p.w, p.h, 8);
    ctx.fill();

    // End caps
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e9f6ff';
    roundRect(ctx, p.x + 2, p.y + 2, 10, p.h - 4, 4);
    ctx.fill();
    roundRect(ctx, p.x + p.w - 12, p.y + 2, 10, p.h - 4, 4);
    ctx.fill();
    ctx.restore();

    // Balls + trails
    for (const b of state.balls) {
      for (let t = 0; t < b.trail.length; t++) {
        const pt = b.trail[t];
        const alpha = ((t + 1) / b.trail.length) * 0.35;
        ctx.fillStyle = `rgba(0, 229, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, b.r * ((t + 1) / b.trail.length), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Popups
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    for (const pp of state.popups) {
      ctx.globalAlpha = Math.min(1, pp.life * 1.4);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // Input helpers (map clientX to logical X)
  function movePaddleToClientX(clientX) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / LOGICAL_WIDTH, rect.height / LOGICAL_HEIGHT);
    const offsetX = (rect.width - LOGICAL_WIDTH * scale) / 2;
    const logicalX = (clientX - rect.left - offsetX) / scale;
    const p = state.paddle;
    p.x = Math.max(4, Math.min(LOGICAL_WIDTH - p.w - 4, logicalX - p.w / 2));
  }

  canvas.addEventListener('pointerdown', (e) => {
    sfx.ensure();
    if (state.mode === 'playing') {
      movePaddleToClientX(e.clientX);
      releaseBallsOrShoot();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (state.mode === 'playing') {
      movePaddleToClientX(e.clientX);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = true;
    if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      releaseBallsOrShoot();
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      togglePause();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keys.right = false;
  });

  // Config panel events
  cfgInfiniteLives.addEventListener('change', () => {
    config.infiniteLives = cfgInfiniteLives.checked;
    persistConfig('Configuración guardada');
  });

  function setConfigLevel(val) {
    config.startLevel = Math.max(1, Math.min(50, Math.floor(Number(val) || 1)));
    loadLevel(config.startLevel);
    persistConfig(`Nivel inicial: ${config.startLevel}`);
  }

  cfgLevelDec.addEventListener('click', () => setConfigLevel(config.startLevel - 1));
  cfgLevelInc.addEventListener('click', () => setConfigLevel(config.startLevel + 1));
  cfgLevel.addEventListener('change', () => setConfigLevel(cfgLevel.value));

  cfgWeapons.addEventListener('click', (e) => {
    const chip = e.target.closest('.weapon-chip');
    if (!chip) return;
    const code = chip.dataset.weapon;
    const idx = config.defaultWeapons.indexOf(code);
    if (idx >= 0) {
      config.defaultWeapons.splice(idx, 1);
    } else {
      config.defaultWeapons.push(code);
    }
    resetPaddle();
    persistConfig('Combo guardado');
  });

  presetCombo.addEventListener('click', () => {
    config.defaultWeapons = ['E', 'L', 'M'];
    resetPaddle();
    persistConfig('Combo: Expandir + Láser + Multibola');
  });

  presetAll.addEventListener('click', () => {
    config.defaultWeapons = [...ALLOWED_WEAPONS];
    resetPaddle();
    persistConfig('Todas las armas activas');
  });

  presetNone.addEventListener('click', () => {
    config.defaultWeapons = [];
    resetPaddle();
    persistConfig('Sin armas por defecto');
  });

  btnCfgSave.addEventListener('click', async () => {
    persistConfig();
    const savedNative = await saveConfigToNativeFile(false);
    if (!savedNative) {
      downloadConfigFile();
    }
  });

  btnCfgLoad.addEventListener('click', async () => {
    const nativeCfg = await loadConfigFromNativeFile();
    if (nativeCfg) {
      config = nativeCfg;
      saveConfigToLocalStorage();
      syncConfigUI();
      loadLevel(config.startLevel);
      updateHUD();
      showCfgStatus(`Cargado de ${CONFIG_FILE_NAME}`);
      return;
    }
    cfgFileInput.value = '';
    cfgFileInput.click();
  });

  cfgFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        config = normalizeConfig(parsed);
        persistConfig(`Cargado ${file.name}`);
        loadLevel(config.startLevel);
      } catch (_) {
        showCfgStatus('Fichero JSON no válido');
      }
    };
    reader.readAsText(file, 'utf8');
  });

  btnStart.addEventListener('click', () => {
    if (state.mode === 'menu' || state.mode === 'gameover') {
      startNewGame();
    } else if (state.mode === 'paused') {
      togglePause();
    } else if (state.mode === 'levelclear') {
      loadLevel(state.level);
      state.mode = 'playing';
      hideOverlay();
    }
  });

  btnMenu.addEventListener('click', openMenu);

  btnPause.addEventListener('click', togglePause);

  btnSound.addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    btnSound.textContent = sfx.muted ? '🔇' : '🔊';
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  initConfig().finally(() => {
    loadLevel(config.startLevel);
    updateHUD();
  });

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.033);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
