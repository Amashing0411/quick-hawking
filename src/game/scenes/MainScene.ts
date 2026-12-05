import Phaser from 'phaser';
import { ChunkManager, TILE_SIZE } from '../ChunkManager';

export default class MainScene extends Phaser.Scene {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private player!: Phaser.GameObjects.Rectangle;
  private basePlayerSpeed = 100;
  private playerSpeed = 100; 
  private chunkManager!: ChunkManager;
  private minimap!: Phaser.Cameras.Scene2D.Camera;

  private playerRace: string = 'Human';
  private playerTraits: string[] = [];
  
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private bKey!: Phaser.Input.Keyboard.Key;
  private num1Key!: Phaser.Input.Keyboard.Key;
  private num2Key!: Phaser.Input.Keyboard.Key;
  
  private buildMode: boolean = false;
  private buildItem: 'wall' | 'floor' = 'wall';
  private buildCursor!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('MainScene');
  }

  init(data: { race: string, traits: string[] }) {
      this.playerRace = data?.race || 'Human';
      this.playerTraits = data?.traits || [];
      
      this.playerSpeed = this.basePlayerSpeed;
      if (this.playerTraits.includes('Swift')) {
          this.playerSpeed *= 1.3;
      }
  }

  private generateTexture(name: string, color: number) {
      const graphics = this.add.graphics();
      graphics.fillStyle(color);
      graphics.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      graphics.generateTexture(name, TILE_SIZE, TILE_SIZE);
      graphics.clear();
  }

  preload() {
    this.generateTexture('tile_deep_water', 0x0F172A); 
    this.generateTexture('tile_water', 0x1E3A8A); 
    this.generateTexture('tile_sand', 0x453E32); 
    this.generateTexture('tile_grass', 0x3F4E35); 
    this.generateTexture('tile_deep_grass', 0x1A2F1C); 
    this.generateTexture('tile_dirt', 0x3A2E26); 
    this.generateTexture('tile_mountain', 0x27272A); 
    
    // Building Textures
    this.generateTexture('tile_stone_wall', 0x71717a); // Light grey wall
    this.generateTexture('tile_wood_floor', 0x78350f); // Dark wood floor
  }

  create() {
    this.cameras.main.setBackgroundColor('#000000');
    this.chunkManager = new ChunkManager(this);

    let targetTexture = 'tile_grass'; 
    if (this.playerRace === 'Dwarf') targetTexture = 'tile_dirt';
    else if (this.playerRace === 'Elf') targetTexture = 'tile_deep_grass';
    else if (this.playerRace === 'Void-Touched') targetTexture = 'tile_sand';

    let startX = 0; let startY = 0;
    let found = false; let searchRadius = 0;
    
    while (!found && searchRadius < 4000) {
        for (let x = -searchRadius; x <= searchRadius; x += TILE_SIZE) {
            for (let y = -searchRadius; y <= searchRadius; y += TILE_SIZE) {
                const tileData = this.chunkManager.getTileData(x, y);
                if (tileData.passable && tileData.texture === targetTexture) {
                    startX = x; startY = y; found = true; break;
                }
            }
            if (found) break;
        }
        searchRadius += TILE_SIZE;
    }

    this.player = this.add.rectangle(startX, startY, 10, 10, 0x9ca3af);
    this.player.setDepth(10); 

    this.cameras.main.startFollow(this.player);
    let baseZoom = 2.0;
    if (this.playerTraits.includes('Eagle Eyed')) baseZoom = 1.3;
    this.cameras.main.setZoom(baseZoom); 

    const minimapSize = 200;
    this.minimap = this.cameras.add(this.scale.width - minimapSize - 20, 20, minimapSize, minimapSize)
        .setZoom(0.15) 
        .setName('mini');
    this.minimap.setBackgroundColor(0x000000);
    this.minimap.startFollow(this.player);
    this.minimap.setAlpha(0.8);

    if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.bKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
        this.num1Key = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
        this.num2Key = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
    }

    // Build cursor
    this.buildCursor = this.add.rectangle(0, 0, TILE_SIZE, TILE_SIZE, 0xffffff, 0.5);
    this.buildCursor.setDepth(20);
    this.buildCursor.setVisible(false);

    // Handle inputs
    this.input.keyboard?.on('keydown-SPACE', () => this.tryGather());
    this.input.keyboard?.on('keydown-B', () => {
        this.buildMode = !this.buildMode;
        this.buildCursor.setVisible(this.buildMode);
    });
    this.input.keyboard?.on('keydown-ONE', () => this.buildItem = 'wall');
    this.input.keyboard?.on('keydown-TWO', () => this.buildItem = 'floor');

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.buildMode) this.tryBuild(pointer.worldX, pointer.worldY);
    });

    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
        this.minimap.setPosition(gameSize.width - minimapSize - 20, 20);
    });
  }

  private tryGather() {
      // Check adjacent tiles for resources
      const offsets = [
          {x: 0, y: -TILE_SIZE}, {x: 0, y: TILE_SIZE}, 
          {x: -TILE_SIZE, y: 0}, {x: TILE_SIZE, y: 0},
          {x: 0, y: 0}
      ];

      for (const off of offsets) {
          const checkX = this.player.x + off.x;
          const checkY = this.player.y + off.y;
          const res = this.chunkManager.getResourceAt(checkX, checkY);
          
          if (res) {
              const tileX = Math.floor(checkX / TILE_SIZE);
              const tileY = Math.floor(checkY / TILE_SIZE);
              this.chunkManager.destroyedResources.add(`${tileX},${tileY}`);
              this.chunkManager.reloadChunksAround(this.player.x, this.player.y);
              
              // Emit event to React UI
              if (res === 'tree') window.dispatchEvent(new CustomEvent('inventory-add', { detail: { item: 'wood', amount: 3 } }));
              if (res === 'rock') window.dispatchEvent(new CustomEvent('inventory-add', { detail: { item: 'stone', amount: 3 } }));
              
              break; // Gather one at a time
          }
      }
  }

  private tryBuild(worldX: number, worldY: number) {
      const tileX = Math.floor(worldX / TILE_SIZE);
      const tileY = Math.floor(worldY / TILE_SIZE);
      const coordKey = `${tileX},${tileY}`;

      // Check distance from player (max 4 tiles away)
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, tileX * TILE_SIZE, tileY * TILE_SIZE);
      if (dist > TILE_SIZE * 4) return;

      // Ask React if we have enough resources
      const ev = new CustomEvent('inventory-consume', { detail: { type: this.buildItem }});
      window.dispatchEvent(ev);
  }

  // Called from React if consumption succeeded
  public confirmBuild(item: 'wall' | 'floor') {
      const tileX = Math.floor(this.buildCursor.x / TILE_SIZE);
      const tileY = Math.floor(this.buildCursor.y / TILE_SIZE);
      const coordKey = `${tileX},${tileY}`;

      this.chunkManager.placedStructures.set(coordKey, item);
      this.chunkManager.reloadChunksAround(this.player.x, this.player.y);
  }

  update(time: number, delta: number) {
    if (!this.cursors) return;

    if (this.buildMode) {
        const pointer = this.input.activePointer;
        const tileX = Math.floor(pointer.worldX / TILE_SIZE);
        const tileY = Math.floor(pointer.worldY / TILE_SIZE);
        this.buildCursor.setPosition(tileX * TILE_SIZE + TILE_SIZE/2, tileY * TILE_SIZE + TILE_SIZE/2);
        this.buildCursor.fillColor = this.buildItem === 'wall' ? 0x71717a : 0x78350f;
    }

    let velocityX = 0; let velocityY = 0;
    if (this.cursors.left.isDown) velocityX = -1;
    else if (this.cursors.right.isDown) velocityX = 1;

    if (this.cursors.up.isDown) velocityY = -1;
    else if (this.cursors.down.isDown) velocityY = 1;

    if (velocityX !== 0 && velocityY !== 0) {
        velocityX *= 0.7071; velocityY *= 0.7071;
    }

    const currentTile = this.chunkManager.getTileData(this.player.x, this.player.y);
    const speed = this.playerSpeed * currentTile.speedModifier * (delta / 1000);

    const nextX = this.player.x + (velocityX * speed);
    const nextY = this.player.y + (velocityY * speed);

    const size = 5; 
    const canMoveX = 
        this.chunkManager.getTileData(nextX - size, this.player.y - size).passable &&
        this.chunkManager.getTileData(nextX + size, this.player.y - size).passable &&
        this.chunkManager.getTileData(nextX - size, this.player.y + size).passable &&
        this.chunkManager.getTileData(nextX + size, this.player.y + size).passable;

    const canMoveY = 
        this.chunkManager.getTileData(this.player.x - size, nextY - size).passable &&
        this.chunkManager.getTileData(this.player.x + size, nextY - size).passable &&
        this.chunkManager.getTileData(this.player.x - size, nextY + size).passable &&
        this.chunkManager.getTileData(this.player.x + size, nextY + size).passable;

    if (canMoveX) this.player.x = nextX;
    if (canMoveY) this.player.y = nextY;

    this.chunkManager.update(this.player.x, this.player.y);
  }
}
