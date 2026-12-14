import './style.css';
import { RetroAudio } from './engine/audio';
import { InputManager } from './engine/input';
import { GameLoop } from './engine/loop';
import { FaithGame } from './game/core';
import { PixelRenderer } from './graphics/renderer';
import { createSpriteBank } from './graphics/sprites';
import { HudController } from './ui/hud';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiLayer = document.getElementById('ui-layer') as HTMLElement;

const audio = new RetroAudio();
const sprites = createSpriteBank();
const renderer = new PixelRenderer(canvas, sprites);
const input = new InputManager(canvas, () => audio.unlock());

let loop: GameLoop;
const game = new FaithGame(sprites, audio, (sec) => loop.triggerHitstop(sec));

const hud = new HudController(uiLayer, {
  onSelectStarter: (id) => {
    audio.unlock();
    game.setStarter(id);
    hud.sync(game.getHudSnapshot());
  },
  onStart: () => {
    audio.unlock();
    game.startRun();
  },
  onToggleMute: () => {
    audio.unlock();
    return audio.toggleMute();
  },
  isMuted: () => audio.isMuted(),
});

loop = new GameLoop(
  (dt) => {
    game.update(dt, input, renderer.viewWidth, renderer.viewHeight);
    hud.sync(game.getHudSnapshot());
  },
  () => {
    renderer.render(game.buildRenderSnapshot(input.getJoystickVisual()));
  }
);

hud.sync(game.getHudSnapshot());
loop.start();
