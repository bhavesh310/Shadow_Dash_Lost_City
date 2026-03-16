// Shadow Dash: Lost City - Game Engine
// Canvas-based endless runner with perspective 3D road rendering

import { AudioManager } from './AudioManager';

const MAX_DEPTH = 200;
const JUMP_VEL = -14;
const GRAVITY = 0.7;
const SLIDE_FRAMES = 35;
const BASE_SPEED = 1.5;
const SPEED_INC = 0.0003;
const MAX_PARTICLES = 200;

const C = {
  CYAN: '#00F0FF',
  PURPLE: '#BD00FF',
  PINK: '#FF0099',
  GOLD: '#FFD600',
  GREEN: '#00FF9D',
  RED: '#FF3B30',
};

export class GameEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;
    this.audio = new AudioManager();

    // State
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTime = 0;
    this.frame = 0;

    // Game
    this.speed = BASE_SPEED;
    this.score = 0;
    this.dist = 0;
    this.health = 3;
    this.shardsCollected = 0;
    this.scroll = 0;

    // Player
    this.player = { lane: 0, x: 0, tx: 0, jumping: false, sliding: false, jy: 0, vy: 0, slideT: 0, inv: 0 };

    // Pools
    this.obstacles = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.weatherPs = [];
    this.afterimages = [];

    // Timers
    this.obsTimer = 90;
    this.shardTimer = 20;
    this.puTimer = 400;
    this.weatherTimer = 800;

    // Powers
    this.powers = { dash: 0, magnet: 0, shield: 0, slowmo: 0 };

    // Weather
    this.weather = 'clear';
    this.lightFlash = 0;

    // Enemy
    this.enemy = { dist: 100, visible: false, glow: 0 };

    // Shake
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeI = 0;

    // Background
    this.stars = [];
    this.buildings = [];

    // Dimensions
    this.W = 0;
    this.H = 0;
    this.vpX = 0;
    this.vpY = 0;
    this.roadBW = 0;
    this.roadTW = 8;
    this.baseY = 0;
    this.laneW = 0;

    // Upgrades
    this.upgrades = {};

    // Input
    this._kd = this._onKey.bind(this);
    this._ts = null;
    this._te = null;
    this._touchStart = this._onTouchStart.bind(this);
    this._touchEnd = this._onTouchEnd.bind(this);
    this._resizeHandler = this.resize.bind(this);

    window.addEventListener('keydown', this._kd);
    window.addEventListener('resize', this._resizeHandler);
    this.canvas.addEventListener('touchstart', this._touchStart, { passive: false });
    this.canvas.addEventListener('touchend', this._touchEnd, { passive: false });

    this.resize();
    this._genBG();
  }

  resize() {
    const p = this.canvas.parentElement;
    if (!p) return;
    const r = p.getBoundingClientRect();
    this.canvas.width = r.width;
    this.canvas.height = r.height;
    this.W = r.width;
    this.H = r.height;
    this.vpX = this.W / 2;
    this.vpY = this.H * 0.30;
    this.roadBW = this.W * 0.62;
    this.baseY = this.H * 0.82;
    this.laneW = this.roadBW / 3;
    this.player.tx = this._lx(this.player.lane);
    this.player.x = this.player.tx;
  }

  _genBG() {
    this.stars = Array.from({ length: 80 }, () => ({
      x: Math.random(), y: Math.random() * 0.4,
      s: Math.random() * 1.5 + 0.5,
      b: Math.random() * 0.5 + 0.3,
      tw: Math.random() * 0.02 + 0.01,
    }));
    this.buildings = Array.from({ length: 15 }, () => ({
      x: Math.random(),
      w: Math.random() * 0.04 + 0.01,
      h: Math.random() * 0.1 + 0.02,
      g: Math.random() > 0.5,
      c: Math.random() > 0.5 ? C.CYAN : C.PURPLE,
    }));
  }

  _lx(lane) { return this.vpX + lane * this.laneW; }

  _proj(z, lane) {
    const t = Math.max(0, 1 - z / MAX_DEPTH);
    const p = Math.pow(t, 2.2);
    const rw = this.roadTW + (this.roadBW - this.roadTW) * p;
    const y = this.vpY + (this.baseY - this.vpY) * p;
    const x = this.vpX + lane * (rw / 3);
    const sc = 0.08 + 0.92 * p;
    return { x, y, sc, rw };
  }

  // === LIFECYCLE ===
  start(upgrades) {
    this.upgrades = upgrades || {};
    this.running = true;
    this.paused = false;
    this.frame = 0;
    this.speed = BASE_SPEED + (this.upgrades.speed || 0) * 0.08;
    this.score = 0;
    this.dist = 0;
    this.health = 3 + Math.floor((this.upgrades.stamina || 0) / 3);
    this.shardsCollected = 0;
    this.scroll = 0;

    this.player = { lane: 0, x: this._lx(0), tx: this._lx(0), jumping: false, sliding: false, jy: 0, vy: 0, slideT: 0, inv: 0 };
    this.obstacles = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.afterimages = [];
    this.weatherPs = [];

    this.obsTimer = 90;
    this.shardTimer = 20;
    this.puTimer = 400;
    this.weatherTimer = 800;

    this.powers = { dash: 0, magnet: 0, shield: 0, slowmo: 0 };
    this.weather = 'clear';
    this.lightFlash = 0;
    this.enemy = { dist: 100, visible: false, glow: 0 };
    this.shakeX = 0; this.shakeY = 0; this.shakeI = 0;

    this.audio.init();
    this.audio.resume();
    this.audio.startBGMusic();

    this.lastTime = performance.now();
    this.cb.onHealthUpdate?.(this.health);
    this.cb.onScoreUpdate?.(0);
    this.cb.onPowerUpActivate?.(this.powers);
    this._loop(this.lastTime);
  }

  stop() {
    this.running = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    this.audio.stopBGMusic();
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; this.lastTime = performance.now(); }

  cleanup() {
    this.stop();
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('resize', this._resizeHandler);
    this.canvas.removeEventListener('touchstart', this._touchStart);
    this.canvas.removeEventListener('touchend', this._touchEnd);
  }

  // === MAIN LOOP ===
  _loop(ts) {
    if (!this.running) return;
    const dt = Math.min((ts - this.lastTime) / 16.67, 3);
    this.lastTime = ts;
    if (!this.paused) {
      this._update(dt);
      this._render();
    }
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    const eDt = this.powers.slowmo > 0 ? dt * 0.5 : dt;
    this.frame++;
    this.speed += SPEED_INC * dt;
    this.dist += this.speed * eDt;
    this.score = Math.floor(this.dist * 10);
    this.scroll = (this.scroll + this.speed * eDt * 0.008) % 1;

    this._updatePlayer(eDt);
    this._spawn(eDt);
    this._updateObs(eDt);
    this._updateShards(eDt);
    this._updatePU(eDt);
    this._updateParts(dt);
    this._updateWeather(dt);
    this._updateEnemy(dt);
    this._updateShake(dt);
    this._updatePowers(dt);
    this._collisions();

    if (this.frame % 3 === 0) {
      this.cb.onScoreUpdate?.(this.score);
      this.cb.onDistanceUpdate?.(Math.floor(this.dist));
    }
  }

  _updatePlayer(dt) {
    this.player.x += (this.player.tx - this.player.x) * 0.18;

    if (this.player.jumping) {
      this.player.vy += GRAVITY * dt;
      this.player.jy += this.player.vy * dt;
      if (this.player.jy >= 0) {
        this.player.jy = 0;
        this.player.vy = 0;
        this.player.jumping = false;
        this._emit(this.player.x, this.baseY, 'rgba(0,240,255,0.4)', 5);
      }
    }

    if (this.player.sliding) {
      this.player.slideT -= dt;
      if (this.player.slideT <= 0) this.player.sliding = false;
    }

    if (this.player.inv > 0) this.player.inv -= dt;

    if (this.powers.dash > 0 && this.frame % 3 === 0) {
      this.afterimages.push({ x: this.player.x, y: this.baseY + this.player.jy, a: 0.5, sl: this.player.sliding });
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].a -= 0.04 * dt;
      if (this.afterimages[i].a <= 0) this.afterimages.splice(i, 1);
    }

    // Running dust
    if (!this.player.jumping && this.frame % 8 === 0) {
      this._emit(this.player.x + (Math.random() - 0.5) * 10, this.baseY + 5, 'rgba(0,240,255,0.2)', 1);
    }
  }

  _spawn(dt) {
    this.obsTimer -= dt;
    if (this.obsTimer <= 0) {
      this._spawnObs();
      const mn = Math.max(25, 55 - this.dist * 0.008);
      const mx = Math.max(40, 90 - this.dist * 0.008);
      this.obsTimer = mn + Math.random() * (mx - mn);
    }

    this.shardTimer -= dt;
    if (this.shardTimer <= 0) {
      this._spawnShard();
      this.shardTimer = 12 + Math.random() * 20;
    }

    this.puTimer -= dt;
    if (this.puTimer <= 0) {
      this._spawnPU();
      this.puTimer = 250 + Math.random() * 300;
    }

    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this._changeWeather();
      this.weatherTimer = 500 + Math.random() * 600;
    }
  }

  _spawnObs() {
    const types = ['barrier', 'low_wall', 'pillar', 'debris', 'laser', 'crate'];
    const type = types[Math.floor(Math.random() * types.length)];
    const lane = Math.floor(Math.random() * 3) - 1;
    this.obstacles.push({ z: MAX_DEPTH, lane, type, passed: false });

    if (this.dist > 200 && Math.random() < 0.3) {
      let l2 = lane;
      while (l2 === lane) l2 = Math.floor(Math.random() * 3) - 1;
      this.obstacles.push({
        z: MAX_DEPTH, lane: l2,
        type: types[Math.floor(Math.random() * types.length)],
        passed: false,
      });
    }
  }

  _spawnShard() {
    const lane = Math.floor(Math.random() * 3) - 1;
    this.shards.push({ z: MAX_DEPTH, lane, rot: 0, bob: Math.random() * Math.PI * 2 });
  }

  _spawnPU() {
    const types = ['dash', 'magnet', 'shield', 'slowmo'];
    const type = types[Math.floor(Math.random() * types.length)];
    const lane = Math.floor(Math.random() * 3) - 1;
    this.powerups.push({ z: MAX_DEPTH, lane, type, rot: 0, pulse: 0 });
  }

  _changeWeather() {
    const ws = ['clear', 'clear', 'fog', 'rain', 'sandstorm', 'lightning'];
    let next = ws[Math.floor(Math.random() * ws.length)];
    if (next === this.weather) next = 'clear';
    this.weather = next;
    this.weatherPs = [];
    if (next === 'rain') {
      for (let i = 0; i < 180; i++) this.weatherPs.push({ x: Math.random() * this.W, y: Math.random() * this.H, sp: 5 + Math.random() * 6, len: 10 + Math.random() * 12 });
    } else if (next === 'sandstorm') {
      for (let i = 0; i < 120; i++) this.weatherPs.push({ x: Math.random() * this.W, y: Math.random() * this.H, sp: 3 + Math.random() * 4, sz: 1 + Math.random() * 2 });
    }
  }

  _updateObs(dt) {
    const spd = this.speed * dt;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      this.obstacles[i].z -= spd;
      if (this.obstacles[i].z < -30) this.obstacles.splice(i, 1);
    }
  }

  _updateShards(dt) {
    const spd = this.speed * dt;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.z -= spd;
      s.rot += 0.05 * dt;
      if (this.powers.magnet > 0 && s.z < 45 && s.z > 0) {
        const mr = 1.5 + (this.upgrades.magnetRadius || 0) * 0.2;
        if (Math.abs(s.lane - this.player.lane) <= mr) {
          s.lane += (this.player.lane - s.lane) * 0.12 * dt;
          s.z -= spd * 0.5;
        }
      }
      if (s.z < -20) this.shards.splice(i, 1);
    }
  }

  _updatePU(dt) {
    const spd = this.speed * dt;
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.z -= spd;
      p.rot += 0.03 * dt;
      p.pulse += 0.08 * dt;
      if (p.z < -20) this.powerups.splice(i, 1);
    }
  }

  _updateParts(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.03 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  _updateWeather(dt) {
    if (this.weather === 'rain') {
      for (const p of this.weatherPs) {
        p.y += p.sp * dt;
        p.x -= 1.5 * dt;
        if (p.y > this.H) { p.y = -p.len; p.x = Math.random() * this.W; }
        if (p.x < 0) p.x = this.W;
      }
    } else if (this.weather === 'sandstorm') {
      for (const p of this.weatherPs) {
        p.x += p.sp * dt;
        p.y += Math.sin(this.frame * 0.01 + p.x * 0.01) * 0.5 * dt;
        if (p.x > this.W) { p.x = -5; p.y = Math.random() * this.H; }
      }
    } else if (this.weather === 'lightning') {
      if (Math.random() < 0.004) this.lightFlash = 8;
      if (this.lightFlash > 0) this.lightFlash -= dt;
    }
  }

  _updateEnemy(dt) {
    if (this.dist > 100) this.enemy.visible = true;
    if (!this.enemy.visible) return;
    this.enemy.dist -= 0.002 * dt;
    this.enemy.dist = Math.max(15, Math.min(100, this.enemy.dist));
    this.enemy.glow = (Math.sin(this.frame * 0.05) + 1) / 2;
    if (this.enemy.dist < 25 && this.frame % 30 === 0) {
      this.shakeI = Math.max(this.shakeI, 2);
    }
  }

  _updateShake(dt) {
    if (this.shakeI > 0) {
      this.shakeX = (Math.random() - 0.5) * this.shakeI;
      this.shakeY = (Math.random() - 0.5) * this.shakeI;
      this.shakeI *= 0.9;
      if (this.shakeI < 0.5) { this.shakeI = 0; this.shakeX = 0; this.shakeY = 0; }
    }
  }

  _updatePowers(dt) {
    let changed = false;
    for (const k of Object.keys(this.powers)) {
      if (this.powers[k] > 0) {
        this.powers[k] -= dt;
        if (this.powers[k] <= 0) { this.powers[k] = 0; changed = true; }
      }
    }
    if (changed) this.cb.onPowerUpActivate?.({ ...this.powers });
  }

  _collisions() {
    const pj = this.player.jumping && this.player.jy < -30;
    const ps = this.player.sliding;

    // Obstacles
    for (const obs of this.obstacles) {
      if (obs.passed || obs.z > 12 || obs.z < 0) continue;
      const ld = Math.abs(this._lx(obs.lane) - this.player.x);
      if (ld < this.laneW * 0.55) {
        let hit = false;
        if (obs.type === 'barrier') hit = !pj;
        else if (obs.type === 'low_wall') hit = !ps && !pj;
        else hit = !pj;
        if (hit) { obs.passed = true; this._hit(); }
      }
      if (obs.z < 0) obs.passed = true;
    }

    // Shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      if (s.z > 18 || s.z < -2) continue;
      const pr = this._proj(s.z, s.lane);
      const dx = pr.x - this.player.x;
      const dy = pr.y - (this.baseY + this.player.jy);
      if (Math.sqrt(dx * dx + dy * dy) < 45 * pr.sc + 20) {
        this.shardsCollected++;
        this._emit(pr.x, pr.y, C.GOLD, 8);
        this.shards.splice(i, 1);
        this.audio.playCollect();
        this.cb.onShardsUpdate?.(this.shardsCollected);
      }
    }

    // Power-ups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      if (p.z > 18 || p.z < -2) continue;
      const pr = this._proj(p.z, p.lane);
      const dx = pr.x - this.player.x;
      const dy = pr.y - (this.baseY + this.player.jy);
      if (Math.sqrt(dx * dx + dy * dy) < 50 * pr.sc + 25) {
        this._activatePower(p.type);
        this._emit(pr.x, pr.y, this._pColor(p.type), 15);
        this.powerups.splice(i, 1);
        this.audio.playPowerUp();
      }
    }
  }

  _hit() {
    if (this.player.inv > 0) return;
    if (this.powers.shield > 0) {
      this.powers.shield = 0;
      this._emit(this.player.x, this.baseY, C.CYAN, 20);
      this.player.inv = 30;
      this.cb.onPowerUpActivate?.({ ...this.powers });
      this.audio.playHit();
      return;
    }
    this.health--;
    this.player.inv = 45;
    this.shakeI = 15;
    this.enemy.dist = Math.max(15, this.enemy.dist - 10);
    this._emit(this.player.x, this.baseY, C.RED, 15);
    this.audio.playHit();
    this.cb.onHealthUpdate?.(this.health);
    if (this.health <= 0) this._gameOver();
  }

  _activatePower(type) {
    const b = 1 + (this.upgrades.dashDuration || 0) * 0.1;
    switch (type) {
      case 'dash': this.powers.dash = 180 * b; this.speed += 0.4; break;
      case 'magnet': this.powers.magnet = 300 * b; break;
      case 'shield': this.powers.shield = 400 * (1 + (this.upgrades.shieldDuration || 0) * 0.1); break;
      case 'slowmo': this.powers.slowmo = 200 * b; break;
      default: break;
    }
    this.enemy.dist = Math.min(100, this.enemy.dist + 5);
    this.cb.onPowerUpActivate?.({ ...this.powers });
  }

  _pColor(type) {
    const m = { dash: C.PINK, magnet: C.PURPLE, shield: C.CYAN, slowmo: C.GREEN };
    return m[type] || C.CYAN;
  }

  _emit(x, y, color, count) {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 3;
      const life = 10 + Math.random() * 20;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        color, sz: 1 + Math.random() * 3,
        life, maxLife: life,
      });
    }
  }

  _gameOver() {
    this.audio.playGameOver();
    this.audio.stopBGMusic();
    this.running = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    this.cb.onGameOver?.(this.score, this.shardsCollected);
  }

  // === RENDERING ===
  _render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    this._drawBG();
    this._drawRoad();

    if (this.enemy.visible) this._drawEnemy();

    // Depth-sort all objects
    const all = [
      ...this.obstacles.filter(o => o.z > 0 && o.z <= MAX_DEPTH).map(o => ({ ...o, _t: 'obs' })),
      ...this.shards.filter(s => s.z > 0 && s.z <= MAX_DEPTH).map(s => ({ ...s, _t: 'shard' })),
      ...this.powerups.filter(p => p.z > 0 && p.z <= MAX_DEPTH).map(p => ({ ...p, _t: 'pu' })),
    ].sort((a, b) => b.z - a.z);

    for (const obj of all) {
      if (obj._t === 'obs') this._drawObs(obj);
      else if (obj._t === 'shard') this._drawShard(obj);
      else this._drawPU(obj);
    }

    this._drawPlayer();
    this._drawParticles();
    this._drawWeather();

    // Lightning
    if (this.lightFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.lightFlash / 8 * 0.35})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Dash tint
    if (this.powers.dash > 0) {
      ctx.fillStyle = 'rgba(255,0,153,0.03)';
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Slow-mo tint
    if (this.powers.slowmo > 0) {
      ctx.fillStyle = 'rgba(0,255,157,0.04)';
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Speed lines
    if (this.speed > 3) {
      const inten = Math.min(1, (this.speed - 3) / 3);
      ctx.strokeStyle = `rgba(0,240,255,${0.08 * inten})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const y = Math.random() * this.H;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(25, y + 15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(this.W, y); ctx.lineTo(this.W - 25, y + 15); ctx.stroke();
      }
    }

    // Vignette
    const vg = ctx.createRadialGradient(this.W / 2, this.H / 2, this.H * 0.3, this.W / 2, this.H / 2, this.H * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.restore();
  }

  _drawBG() {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, this.H * 0.5);
    g.addColorStop(0, '#020204');
    g.addColorStop(0.5, '#05050f');
    g.addColorStop(1, '#0a0a1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, this.H);

    // Stars
    for (const s of this.stars) {
      const tw = Math.sin(this.frame * s.tw) * 0.3 + 0.7;
      ctx.fillStyle = `rgba(200,220,255,${s.b * tw})`;
      ctx.beginPath();
      ctx.arc(s.x * this.W, s.y * this.H, s.s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Buildings
    const hy = this.vpY + 5;
    for (const b of this.buildings) {
      const bx = ((b.x + this.scroll * 0.15) % 1.2 - 0.1) * this.W;
      ctx.fillStyle = '#080815';
      ctx.fillRect(bx, hy - b.h * this.H, b.w * this.W, b.h * this.H);
      if (b.g) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = b.c;
        for (let wy = hy - b.h * this.H + 3; wy < hy - 3; wy += 8) {
          if (Math.random() > 0.4) ctx.fillRect(bx + 2, wy, 3, 3);
        }
        ctx.restore();
      }
    }

    // Horizon glow
    ctx.save();
    ctx.shadowColor = C.PURPLE;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = 'rgba(189,0,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(this.W, hy);
    ctx.stroke();
    ctx.restore();
  }

  _drawRoad() {
    const ctx = this.ctx;
    const vx = this.vpX, vy = this.vpY;

    // Surface
    ctx.beginPath();
    ctx.moveTo(vx - this.roadTW / 2, vy);
    ctx.lineTo(vx + this.roadTW / 2, vy);
    ctx.lineTo(vx + this.roadBW / 2, this.H);
    ctx.lineTo(vx - this.roadBW / 2, this.H);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, vy, 0, this.H);
    rg.addColorStop(0, '#06060f');
    rg.addColorStop(1, '#0c0c1e');
    ctx.fillStyle = rg;
    ctx.fill();

    // Scrolling grid lines
    for (let i = 0; i < 20; i++) {
      const rt = (i / 20 + this.scroll) % 1;
      const p = Math.pow(rt, 2.2);
      const y = vy + (this.H - vy) * p;
      const rw = this.roadTW + (this.roadBW - this.roadTW) * p;
      ctx.beginPath();
      ctx.moveTo(vx - rw / 2, y);
      ctx.lineTo(vx + rw / 2, y);
      ctx.strokeStyle = `rgba(0,240,255,${0.03 + 0.07 * p})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Lane dividers
    ctx.setLineDash([8, 14]);
    for (const m of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.lineTo(vx + m * this.roadBW / 6, this.H);
      ctx.strokeStyle = 'rgba(0,240,255,0.07)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Neon edges
    ctx.save();
    ctx.shadowColor = C.CYAN;
    ctx.shadowBlur = 15;
    ctx.strokeStyle = C.CYAN;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.moveTo(vx - this.roadTW / 2, vy); ctx.lineTo(vx - this.roadBW / 2, this.H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(vx + this.roadTW / 2, vy); ctx.lineTo(vx + this.roadBW / 2, this.H); ctx.stroke();
    ctx.restore();
  }

  // Helper: draw a rounded limb segment
  _limb(ctx, x1, y1, x2, y2, w, col) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  _drawPlayer() {
    const ctx = this.ctx;
    const px = this.player.x;
    const py = this.baseY + this.player.jy;
    const phase = this.frame * 0.2;
    const bounce = this.player.sliding ? 0 : Math.abs(Math.sin(phase)) * 2.5;

    // Afterimages (silhouette)
    for (const ai of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = ai.a * 0.22;
      this._drawGhost(ctx, ai.x, ai.y, phase - 2, ai.sl, C.PINK);
      ctx.restore();
    }

    ctx.save();
    if (this.player.inv > 0 && Math.floor(this.player.inv) % 4 < 2) ctx.globalAlpha = 0.3;

    // Ground shadow
    const ssc = this.player.jy < 0 ? (1 + this.player.jy / 250) : 1;
    ctx.fillStyle = 'rgba(0,240,255,0.13)';
    ctx.beginPath();
    ctx.ellipse(px, this.baseY + 4, 24 * ssc, 5 * ssc, 0, 0, Math.PI * 2);
    ctx.fill();

    const by = py - bounce;
    if (this.player.sliding) this._drawSlide(ctx, px, by);
    else if (this.player.jumping) this._drawJump(ctx, px, by);
    else this._drawRun(ctx, px, by, phase);

    // Shield aura
    if (this.powers.shield > 0) {
      ctx.shadowColor = C.CYAN; ctx.shadowBlur = 30;
      ctx.strokeStyle = `rgba(0,240,255,${0.22 + Math.sin(this.frame * 0.1) * 0.15})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, by - 32, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  _drawRun(ctx, px, py, phase) {
    const sin = Math.sin(phase), cos = Math.cos(phase);
    const S = '#1c2c3c', SK = '#c8b8a4', N = C.CYAN, A = C.PINK;
    const shY = py - 52, hipY = py - 22, hdY = py - 66;

    // === LEGS ===
    const ll = sin * 0.55, rl = -sin * 0.55;
    const lkb = Math.max(0, -cos) * 0.4 + 0.25, rkb = Math.max(0, cos) * 0.4 + 0.25;
    const lkx = px - 5 + Math.sin(ll) * 17, lky = hipY + Math.cos(ll) * 17;
    const lfx = lkx + Math.sin(ll + lkb) * 16, lfy = lky + Math.cos(ll + lkb) * 16;
    const rkx = px + 5 + Math.sin(rl) * 17, rky = hipY + Math.cos(rl) * 17;
    const rfx = rkx + Math.sin(rl + rkb) * 16, rfy = rky + Math.cos(rl + rkb) * 16;
    // Thighs & calves
    this._limb(ctx, px - 5, hipY, lkx, lky, 9, S);
    this._limb(ctx, lkx, lky, lfx, lfy, 8, S);
    this._limb(ctx, px + 5, hipY, rkx, rky, 9, S);
    this._limb(ctx, rkx, rky, rfx, rfy, 8, S);
    // Shoes
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.ellipse(lfx + 3, lfy, 8, 4.5, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(rfx + 3, rfy, 8, 4.5, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = N; ctx.shadowColor = N; ctx.shadowBlur = 5;
    ctx.fillRect(lfx - 1, lfy + 2.5, 7, 2); ctx.fillRect(rfx - 1, rfy + 2.5, 7, 2);
    ctx.shadowBlur = 0;

    // === TORSO ===
    ctx.fillStyle = S;
    ctx.beginPath();
    ctx.moveTo(px - 12, shY); ctx.lineTo(px + 12, shY);
    ctx.lineTo(px + 10, hipY); ctx.lineTo(px - 10, hipY);
    ctx.closePath(); ctx.fill();
    // Suit neon stripes
    ctx.strokeStyle = N; ctx.lineWidth = 1.5;
    ctx.shadowColor = N; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(px, shY + 2); ctx.lineTo(px, hipY - 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px - 9, shY + 9); ctx.lineTo(px + 9, shY + 9); ctx.stroke();
    ctx.shadowBlur = 0;
    // Belt
    ctx.fillStyle = '#0a1520'; ctx.fillRect(px - 11, hipY - 3, 22, 4);
    ctx.fillStyle = A; ctx.shadowColor = A; ctx.shadowBlur = 4;
    ctx.fillRect(px - 3, hipY - 2, 6, 2); ctx.shadowBlur = 0;
    // Shoulder pads
    ctx.fillStyle = '#141f2e';
    ctx.beginPath(); ctx.ellipse(px - 13, shY + 2, 5, 3.5, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 13, shY + 2, 5, 3.5, 0.2, 0, Math.PI * 2); ctx.fill();

    // === ARMS ===
    const la = -sin * 0.6, ra = sin * 0.6;
    const leb = 0.5 + Math.max(0, sin) * 0.4, reb = 0.5 + Math.max(0, -sin) * 0.4;
    const lex = px - 14 + Math.sin(la) * 13, ley = shY + 4 + Math.cos(la) * 13;
    const lhx = lex + Math.sin(la + leb) * 11, lhy = ley + Math.cos(la + leb) * 11;
    const rex = px + 14 + Math.sin(ra) * 13, rey = shY + 4 + Math.cos(ra) * 13;
    const rhx = rex + Math.sin(ra + reb) * 11, rhy = rey + Math.cos(ra + reb) * 11;
    this._limb(ctx, px - 14, shY + 4, lex, ley, 6, S);
    this._limb(ctx, lex, ley, lhx, lhy, 5, S);
    this._limb(ctx, px + 14, shY + 4, rex, rey, 6, S);
    this._limb(ctx, rex, rey, rhx, rhy, 5, S);
    // Gloves
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.arc(lhx, lhy, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rhx, rhy, 3.5, 0, Math.PI * 2); ctx.fill();

    // === NECK & HEAD ===
    ctx.strokeStyle = SK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, shY); ctx.lineTo(px, shY - 5); ctx.stroke();
    // Head
    ctx.fillStyle = SK;
    ctx.beginPath(); ctx.arc(px, hdY, 9.5, 0, Math.PI * 2); ctx.fill();
    // Hair / helmet
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.ellipse(px, hdY - 3, 10.5, 8.5, 0, Math.PI + 0.3, -0.3); ctx.fill();
    // Visor
    ctx.fillStyle = N; ctx.shadowColor = N; ctx.shadowBlur = 12;
    ctx.fillRect(px - 7, hdY - 1, 14, 3.5);
    ctx.shadowBlur = 0;
    // Ear pieces
    ctx.fillStyle = '#141f2e';
    ctx.fillRect(px - 11, hdY - 3, 3, 6);
    ctx.fillRect(px + 8, hdY - 3, 3, 6);

    // Rim lighting (right edge)
    ctx.strokeStyle = N; ctx.lineWidth = 1; ctx.globalAlpha = 0.3;
    ctx.shadowColor = N; ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.moveTo(px + 12, shY); ctx.lineTo(px + 10, hipY); ctx.stroke();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }

  _drawJump(ctx, px, py) {
    const S = '#1c2c3c', SK = '#c8b8a4', N = C.CYAN, A = C.PINK;
    const shY = py - 47, hipY = py - 20, hdY = py - 62;

    // Tucked legs
    this._limb(ctx, px - 6, hipY, px - 14, hipY + 8, 9, S);
    this._limb(ctx, px - 14, hipY + 8, px - 8, hipY + 18, 8, S);
    this._limb(ctx, px + 6, hipY, px + 14, hipY + 8, 9, S);
    this._limb(ctx, px + 14, hipY + 8, px + 8, hipY + 18, 8, S);
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.ellipse(px - 8, hipY + 20, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 8, hipY + 20, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = N; ctx.shadowColor = N; ctx.shadowBlur = 4;
    ctx.fillRect(px - 11, hipY + 22, 5, 1.5); ctx.fillRect(px + 5, hipY + 22, 5, 1.5);
    ctx.shadowBlur = 0;

    // Torso
    ctx.fillStyle = S;
    ctx.beginPath();
    ctx.moveTo(px - 12, shY); ctx.lineTo(px + 12, shY);
    ctx.lineTo(px + 10, hipY); ctx.lineTo(px - 10, hipY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = N; ctx.lineWidth = 1.5; ctx.shadowColor = N; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(px, shY + 2); ctx.lineTo(px, hipY - 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px - 9, shY + 9); ctx.lineTo(px + 9, shY + 9); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a1520'; ctx.fillRect(px - 11, hipY - 3, 22, 4);

    // Arms up and spread
    this._limb(ctx, px - 14, shY + 3, px - 22, shY - 12, 6, S);
    this._limb(ctx, px - 22, shY - 12, px - 16, shY - 24, 5, S);
    this._limb(ctx, px + 14, shY + 3, px + 22, shY - 12, 6, S);
    this._limb(ctx, px + 22, shY - 12, px + 16, shY - 24, 5, S);
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.arc(px - 16, shY - 25, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 16, shY - 25, 3.5, 0, Math.PI * 2); ctx.fill();

    // Neck & head
    ctx.strokeStyle = SK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, shY); ctx.lineTo(px, shY - 5); ctx.stroke();
    ctx.fillStyle = SK;
    ctx.beginPath(); ctx.arc(px, hdY, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.ellipse(px, hdY - 3, 10.5, 8.5, 0, Math.PI + 0.3, -0.3); ctx.fill();
    ctx.fillStyle = N; ctx.shadowColor = N; ctx.shadowBlur = 12;
    ctx.fillRect(px - 7, hdY - 1, 14, 3.5); ctx.shadowBlur = 0;
  }

  _drawSlide(ctx, px, py) {
    const S = '#1c2c3c', SK = '#c8b8a4', N = C.CYAN;
    const by = py - 4;

    // Legs extended forward
    this._limb(ctx, px, by, px + 16, by + 3, 9, S);
    this._limb(ctx, px + 16, by + 3, px + 34, by, 8, S);
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.ellipse(px + 37, by + 1, 8, 4.5, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = N; ctx.shadowColor = N; ctx.shadowBlur = 4;
    ctx.fillRect(px + 33, by + 4, 6, 2); ctx.shadowBlur = 0;

    // Body angled back
    ctx.save(); ctx.translate(px, by);
    ctx.rotate(-0.12);
    ctx.fillStyle = S; ctx.fillRect(-22, -9, 38, 16);
    ctx.strokeStyle = N; ctx.lineWidth = 1.5; ctx.shadowColor = N; ctx.shadowBlur = 5;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(14, 0); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.restore();

    // Trailing arm
    this._limb(ctx, px - 10, by - 4, px - 18, by + 10, 5, S);
    // Front arm bracing
    this._limb(ctx, px + 5, by - 5, px + 14, by + 3, 5, S);

    // Head low and forward
    ctx.fillStyle = SK;
    ctx.beginPath(); ctx.arc(px - 24, by - 5, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0c1822';
    ctx.beginPath(); ctx.ellipse(px - 24, by - 8, 9.5, 7, 0, Math.PI + 0.3, -0.3); ctx.fill();
    ctx.fillStyle = N; ctx.shadowColor = N; ctx.shadowBlur = 10;
    ctx.fillRect(px - 30, by - 6, 12, 2.5); ctx.shadowBlur = 0;
  }

  _drawGhost(ctx, x, y, phase, sliding, color) {
    ctx.fillStyle = color;
    if (sliding) {
      ctx.fillRect(x - 28, y - 10, 56, 14);
      ctx.beginPath(); ctx.arc(x - 24, y - 5, 7, 0, Math.PI * 2); ctx.fill();
    } else {
      const s = Math.sin(phase);
      // Torso
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 52); ctx.lineTo(x + 11, y - 52);
      ctx.lineTo(x + 9, y - 22); ctx.lineTo(x - 9, y - 22);
      ctx.closePath(); ctx.fill();
      // Head
      ctx.beginPath(); ctx.arc(x, y - 64, 9, 0, Math.PI * 2); ctx.fill();
      // Legs
      ctx.lineWidth = 7; ctx.strokeStyle = color; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 5, y - 22); ctx.lineTo(x - 5 + s * 9, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 5, y - 22); ctx.lineTo(x + 5 - s * 9, y); ctx.stroke();
      // Arms
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 13, y - 48); ctx.lineTo(x - 13 - s * 8, y - 35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 13, y - 48); ctx.lineTo(x + 13 + s * 8, y - 35); ctx.stroke();
    }
  }

  _drawObs(obs) {
    const ctx = this.ctx;
    const pr = this._proj(obs.z, obs.lane);
    if (pr.sc < 0.05) return;
    const s = pr.sc;

    ctx.save();
    ctx.translate(pr.x, pr.y);

    if (obs.type === 'barrier') {
      // === CONCRETE JERSEY BARRIER with holographic warning ===
      const w = 52 * s, h = 50 * s;
      // Base concrete shape (trapezoid)
      ctx.fillStyle = '#3a3535';
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4 * s, 0);
      ctx.lineTo(-w / 2, -h);
      ctx.lineTo(w / 2, -h);
      ctx.lineTo(w / 2 - 4 * s, 0);
      ctx.closePath();
      ctx.fill();
      // Concrete texture lines
      ctx.strokeStyle = '#4a4545'; ctx.lineWidth = 1 * s;
      for (let i = 1; i < 4; i++) {
        const ly = -h + (h / 4) * i;
        ctx.beginPath(); ctx.moveTo(-w / 2 + 2 * s, ly); ctx.lineTo(w / 2 - 2 * s, ly); ctx.stroke();
      }
      // Orange/white hazard stripes
      ctx.fillStyle = '#ff6b1a';
      for (let i = 0; i < 3; i++) {
        const sx = -w / 2 + 8 * s + i * 16 * s;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, -h + 4 * s); ctx.lineTo(sx + 8 * s, -h + 4 * s);
        ctx.lineTo(sx + 4 * s, -h / 2); ctx.lineTo(sx - 4 * s, -h / 2);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // Top holographic warning bar
      ctx.fillStyle = 'rgba(255,0,153,0.4)';
      ctx.shadowColor = C.PINK; ctx.shadowBlur = 10 * s;
      ctx.fillRect(-w / 2 + 2 * s, -h - 8 * s, w - 4 * s, 7 * s);
      // Warning X
      ctx.strokeStyle = C.PINK; ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -h - 6 * s); ctx.lineTo(8 * s, -h - 2 * s);
      ctx.moveTo(8 * s, -h - 6 * s); ctx.lineTo(-8 * s, -h - 2 * s);
      ctx.stroke();
      ctx.shadowBlur = 0;

    } else if (obs.type === 'low_wall') {
      // === ANCIENT STONE WALL with glowing runes ===
      const w = 62 * s, h = 18 * s;
      // Stone blocks
      ctx.fillStyle = '#4a4038';
      ctx.fillRect(-w / 2, -h, w, h);
      // Block lines
      ctx.strokeStyle = '#3a3028'; ctx.lineWidth = 1 * s;
      ctx.strokeRect(-w / 2, -h, w, h);
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-w / 4, -h / 2); ctx.lineTo(-w / 4, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 4, -h); ctx.lineTo(w / 4, -h / 2); ctx.stroke();
      // Moss/age patches
      ctx.fillStyle = 'rgba(40,80,40,0.3)';
      ctx.fillRect(-w / 2, -4 * s, 12 * s, 4 * s);
      ctx.fillRect(w / 4, -h, 10 * s, 5 * s);
      // Glowing runes
      ctx.strokeStyle = C.CYAN; ctx.lineWidth = 1.5 * s;
      ctx.shadowColor = C.CYAN; ctx.shadowBlur = 8 * s;
      const runeY = -h / 2 - 1 * s;
      ctx.beginPath();
      ctx.moveTo(-12 * s, runeY - 3 * s); ctx.lineTo(-6 * s, runeY + 3 * s);
      ctx.lineTo(0, runeY - 3 * s); ctx.lineTo(6 * s, runeY + 3 * s);
      ctx.lineTo(12 * s, runeY - 3 * s);
      ctx.stroke();
      ctx.shadowBlur = 0;

    } else if (obs.type === 'pillar') {
      // === TEMPLE PILLAR with energy field ===
      const w = 22 * s, h = 68 * s;
      // Stone pillar base
      ctx.fillStyle = '#504840';
      ctx.fillRect(-w / 2 - 3 * s, -6 * s, w + 6 * s, 6 * s);
      // Pillar shaft
      const pg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      pg.addColorStop(0, '#3a3430'); pg.addColorStop(0.5, '#605850');
      pg.addColorStop(1, '#3a3430');
      ctx.fillStyle = pg;
      ctx.fillRect(-w / 2, -h, w, h - 6 * s);
      // Capital (top decoration)
      ctx.fillStyle = '#504840';
      ctx.fillRect(-w / 2 - 4 * s, -h - 5 * s, w + 8 * s, 6 * s);
      // Vertical grooves
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 1 * s;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5 * s, -h + 2 * s); ctx.lineTo(i * 5 * s, -8 * s);
        ctx.stroke();
      }
      // Energy rings orbiting
      const t = this.frame * 0.04;
      ctx.strokeStyle = C.PURPLE; ctx.lineWidth = 1.5 * s;
      ctx.shadowColor = C.PURPLE; ctx.shadowBlur = 12 * s;
      for (let i = 0; i < 3; i++) {
        const ry = -h * 0.25 - i * h * 0.25;
        const rx = Math.sin(t + i * 2.1) * (w * 0.8);
        ctx.beginPath(); ctx.arc(rx, ry, 4 * s, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowBlur = 0;

    } else if (obs.type === 'debris') {
      // === FALLEN STATUE HEAD + RUBBLE ===
      // Rubble chunks
      ctx.fillStyle = '#4a4038';
      ctx.beginPath();
      ctx.moveTo(-18 * s, 0); ctx.lineTo(-14 * s, -10 * s);
      ctx.lineTo(-4 * s, -8 * s); ctx.lineTo(0, 0);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4 * s, 0); ctx.lineTo(8 * s, -6 * s);
      ctx.lineTo(16 * s, -4 * s); ctx.lineTo(14 * s, 0);
      ctx.closePath(); ctx.fill();
      // Statue head (profile, lying on side)
      ctx.fillStyle = '#605850';
      ctx.beginPath();
      ctx.ellipse(-2 * s, -18 * s, 14 * s, 11 * s, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Face detail
      ctx.fillStyle = '#504840';
      ctx.beginPath();
      ctx.arc(5 * s, -20 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill(); // eye socket
      ctx.beginPath();
      ctx.moveTo(8 * s, -17 * s); ctx.lineTo(12 * s, -16 * s); ctx.lineTo(9 * s, -14 * s);
      ctx.closePath(); ctx.fill(); // nose
      // Glowing crack
      ctx.strokeStyle = C.CYAN; ctx.lineWidth = 1.5 * s;
      ctx.shadowColor = C.CYAN; ctx.shadowBlur = 6 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -24 * s); ctx.lineTo(-4 * s, -16 * s);
      ctx.lineTo(-6 * s, -10 * s);
      ctx.stroke();
      ctx.shadowBlur = 0;

    } else if (obs.type === 'laser') {
      // === HORIZONTAL LASER BEAMS (must slide) ===
      const w = 55 * s;
      // Emitter posts
      ctx.fillStyle = '#2a2a2a';
      ctx.fillRect(-w / 2 - 4 * s, -42 * s, 6 * s, 42 * s);
      ctx.fillRect(w / 2 - 2 * s, -42 * s, 6 * s, 42 * s);
      // Laser beams
      ctx.strokeStyle = C.RED; ctx.lineWidth = 2 * s;
      ctx.shadowColor = C.RED; ctx.shadowBlur = 12 * s;
      for (let i = 0; i < 3; i++) {
        const ly = -12 * s - i * 12 * s;
        ctx.beginPath(); ctx.moveTo(-w / 2, ly); ctx.lineTo(w / 2, ly); ctx.stroke();
      }
      // Glow circles on emitters
      ctx.fillStyle = C.RED;
      for (let i = 0; i < 3; i++) {
        const ly = -12 * s - i * 12 * s;
        ctx.beginPath(); ctx.arc(-w / 2 - 1 * s, ly, 2.5 * s, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(w / 2 + 1 * s, ly, 2.5 * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;

    } else if (obs.type === 'crate') {
      // === STACKED TECH CRATES (must dodge) ===
      const cw = 28 * s, ch = 26 * s;
      // Bottom crate
      ctx.fillStyle = '#3a3a30';
      ctx.fillRect(-cw / 2, -ch, cw, ch);
      ctx.strokeStyle = '#555540'; ctx.lineWidth = 1 * s;
      ctx.strokeRect(-cw / 2, -ch, cw, ch);
      ctx.beginPath(); ctx.moveTo(-cw / 2, -ch / 2); ctx.lineTo(cw / 2, -ch / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -ch); ctx.lineTo(0, 0); ctx.stroke();
      // Top crate (offset)
      ctx.fillStyle = '#3a3a30';
      ctx.fillRect(-cw / 2 + 3 * s, -ch * 2 + 2 * s, cw, ch);
      ctx.strokeStyle = '#555540';
      ctx.strokeRect(-cw / 2 + 3 * s, -ch * 2 + 2 * s, cw, ch);
      // Neon label
      ctx.fillStyle = C.GOLD; ctx.shadowColor = C.GOLD; ctx.shadowBlur = 5 * s;
      ctx.fillRect(-6 * s, -ch + 4 * s, 12 * s, 5 * s);
      ctx.fillRect(-3 * s + 3 * s, -ch * 2 + 6 * s, 12 * s, 5 * s);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  _drawShard(sh) {
    const ctx = this.ctx;
    const pr = this._proj(sh.z, sh.lane);
    if (pr.sc < 0.05) return;
    const s = pr.sc;
    const bob = Math.sin(this.frame * 0.08 + sh.bob) * 5 * s;

    ctx.save();
    ctx.translate(pr.x, pr.y + bob - 18 * s);
    ctx.rotate(sh.rot);
    ctx.shadowColor = C.GOLD;
    ctx.shadowBlur = 12 * s;
    ctx.fillStyle = C.GOLD;
    const d = 8 * s;
    ctx.beginPath();
    ctx.moveTo(0, -d); ctx.lineTo(d * 0.7, 0);
    ctx.lineTo(0, d); ctx.lineTo(-d * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawPU(pu) {
    const ctx = this.ctx;
    const pr = this._proj(pu.z, pu.lane);
    if (pr.sc < 0.05) return;
    const s = pr.sc;
    const color = this._pColor(pu.type);
    const pulse = 1 + Math.sin(pu.pulse) * 0.12;

    ctx.save();
    ctx.translate(pr.x, pr.y - 22 * s);
    ctx.shadowColor = color;
    ctx.shadowBlur = 18 * s;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(0, 0, 14 * s * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = `bold ${Math.max(8, Math.floor(13 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sym = { dash: '\u25B6', magnet: 'M', shield: 'S', slowmo: 'T' };
    ctx.fillText(sym[pu.type] || '?', 0, 1);
    ctx.restore();
  }

  _drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.sz * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawWeather() {
    const ctx = this.ctx;
    if (this.weather === 'fog') {
      const fg = ctx.createLinearGradient(0, 0, 0, this.H);
      fg.addColorStop(0, 'rgba(140,150,170,0.25)');
      fg.addColorStop(0.5, 'rgba(140,150,170,0.12)');
      fg.addColorStop(1, 'rgba(140,150,170,0.04)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, this.W, this.H);
    } else if (this.weather === 'rain') {
      ctx.strokeStyle = 'rgba(100,140,255,0.25)';
      ctx.lineWidth = 1;
      for (const p of this.weatherPs) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2, p.y + p.len);
        ctx.stroke();
      }
    } else if (this.weather === 'sandstorm') {
      ctx.fillStyle = 'rgba(200,150,50,0.06)';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.fillStyle = 'rgba(200,160,80,0.4)';
      for (const p of this.weatherPs) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.sz, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawEnemy() {
    const ctx = this.ctx;
    const d = this.enemy.dist;
    const pr = this._proj(Math.min(d, MAX_DEPTH - 10), 0);
    const s = pr.sc * 1.8;
    const gl = this.enemy.glow;

    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.shadowColor = C.RED;
    ctx.shadowBlur = 20 * s;
    ctx.fillStyle = `rgba(25,0,0,${0.7 * s})`;
    ctx.beginPath();
    ctx.moveTo(0, -45 * s);
    ctx.quadraticCurveTo(-30 * s, -8 * s, -22 * s, 22 * s);
    ctx.quadraticCurveTo(0, 12 * s, 22 * s, 22 * s);
    ctx.quadraticCurveTo(30 * s, -8 * s, 0, -45 * s);
    ctx.fill();

    ctx.shadowBlur = 12 * s;
    ctx.fillStyle = `rgba(255,59,48,${0.5 + gl * 0.5})`;
    ctx.beginPath(); ctx.arc(-10 * s, -22 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10 * s, -22 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // === INPUT ===
  _onKey(e) {
    if (!this.running || this.paused) {
      if ((e.key === 'Escape' || e.key === 'p') && this.paused) {
        this.cb.onResumeRequest?.();
      }
      return;
    }
    switch (e.key) {
      case 'ArrowLeft': case 'a':
        e.preventDefault();
        if (this.player.lane > -1) { this.player.lane--; this.player.tx = this._lx(this.player.lane); }
        break;
      case 'ArrowRight': case 'd':
        e.preventDefault();
        if (this.player.lane < 1) { this.player.lane++; this.player.tx = this._lx(this.player.lane); }
        break;
      case 'ArrowUp': case 'w': case ' ':
        e.preventDefault();
        if (!this.player.jumping && !this.player.sliding) {
          this.player.jumping = true;
          this.player.vy = JUMP_VEL;
          this.audio.playJump();
        }
        break;
      case 'ArrowDown': case 's':
        e.preventDefault();
        if (!this.player.jumping) {
          this.player.sliding = true;
          this.player.slideT = SLIDE_FRAMES;
          this.audio.playSlide();
        }
        break;
      case 'Escape': case 'p':
        this.pause();
        this.cb.onPauseRequest?.();
        break;
      default: break;
    }
  }

  _onTouchStart(e) {
    if (!this.running || this.paused) return;
    e.preventDefault();
    this._ts = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  _onTouchEnd(e) {
    if (!this._ts || !this.running || this.paused) return;
    e.preventDefault();
    const dx = e.changedTouches[0].clientX - this._ts.x;
    const dy = e.changedTouches[0].clientY - this._ts.y;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    const thr = 30;

    if (ax > ay && ax > thr) {
      if (dx > 0 && this.player.lane < 1) { this.player.lane++; this.player.tx = this._lx(this.player.lane); }
      else if (dx < 0 && this.player.lane > -1) { this.player.lane--; this.player.tx = this._lx(this.player.lane); }
    } else if (ay > thr) {
      if (dy < 0 && !this.player.jumping && !this.player.sliding) {
        this.player.jumping = true; this.player.vy = JUMP_VEL; this.audio.playJump();
      } else if (dy > 0 && !this.player.jumping) {
        this.player.sliding = true; this.player.slideT = SLIDE_FRAMES; this.audio.playSlide();
      }
    }
    this._ts = null;
  }

  // Audio controls
  toggleMute() { return this.audio.toggleMute(); }
}
