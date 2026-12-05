import Phaser from 'phaser';
import MainScene from './scenes/MainScene';

export const GameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: '100%',
    height: '100%',
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  // Do not put instances here directly, we will use scene.add dynamically
  // so we can pass data to it in the init function.
};

const StartGame = (parent: string, data: any) => {
  const game = new Phaser.Game({ ...GameConfig, parent });
  game.scene.add('MainScene', MainScene, true, data);
  return game;
};

export default StartGame;
