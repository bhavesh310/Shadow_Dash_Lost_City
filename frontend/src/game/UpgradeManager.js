// Shadow Dash: Lost City - Upgrade Manager
// Handles localStorage persistence for skill upgrades, currency, and high scores

const STORAGE_KEYS = {
  UPGRADES: 'shadow_dash_upgrades',
  SHARDS: 'shadow_dash_shards',
  HIGHSCORE: 'shadow_dash_highscore',
};

export const UPGRADE_DEFS = {
  speed: { name: 'Speed Boost', desc: 'Increase base running speed', icon: 'Zap', max: 10, baseCost: 80, mult: 1.4 },
  stamina: { name: 'Stamina', desc: 'Extra health points', icon: 'Heart', max: 10, baseCost: 100, mult: 1.5 },
  magnetRadius: { name: 'Magnet Range', desc: 'Wider shard attraction', icon: 'Magnet', max: 10, baseCost: 120, mult: 1.4 },
  shieldDuration: { name: 'Shield Duration', desc: 'Longer shield protection', icon: 'Shield', max: 10, baseCost: 150, mult: 1.5 },
  dashDuration: { name: 'Dash Duration', desc: 'Extended speed boost', icon: 'Flame', max: 10, baseCost: 150, mult: 1.5 },
};

export class UpgradeManager {
  constructor() {
    this.upgrades = this._loadUpgrades();
    this.shards = this._loadNumber(STORAGE_KEYS.SHARDS);
    this.highScore = this._loadNumber(STORAGE_KEYS.HIGHSCORE);
  }

  _loadUpgrades() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.UPGRADES);
      if (saved) return JSON.parse(saved);
    } catch (e) { /* ignore */ }
    return { speed: 0, stamina: 0, magnetRadius: 0, shieldDuration: 0, dashDuration: 0 };
  }

  _saveUpgrades() {
    localStorage.setItem(STORAGE_KEYS.UPGRADES, JSON.stringify(this.upgrades));
  }

  _loadNumber(key) {
    return parseInt(localStorage.getItem(key) || '0', 10);
  }

  _saveNumber(key, val) {
    localStorage.setItem(key, val.toString());
  }

  saveShards() {
    this._saveNumber(STORAGE_KEYS.SHARDS, this.shards);
  }

  addShards(amount) {
    this.shards += amount;
    this.saveShards();
  }

  saveHighScore(score) {
    if (score > this.highScore) {
      this.highScore = score;
      this._saveNumber(STORAGE_KEYS.HIGHSCORE, score);
      return true;
    }
    return false;
  }

  getUpgradeCost(type) {
    const def = UPGRADE_DEFS[type];
    if (!def) return Infinity;
    return Math.floor(def.baseCost * Math.pow(def.mult, this.upgrades[type] || 0));
  }

  canUpgrade(type) {
    const def = UPGRADE_DEFS[type];
    if (!def) return false;
    const level = this.upgrades[type] || 0;
    return level < def.max && this.shards >= this.getUpgradeCost(type);
  }

  isMaxed(type) {
    const def = UPGRADE_DEFS[type];
    if (!def) return true;
    return (this.upgrades[type] || 0) >= def.max;
  }

  upgrade(type) {
    if (!this.canUpgrade(type)) return false;
    this.shards -= this.getUpgradeCost(type);
    this.upgrades[type] = (this.upgrades[type] || 0) + 1;
    this._saveUpgrades();
    this.saveShards();
    return true;
  }
}
