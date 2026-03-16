import React, { useState } from 'react';
import { ArrowLeft, Zap, Heart, Magnet, Shield, Flame, Lock, Check } from 'lucide-react';
import { Progress } from '../../components/ui/progress';
import { UPGRADE_DEFS } from '../../game/UpgradeManager';

const ICONS = {
  Zap: Zap,
  Heart: Heart,
  Magnet: Magnet,
  Shield: Shield,
  Flame: Flame,
};

export default function UpgradeShop({ upgradeManager, shards, onShardsUpdate, onClose }) {
  const [, forceUpdate] = useState(0);

  const handleUpgrade = (type) => {
    if (upgradeManager.upgrade(type)) {
      onShardsUpdate(upgradeManager.shards);
      forceUpdate(n => n + 1);
    }
  };

  return (
    <div className="game-overlay shop-entrance" data-testid="upgrade-shop">
      <div className="shop-container">
        <div className="shop-header">
          <button className="neon-btn secondary-btn shop-back" onClick={onClose} data-testid="shop-close-button">
            <ArrowLeft size={18} />
            <span>BACK</span>
          </button>
          <h2 className="shop-title">UPGRADES</h2>
          <div className="shop-currency">
            <Zap size={16} className="shard-icon" />
            <span data-testid="shop-shards">{shards}</span>
          </div>
        </div>

        <div className="shop-grid">
          {Object.entries(UPGRADE_DEFS).map(([key, def]) => {
            const level = upgradeManager.upgrades[key] || 0;
            const maxed = level >= def.max;
            const cost = upgradeManager.getUpgradeCost(key);
            const canBuy = upgradeManager.canUpgrade(key);
            const Icon = ICONS[def.icon] || Zap;

            return (
              <div key={key} className="upgrade-card" data-testid={`upgrade-${key}`}>
                <div className="uc-icon-wrap">
                  <Icon size={24} className="uc-icon" />
                </div>
                <div className="uc-info">
                  <h3 className="uc-name">{def.name}</h3>
                  <p className="uc-desc">{def.desc}</p>
                  <div className="uc-level">
                    <span>LVL {level} / {def.max}</span>
                    <Progress value={(level / def.max) * 100} className="uc-progress" />
                  </div>
                </div>
                <button
                  className={`uc-buy-btn ${maxed ? 'maxed' : canBuy ? 'available' : 'locked'}`}
                  onClick={() => handleUpgrade(key)}
                  disabled={!canBuy}
                  data-testid={`buy-${key}`}
                >
                  {maxed ? (
                    <><Check size={14} /> MAX</>
                  ) : (
                    <><Zap size={12} /> {cost}</>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
