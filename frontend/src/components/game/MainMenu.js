import React from 'react';
import { Play, ShoppingBag, Trophy, Volume2, VolumeX } from 'lucide-react';

export default function MainMenu({ onPlay, onShop, highScore, muted, onToggleMute }) {
  return (
    <div className="game-overlay menu-entrance" data-testid="main-menu">
      <div className="menu-bg-gradient" />
      <div className="menu-content">
        <div className="title-block">
          <h1 className="game-title" data-testid="game-title">
            SHADOW
            <span className="title-accent">DASH</span>
          </h1>
          <p className="game-subtitle">LOST CITY</p>
        </div>

        <div className="menu-buttons">
          <button className="neon-btn primary-btn" onClick={onPlay} data-testid="play-button">
            <Play size={22} />
            <span>PLAY</span>
          </button>
          <button className="neon-btn secondary-btn" onClick={onShop} data-testid="shop-button">
            <ShoppingBag size={20} />
            <span>UPGRADES</span>
          </button>
        </div>

        {highScore > 0 && (
          <div className="hs-badge" data-testid="high-score-display">
            <Trophy size={16} />
            <span>BEST: {highScore.toLocaleString()}</span>
          </div>
        )}

        <div className="controls-hint">
          <p>Arrow Keys / WASD to Move &middot; Space / Up to Jump &middot; Down to Slide</p>
        </div>

        <button
          className="mute-toggle menu-mute"
          onClick={onToggleMute}
          data-testid="menu-mute-button"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
    </div>
  );
}
