"use client";

import { useEffect, useRef } from 'react';
import StartGame from '../game/PhaserGame';
import MainScene from '../game/scenes/MainScene';

export default function PhaserGameComponent({ race, traits, inventory, setInventory }: { race: string, traits: string[], inventory: any, setInventory: any }) {
  const gameRef = useRef<Phaser.Game | null>(null);
  
  // Use a mutable ref for inventory to avoid stale closures in event listeners
  const invRef = useRef(inventory);
  useEffect(() => {
      invRef.current = inventory;
  }, [inventory]);

  useEffect(() => {
    if (!gameRef.current) {
      gameRef.current = StartGame('game-container', { race, traits });
    }

    const handleAdd = (e: any) => {
        const { item, amount } = e.detail;
        setInventory((prev: any) => ({ ...prev, [item]: prev[item] + amount }));
    };

    const handleConsume = (e: any) => {
        const type = e.detail.type;
        const currentInv = invRef.current;
        
        let costItem = type === 'wall' ? 'stone' : 'wood';
        let cost = 5;

        if (currentInv[costItem] >= cost) {
            setInventory((prev: any) => ({ ...prev, [costItem]: prev[costItem] - cost }));
            // Tell Phaser it succeeded
            const scene = gameRef.current?.scene.getScene('MainScene') as MainScene;
            if (scene) scene.confirmBuild(type);
        }
    };

    window.addEventListener('inventory-add', handleAdd);
    window.addEventListener('inventory-consume', handleConsume);

    return () => {
      window.removeEventListener('inventory-add', handleAdd);
      window.removeEventListener('inventory-consume', handleConsume);
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [race, traits, setInventory]);

  return <div id="game-container" className="w-full h-screen overflow-hidden" />;
}
