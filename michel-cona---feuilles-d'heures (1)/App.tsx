import React, { useState, useEffect } from 'react';
import { Timesheet, TimesheetStatus, Role } from './types';
import TimesheetGrid from './components/TimesheetGrid';
import GeneratedSheet from './components/GeneratedSheet';
import { format, addMonths, startOfMonth, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FileText, Trash2, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { Logo } from './constants';

const App: React.FC = () => {
  const [workerName, setWorkerName] = useState(() => localStorage.getItem('mc_worker_name') || "");
  const [currentDate, setCurrentDate] = useState(startOfMonth(new Date()));
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  
  const [timesheet, setTimesheet] = useState<Timesheet>(() => {
    const monthKey = format(startOfMonth(new Date()), 'yyyy-MM');
    const saved = localStorage.getItem(`mc_ts_${monthKey}`);
    if (saved) return JSON.parse(saved);
    
    return {
      id: Math.random().toString(36).substr(2, 9),
      userId: 'guest',
      month: monthKey,
      status: TimesheetStatus.DRAFT,
      entries: [],
      paniers: [],
      deplacementsDaily: [],
      deplacements: 0,
      fraisDivers: 0,
      heuresRTT: 0,
      joursFeries: 0
    };
  });

  useEffect(() => {
    localStorage.setItem('mc_worker_name', workerName);
  }, [workerName]);

  useEffect(() => {
    localStorage.setItem(`mc_ts_${timesheet.month}`, JSON.stringify(timesheet));
    setLastSaved(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
  }, [timesheet]);

  const handleMonthChange = (direction: 'next' | 'prev') => {
    const newDate = direction === 'next' ? addMonths(currentDate, 1) : subMonths(currentDate, 1);
    setCurrentDate(newDate);
    const monthKey = format(newDate, 'yyyy-MM');
    const saved = localStorage.getItem(`mc_ts_${monthKey}`);
    
    if (saved) {
      setTimesheet(JSON.parse(saved));
    } else {
      setTimesheet({
        id: Math.random().toString(36).substr(2, 9),
        userId: 'guest',
        month: monthKey,
        status: TimesheetStatus.DRAFT,
        entries: [],
        paniers: [],
        deplacementsDaily: [],
        deplacements: 0,
        fraisDivers: 0,
        heuresRTT: 0,
        joursFeries: 0
      });
    }
  };

  const handleReset = () => {
    if (confirm("Effacer toutes les données de ce mois ?")) {
      setTimesheet(prev => ({...prev, entries: [], paniers: [], deplacementsDaily: []}));
    }
  };

  return (
    <div className="min-h-screen bg-white pb-24 no-print select-none">
      {/* Header Blanc Épuré - Style Apple */}
      <header className="fixed top-0 left-0 right-0 z-[100] bg-white/90 backdrop-blur-xl border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="scale-[0.65] md:scale-75 origin-left">
          <Logo />
        </div>
        
        <button 
          onClick={() => workerName ? setIsPreviewOpen(true) : alert('Veuillez saisir votre nom')} 
          className="bg-[#1a1a1a] text-white px-5 py-2.5 rounded-full font-black uppercase text-[10px] tracking-widest flex items-center gap-2 shadow-lg active:scale-95 transition-all"
        >
          <FileText size={16}/>
          <span className="hidden sm:inline">Générer la feuille</span>
          <span className="sm:hidden">Générer</span>
        </button>
      </header>

      {/* Padding top pour compenser le header fixed */}
      <main className="max-w-7xl mx-auto px-4 pt-28">
        {/* Navigation Mois */}
        <div className="max-w-md mx-auto mb-10 flex items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl p-1">
          <button onClick={() => handleMonthChange('prev')} className="p-3 text-gray-300 hover:text-black transition-colors">
            <ChevronLeft size={20}/>
          </button>
          <div className="flex flex-col items-center">
            <span className="font-black uppercase text-[11px] tracking-widest text-gray-800">
              {format(currentDate, 'MMMM yyyy', { locale: fr })}
            </span>
            {lastSaved && <span className="text-[7px] text-gray-300 font-bold uppercase mt-0.5 tracking-tighter">Auto-save {lastSaved}</span>}
          </div>
          <button onClick={() => handleMonthChange('next')} className="p-3 text-gray-300 hover:text-black transition-colors">
            <ChevronRight size={20}/>
          </button>
        </div>

        {/* Grand Champ Nom */}
        <div className="max-w-2xl mx-auto mb-12">
          <input 
            type="text" 
            value={workerName} 
            onChange={(e) => setWorkerName(e.target.value)} 
            placeholder="VOTRE NOM ET PRÉNOM" 
            className="w-full text-3xl md:text-6xl font-black outline-none bg-transparent uppercase text-center placeholder:text-gray-100 transition-all border-b-4 border-transparent focus:border-[#ff3b30] pb-2" 
          />
        </div>
        
        <TimesheetGrid 
          timesheet={timesheet} 
          worker={{ id: 'guest', firstName: '', lastName: '', qualification: '', role: Role.WORKER, isActive: true }} 
          onUpdate={setTimesheet} 
        />

        <div className="mt-20 flex flex-col items-center gap-4">
           <button onClick={handleReset} className="flex items-center gap-2 p-4 text-[10px] font-black text-gray-300 hover:text-red-500 uppercase tracking-widest transition-colors">
              <Trash2 size={16}/> Réinitialiser le mois
           </button>
           <div className="text-[9px] font-bold text-gray-200 uppercase tracking-tighter italic">
              Michel Cona Digital - Version 2.2
           </div>
        </div>
      </main>

      {isPreviewOpen && <GeneratedSheet timesheet={timesheet} workerName={workerName} onClose={() => setIsPreviewOpen(false)} />}
      
      {/* Indicateur mobile discret */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 md:hidden">
        <div className="bg-black/5 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-[8px] font-black uppercase text-gray-400">Sauvegarde active</span>
        </div>
      </div>
    </div>
  );
};

export default App;