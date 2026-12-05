import Phaser from 'phaser';
import { createNoise2D } from 'simplex-noise';

const CHUNK_SIZE = 32; 
export const TILE_SIZE = 16;  

function pseudoRandom(x: number, y: number) {
    const sin = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return sin - Math.floor(sin);
}

export interface Resource {
    type: 'tree' | 'rock';
    x: number;
    y: number;
    sprite: Phaser.GameObjects.Rectangle;
}

export class ChunkManager {
  private scene: Phaser.Scene;
  private noise2D: ReturnType<typeof createNoise2D>;
  private loadedChunks: Map<string, { tiles: Phaser.GameObjects.Image[], resources: Resource[] }> = new Map();
  private chunkSizeInPixels: number;

  public destroyedResources = new Set<string>(); // "x,y"
  public placedStructures = new Map<string, string>(); // "x,y" -> "wall" | "floor"

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.noise2D = createNoise2D(); 
    this.chunkSizeInPixels = CHUNK_SIZE * TILE_SIZE;
  }

  // Force a chunk reload when placing or destroying things
  reloadChunksAround(playerX: number, playerY: number) {
      // Simplest way is to just clear and let update rebuild
      for (const [key, chunk] of this.loadedChunks.entries()) {
          chunk.tiles.forEach(t => t.destroy());
          chunk.resources.forEach(r => r.sprite.destroy());
      }
      this.loadedChunks.clear();
      this.update(playerX, playerY);
  }

  update(playerX: number, playerY: number) {
    const currentChunkX = Math.floor(playerX / this.chunkSizeInPixels);
    const currentChunkY = Math.floor(playerY / this.chunkSizeInPixels);

    const activeChunks = new Set<string>();

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        const chunkX = currentChunkX + x;
        const chunkY = currentChunkY + y;
        const key = `${chunkX},${chunkY}`;
        activeChunks.add(key);

        if (!this.loadedChunks.has(key)) {
          this.loadChunk(chunkX, chunkY, key);
        }
      }
    }

    for (const [key, chunk] of this.loadedChunks.entries()) {
      if (!activeChunks.has(key)) {
        chunk.tiles.forEach(tile => tile.destroy());
        chunk.resources.forEach(res => res.sprite.destroy());
        this.loadedChunks.delete(key);
      }
    }
  }

  private fbm(x: number, y: number, octaves: number): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0; 
    for(let i=0; i<octaves; i++) {
        total += this.noise2D(x * frequency, y * frequency) * amplitude;
        maxValue += amplitude;
        amplitude *= 0.5;
        frequency *= 2;
    }
    return total / maxValue;
  }

  public getTileData(worldX: number, worldY: number) {
      const tileX = Math.floor(worldX / TILE_SIZE);
      const tileY = Math.floor(worldY / TILE_SIZE);
      const coordKey = `${tileX},${tileY}`;

      const structure = this.placedStructures.get(coordKey);
      if (structure === 'wall') {
          return { texture: 'tile_stone_wall', passable: false, speedModifier: 1.0, tileX, tileY };
      } else if (structure === 'floor') {
          return { texture: 'tile_wood_floor', passable: true, speedModifier: 1.2, tileX, tileY };
      }

      const elevation = this.fbm(tileX * 0.005, tileY * 0.005, 4);
      const moisture = this.fbm(tileX * 0.01 + 10000, tileY * 0.01 + 10000, 3);

      let texture = 'tile_water';
      let passable = true;
      let speedModifier = 1.0;

      if (elevation < -0.3) {
          texture = 'tile_deep_water';
          passable = false; 
      } else if (elevation < 0) {
          texture = 'tile_water';
          speedModifier = 0.5; 
      } else if (elevation < 0.1) {
          texture = 'tile_sand';
      } else {
          if (elevation > 0.6) {
              texture = 'tile_mountain';
              passable = false; 
          } else if (moisture < -0.2) {
              texture = 'tile_dirt';
          } else if (moisture > 0.3) {
              texture = 'tile_deep_grass';
          } else {
              texture = 'tile_grass';
          }
      }

      // Check for natural resources blocking movement
      if (!this.destroyedResources.has(coordKey) && passable) {
          const rand = pseudoRandom(tileX, tileY);
          let hasTree = (texture === 'tile_deep_grass' && rand < 0.4) || (texture === 'tile_grass' && rand < 0.05);
          let hasRock = (texture === 'tile_dirt' && rand < 0.1);
          if (hasTree || hasRock) {
              passable = false; // Cannot walk through trees/rocks
          }
      }

      return { texture, passable, speedModifier, tileX, tileY };
  }

  // Returns resource at given pixel coordinates, if any
  public getResourceAt(worldX: number, worldY: number): string | null {
      const tileX = Math.floor(worldX / TILE_SIZE);
      const tileY = Math.floor(worldY / TILE_SIZE);
      const coordKey = `${tileX},${tileY}`;

      if (this.destroyedResources.has(coordKey) || this.placedStructures.has(coordKey)) {
          return null;
      }

      const elevation = this.fbm(tileX * 0.005, tileY * 0.005, 4);
      const moisture = this.fbm(tileX * 0.01 + 10000, tileY * 0.01 + 10000, 3);
      if (elevation < 0.1 || elevation > 0.6) return null; // No trees in water/mountains

      let texture = 'tile_grass';
      if (moisture < -0.2) texture = 'tile_dirt';
      else if (moisture > 0.3) texture = 'tile_deep_grass';

      const rand = pseudoRandom(tileX, tileY);
      if ((texture === 'tile_deep_grass' && rand < 0.4) || (texture === 'tile_grass' && rand < 0.05)) {
          return 'tree';
      }
      if (texture === 'tile_dirt' && rand < 0.1) {
          return 'rock';
      }
      return null;
  }

  private loadChunk(chunkX: number, chunkY: number, key: string) {
    const tiles: Phaser.GameObjects.Image[] = [];
    const resources: Resource[] = [];
    const startX = chunkX * CHUNK_SIZE;
    const startY = chunkY * CHUNK_SIZE;

    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let y = 0; y < CHUNK_SIZE; y++) {
        const worldTileX = startX + x;
        const worldTileY = startY + y;
        const coordKey = `${worldTileX},${worldTileY}`;

        const screenX = worldTileX * TILE_SIZE + TILE_SIZE / 2;
        const screenY = worldTileY * TILE_SIZE + TILE_SIZE / 2;

        const tileData = this.getTileData(screenX, screenY);
        
        const tile = this.scene.add.image(screenX, screenY, tileData.texture);
        tile.setDepth(0); 
        tiles.push(tile);

        // Render natural resource if it exists and hasn't been destroyed/replaced
        if (!this.placedStructures.has(coordKey) && !this.destroyedResources.has(coordKey)) {
            const rand = pseudoRandom(worldTileX, worldTileY);
            let resType = null;
            if ((tileData.texture === 'tile_deep_grass' && rand < 0.4) || (tileData.texture === 'tile_grass' && rand < 0.05)) resType = 'tree';
            else if (tileData.texture === 'tile_dirt' && rand < 0.1) resType = 'rock';

            if (resType) {
                const color = resType === 'tree' ? 0x022c22 : 0x52525b; // Very dark green for tree
                const size = resType === 'tree' ? 14 : 10;
                const sprite = this.scene.add.rectangle(screenX, screenY, size, size, color);
                sprite.setDepth(1);
                resources.push({ type: resType as 'tree'|'rock', x: worldTileX, y: worldTileY, sprite });
            }
        }
      }
    }

    this.loadedChunks.set(key, { tiles, resources });
  }
}
