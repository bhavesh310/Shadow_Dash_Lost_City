import React, { useRef, useState, useEffect, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { UpgradeManager } from '../game/UpgradeManager';
import MainMenu from '../components/game/MainMenu';
import GameHUD from '../components/game/GameHUD';
import GameOver from '../components/game/GameOver';
import PauseMenu from '../components/game/PauseMenu';
import UpgradeShop from '../components/game/UpgradeShop';
import LoadingScreen from '../components/game/LoadingScreen';

const upgradeManager = new UpgradeManager();

export default function GamePage() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [gameState, setGameState] = useState('loading');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(upgradeManager.highScore);
  const [shards, setShards] = useState(upgradeManager.shards);
  const [health, setHealth] = useState(3);
  const [distance, setDistance] = useState(0);
  const [activePowers, setActivePowers] = useState({});
  const [isNewHS, setIsNewHS] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setGameState('menu'), 2200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new GameEngine(canvasRef.current, {
      onScoreUpdate: (s) => setScore(s),
      onHealthUpdate: (h) => setHealth(h),
      onShardsUpdate: (s) => setShards(prev => { upgradeManager.shards = upgradeManager.shards + 1; return s; }),
      onDistanceUpdate: (d) => setDistance(d),
      onPowerUpActivate: (p) => setActivePowers({ ...p }),
      onPauseRequest: () => setGameState('paused'),
      onResumeRequest: () => {
        setGameState('playing');
        engine.resume();
      },
      onGameOver: (finalScore, finalShards) => {
        const isNew = upgradeManager.saveHighScore(finalScore);
        upgradeManager.addShards(finalShards);
        setHighScore(upgradeManager.highScore);
        setShards(upgradeManager.shards);
        setIsNewHS(isNew);
        setGameState('gameover');
      },
    });
    engineRef.current = engine;
    return () => engine.cleanup();
  }, []);

  const startGame = useCallback(() => {
    setGameState('playing');
    setScore(0);
    setHealth(3 + Math.floor((upgradeManager.upgrades.stamina || 0) / 3));
    setShards(upgradeManager.shards);
    setActivePowers({});
    setIsNewHS(false);
    setDistance(0);
    engineRef.current?.start(upgradeManager.upgrades);
  }, []);

  const pauseGame = useCallback(() => {
    setGameState('paused');
    engineRef.current?.pause();
  }, []);

  const resumeGame = useCallback(() => {
    setGameState('playing');
    engineRef.current?.resume();
  }, []);

  const goToMenu = useCallback(() => {
    engineRef.current?.stop();
    setGameState('menu');
  }, []);

  const openShop = useCallback(() => setGameState('shop'), []);

  const closeShop = useCallback(() => {
    setShards(upgradeManager.shards);
    setGameState('menu');
  }, []);

  const toggleMute = useCallback(() => {
    const m = engineRef.current?.toggleMute();
    setMuted(m);
  }, []);

  // Keyboard resume from pause
  useEffect(() => {
    const handler = (e) => {
      if ((e.key === 'Escape' || e.key === 'p') && gameState === 'paused') {
        resumeGame();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [gameState, resumeGame]);

  return (
    <div className="game-container" data-testid="game-container">
      <canvas ref={canvasRef} className="game-canvas" data-testid="game-canvas" />
      {gameState === 'loading' && <LoadingScreen />}
      {gameState === 'menu' && (
        <MainMenu onPlay={startGame} onShop={openShop} highScore={highScore} muted={muted} onToggleMute={toggleMute} />
      )}
      {gameState === 'playing' && (
        <GameHUD score={score} health={health} shards={shards} activePowers={activePowers} onPause={pauseGame} distance={distance} />
      )}
      {gameState === 'paused' && <PauseMenu onResume={resumeGame} onQuit={goToMenu} muted={muted} onToggleMute={toggleMute} />}
      {gameState === 'gameover' && (
        <GameOver score={score} highScore={highScore} isNewHighScore={isNewHS} onRestart={startGame} onMenu={goToMenu} shards={shards} />
      )}
      {gameState === 'shop' && (
        <UpgradeShop upgradeManager={upgradeManager} shards={shards} onShardsUpdate={setShards} onClose={closeShop} />
      )}
    </div>
  );
}
