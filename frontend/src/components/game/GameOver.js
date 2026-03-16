import React from 'react';
import { RotateCcw, Home, Trophy, Zap } from 'lucide-react';

export default function GameOver({ score, highScore, isNewHighScore, onRestart, onMenu, shards }) {
  return (
    <div className="game-overlay gameover-entrance" data-testid="game-over-screen">
      <div className="go-panel">
        <h2 className="go-title">GAME OVER</h2>

        {isNewHighScore && (
          <div className="new-hs-badge" data-testid="new-highscore-badge">
            <Trophy size={18} />
            <span>NEW HIGH SCORE!</span>
          </div>
        )}

        <div className="go-stats">
          <div className="go-stat" data-testid="final-score">
            <span className="go-stat-val">{Math.floor(score).toLocaleString()}</span>
            <span className="go-stat-lbl">SCORE</span>
          </div>
          <div className="go-stat">
            <span className="go-stat-val">{highScore.toLocaleString()}</span>
            <span className="go-stat-lbl">BEST</span>
          </div>
          <div className="go-stat">
            <span className="go-stat-val"><Zap size={16} className="inline-shard" /> {shards}</span>
            <span className="go-stat-lbl">SHARDS</span>
          </div>
        </div>

        <div className="go-buttons">
          <button className="neon-btn primary-btn" onClick={onRestart} data-testid="restart-button">
            <RotateCcw size={20} />
            <span>RETRY</span>
          </button>
          <button className="neon-btn secondary-btn" onClick={onMenu} data-testid="menu-button">
            <Home size={20} />
            <span>MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
}
