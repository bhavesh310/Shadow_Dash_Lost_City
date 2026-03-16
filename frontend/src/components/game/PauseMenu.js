import React from 'react';
import { Play, LogOut, Volume2, VolumeX } from 'lucide-react';

export default function PauseMenu({ onResume, onQuit, muted, onToggleMute }) {
  return (
    <div className="game-overlay pause-entrance" data-testid="pause-menu">
      <div className="pause-panel">
        <h2 className="pause-title">PAUSED</h2>
        <div className="pause-buttons">
          <button className="neon-btn primary-btn" onClick={onResume} data-testid="resume-button">
            <Play size={20} />
            <span>RESUME</span>
          </button>
          <button className="neon-btn secondary-btn" onClick={onToggleMute} data-testid="mute-button">
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            <span>{muted ? 'UNMUTE' : 'MUTE'}</span>
          </button>
          <button className="neon-btn danger-btn" onClick={onQuit} data-testid="quit-button">
            <LogOut size={20} />
            <span>QUIT</span>
          </button>
        </div>
        <p className="pause-hint">Press ESC or P to resume</p>
      </div>
    </div>
  );
}
