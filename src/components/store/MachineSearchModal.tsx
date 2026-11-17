import React, { useState, useEffect } from 'react';
import { Truck, ArrowRight, X } from 'lucide-react';
import { api } from '../../services/api';
import { MachineManufacturer } from '../../types';

interface MachineSearchProps {
  onSearchMachine: (fabricante: string, modelo: string) => void;
  onBack: () => void;
}

export const MachineSearch: React.FC<MachineSearchProps> = ({ onSearchMachine, onBack }) => {
  const [fabricantes, setFabricantes] = useState<MachineManufacturer[]>([]);
  const [selectedFab, setSelectedFab] = useState('');
  const [selectedMod, setSelectedMod] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMachines()
      .then((d) => setFabricantes(d.fabricantes || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const modelosDisponiveis = fabricantes.find((f) => f.fabricante === selectedFab)?.modelos || [];

  const handleFiltrar = () => {
    if (!selectedFab) return;
    onSearchMachine(selectedFab, selectedMod);
  };

  return (
    <div className="max-w-2xl bg-[#171a1f] border border-[#242932] rounded-3xl p-6 sm:p-8 shadow-2xl">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#f3d079] flex items-center justify-center">
          <Truck className="w-5 h-5 text-[#d4af37]" />
        </div>
        <div>
          <h2 className="font-display font-bold text-xl text-white">Buscar Peças por Máquina</h2>
          <p className="text-xs text-slate-400">Selecione o equipamento para filtrar componentes 100% compatíveis</p>
        </div>
      </div>

      <div className="space-y-4 mt-6">
        <div>
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
            Fabricante da Máquina
          </label>
          <select
            value={selectedFab}
            onChange={(e) => {
              setSelectedFab(e.target.value);
              setSelectedMod('');
            }}
            disabled={loading}
            className="w-full h-12 px-4 bg-[#0d0f12] border border-[#242932] rounded-xl text-sm text-white focus:border-[#d4af37] outline-none"
          >
            <option value="">{loading ? 'Carregando fabricantes...' : 'Selecione o Fabricante...'}</option>
            {fabricantes.map((f) => (
              <option key={f.fabricante} value={f.fabricante}>
                {f.fabricante}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
            Modelo do Equipamento
          </label>
          <select
            value={selectedMod}
            onChange={(e) => setSelectedMod(e.target.value)}
            disabled={!selectedFab}
            className="w-full h-12 px-4 bg-[#0d0f12] border border-[#242932] rounded-xl text-sm text-white focus:border-[#d4af37] outline-none disabled:opacity-50"
          >
            <option value="">{selectedFab ? `Todos os modelos ${selectedFab}` : 'Selecione o fabricante primeiro'}</option>
            {modelosDisponiveis.map((m) => (
              <option key={m.modelo} value={m.modelo}>
                {m.modelo} ({m.qtd} peças compatíveis)
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleFiltrar}
          disabled={!selectedFab}
          className="w-full h-12 rounded-xl gold-gradient text-black font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed mt-2 shadow-lg shadow-[#d4af37]/20"
        >
          <span>Listar Peças Compatíveis</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

