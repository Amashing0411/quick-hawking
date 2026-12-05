import { useState } from 'react';

export type Race = 'Human' | 'Dwarf' | 'Elf' | 'Void-Touched';

interface Trait {
  name: string;
  cost: number;
  description: string;
}

const traitsList: Trait[] = [
  { name: 'Strong', cost: 4, description: 'Increased melee damage (future phase).' },
  { name: 'Swift', cost: 3, description: 'Move 30% faster across all terrain.' },
  { name: 'Eagle Eyed', cost: 2, description: 'Camera is zoomed out slightly more for better vision.' },
  { name: 'Frail', cost: -3, description: 'Reduced max health (future phase).' },
  { name: 'Asthmatic', cost: -4, description: 'Stamina recovers slower (future phase).' },
  { name: 'Clumsy', cost: -2, description: 'Make more noise when moving.' },
];

export default function CharacterCreation({ onStart }: { onStart: (race: Race, traits: string[]) => void }) {
  const [selectedRace, setSelectedRace] = useState<Race>('Human');
  const [selectedTraits, setSelectedTraits] = useState<string[]>([]);
  
  const pointsAvailable = selectedTraits.reduce((acc, traitName) => {
    const trait = traitsList.find(t => t.name === traitName);
    return acc - (trait ? trait.cost : 0);
  }, 0);

  const toggleTrait = (traitName: string) => {
    if (selectedTraits.includes(traitName)) {
      setSelectedTraits(selectedTraits.filter(t => t !== traitName));
    } else {
      setSelectedTraits([...selectedTraits, traitName]);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-300 font-mono p-8 relative overflow-hidden">
      
      {/* Decorative dark fantasy background elements */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-700 via-slate-900 to-black"></div>
      
      <div className="relative max-w-4xl w-full bg-slate-900/80 border border-slate-700 p-8 shadow-2xl backdrop-blur-sm z-10">
        <h1 className="text-4xl font-bold text-red-700 mb-2 border-b border-slate-700 pb-4 tracking-widest uppercase">Enter Aethelgard</h1>
        
        <div className="grid grid-cols-2 gap-12 mt-8">
          {/* Race Selection */}
          <div>
            <h2 className="text-2xl text-slate-200 mb-4 border-l-4 border-red-700 pl-2">Select Lineage</h2>
            <div className="flex flex-col gap-3">
              {['Human', 'Dwarf', 'Elf', 'Void-Touched'].map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedRace(r as Race)}
                  className={`p-3 text-left border transition-all ${selectedRace === r ? 'border-red-800 bg-red-950/50 text-white shadow-[0_0_15px_rgba(153,27,27,0.5)]' : 'border-slate-700 hover:bg-slate-800 hover:border-slate-500'}`}
                >
                  <div className="font-bold text-lg">{r}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {r === 'Human' && 'Spawns in the Plains (Grass). Balanced stats.'}
                    {r === 'Dwarf' && 'Spawns in the Mountainsides (Stone). Mining bonuses.'}
                    {r === 'Elf' && 'Spawns in the Deep Woods. Foraging bonuses.'}
                    {r === 'Void-Touched' && 'Spawns in the Wasteland (Dirt). Magic potential.'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Traits Selection */}
          <div>
            <div className="flex justify-between items-center mb-4 border-l-4 border-red-700 pl-2">
              <h2 className="text-2xl text-slate-200">Traits</h2>
              <div className={`text-xl font-bold px-3 py-1 rounded bg-black/50 ${pointsAvailable < 0 ? 'text-red-500' : 'text-green-500'}`}>
                Points: {pointsAvailable}
              </div>
            </div>
            <div className="text-sm text-slate-400 mb-4 bg-black/30 p-2 border border-slate-800">
              You must have 0 or more points to begin. Take negative traits to afford positive ones.
            </div>
            
            <div className="flex flex-col gap-2 h-80 overflow-y-auto pr-2 custom-scrollbar">
              {traitsList.map(t => {
                const isSelected = selectedTraits.includes(t.name);
                return (
                  <button
                    key={t.name}
                    onClick={() => toggleTrait(t.name)}
                    className={`p-2 text-left border flex justify-between items-center transition-all ${isSelected ? 'border-red-800 bg-red-950/40 text-white' : 'border-slate-700 hover:bg-slate-800'}`}
                  >
                    <div className="pr-4">
                      <div className="font-bold">{t.name}</div>
                      <div className="text-xs text-slate-500">{t.description}</div>
                    </div>
                    <div className={`font-bold text-lg ${t.cost > 0 ? 'text-red-400' : 'text-green-400'}`}>
                      {t.cost > 0 ? `-${t.cost}` : `+${Math.abs(t.cost)}`}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mt-12 flex justify-end">
          <button 
            disabled={pointsAvailable < 0}
            onClick={() => onStart(selectedRace, selectedTraits)}
            className={`px-8 py-4 text-xl font-bold border tracking-wider uppercase transition-all duration-300 ${pointsAvailable < 0 ? 'border-slate-800 text-slate-700 bg-slate-900 cursor-not-allowed' : 'border-red-700 text-red-500 bg-black hover:bg-red-950 hover:text-white shadow-[0_0_20px_rgba(153,27,27,0.3)] hover:shadow-[0_0_30px_rgba(153,27,27,0.7)]'}`}
          >
            Awaken
          </button>
        </div>
      </div>
    </div>
  );
}
