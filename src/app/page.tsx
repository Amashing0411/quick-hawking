"use client";

import { useState } from 'react';
import CharacterCreation, { Race } from '@/components/CharacterCreation';
import dynamic from 'next/dynamic';

const PhaserGame = dynamic(() => import('@/components/PhaserGame'), {
  ssr: false,
});

export default function Home() {
  const [gameState, setGameState] = useState<'creation' | 'playing'>('creation');
  const [playerData, setPlayerData] = useState<{ race: Race, traits: string[] } | null>(null);
  const [inventory, setInventory] = useState({ wood: 0, stone: 0 });

  if (gameState === 'creation') {
    return <CharacterCreation onStart={(race, traits) => {
      setPlayerData({ race, traits });
      setGameState('playing');
    }} />
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-between">
      <div className="w-full h-full absolute top-0 left-0">
        {playerData && <PhaserGame race={playerData.race} traits={playerData.traits} inventory={inventory} setInventory={setInventory} />}
      </div>
      
      {/* Top Left: Character Info */}
      <div className="absolute top-4 left-4 text-slate-300 z-10 pointer-events-none drop-shadow-lg font-mono bg-slate-950/80 p-4 border border-slate-700 backdrop-blur-sm">
        <h1 className="text-2xl font-bold text-red-700 mb-2 border-b border-slate-700 pb-1 uppercase tracking-widest">Aethelgard</h1>
        <p className="text-sm"><span className="text-slate-500">Lineage:</span> <span className="text-slate-200">{playerData?.race}</span></p>
        <p className="text-xs mt-1"><span className="text-slate-500">Traits:</span> {playerData?.traits.join(', ') || 'None'}</p>
      </div>

      {/* Top Center: Inventory */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-4 text-slate-300 z-10 pointer-events-none drop-shadow-lg font-mono bg-slate-950/80 px-6 py-3 border border-slate-700 backdrop-blur-sm">
          <div className="flex flex-col items-center">
              <span className="text-xs text-slate-500 uppercase">Wood</span>
              <span className="text-xl font-bold text-green-600">{inventory.wood}</span>
          </div>
          <div className="w-px h-full bg-slate-700"></div>
          <div className="flex flex-col items-center">
              <span className="text-xs text-slate-500 uppercase">Stone</span>
              <span className="text-xl font-bold text-zinc-400">{inventory.stone}</span>
          </div>
      </div>

      {/* Bottom Left: Controls */}
      <div className="absolute bottom-4 left-4 text-slate-400 z-10 pointer-events-none drop-shadow-lg font-mono bg-slate-950/80 p-4 border border-slate-700 backdrop-blur-sm text-xs">
        <h3 className="text-slate-200 font-bold mb-2 uppercase border-b border-slate-800 pb-1">Controls</h3>
        <ul className="space-y-1">
            <li><strong className="text-slate-300">Arrow Keys</strong> - Move</li>
            <li><strong className="text-slate-300">SPACE</strong> - Gather Resources (Trees/Rocks)</li>
            <li><strong className="text-slate-300">B</strong> - Toggle Build Mode</li>
            <li><strong className="text-slate-300">1</strong> - Select Stone Wall (Cost: 5 Stone)</li>
            <li><strong className="text-slate-300">2</strong> - Select Wood Floor (Cost: 5 Wood)</li>
            <li><strong className="text-slate-300">Click</strong> - Place Structure (in Build Mode)</li>
        </ul>
      </div>
    </main>
  );
}
