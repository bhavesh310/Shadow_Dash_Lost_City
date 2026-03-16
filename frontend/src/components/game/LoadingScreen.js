import React from 'react';

export default function LoadingScreen() {
  return (
    <div className="game-overlay loading-screen" data-testid="loading-screen">
      <div className="loading-content">
        <div className="loading-spinner" />
        <h1 className="loading-title">SHADOW DASH</h1>
        <p className="loading-sub">LOST CITY</p>
        <div className="loading-bar-track">
          <div className="loading-bar-fill" />
        </div>
        <p className="loading-hint">Initializing cyber-temple...</p>
      </div>
    </div>
  );
}
