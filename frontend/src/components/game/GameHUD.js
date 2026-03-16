import React from 'react';
import { Pause, Zap, Shield, Magnet, Timer } from 'lucide-react';

export default function GameHUD({ score, health, shards, activePowers, onPause, distance }) {
  return (
    <div className="hud-overlay" data-testid="game-hud">
      <div className="hud-top-bar">
        <div className="hud-score-box" data-testid="hud-score">
          <span className="score-num">{Math.floor(score).toLocaleString()}</span>
          <span className="score-lbl">SCORE</span>
        </div>

        <div className="hud-dist" data-testid="hud-distance">
          {Math.floor(distance)}m
        </div>

        <button className="hud-btn" onClick={onPause} data-testid="pause-button">
          <Pause size={22} />
        </button>
      </div>

      <div className="hud-bottom-bar">
        <div className="hud-health" data-testid="hud-health">
          {[...Array(Math.max(3, health + 1))].map((_, i) => (
            <div key={i} className={`h-pip ${i < health ? 'active' : ''}`} />
          ))}
        </div>

        <div className="hud-powers" data-testid="hud-powers">
          {activePowers.dash > 0 && <div className="pw-ind dash" data-testid="power-dash"><Zap size={14} /></div>}
          {activePowers.shield > 0 && <div className="pw-ind shield" data-testid="power-shield"><Shield size={14} /></div>}
          {activePowers.magnet > 0 && <div className="pw-ind magnet" data-testid="power-magnet"><Magnet size={14} /></div>}
          {activePowers.slowmo > 0 && <div className="pw-ind slowmo" data-testid="power-slowmo"><Timer size={14} /></div>}
        </div>

        <div className="hud-shards" data-testid="hud-shards">
          <Zap size={14} className="shard-icon" />
          <span>{shards}</span>
        </div>
      </div>
    </div>
  );
}
