import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Timesheet } from '../types';
import { format, isWeekend, getDaysInMonth, isSameDay, addDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import html2canvas from 'html2canvas';
import { Download, X, Share2 } from 'lucide-react';
import { Logo, COMPANY_NAME } from '../constants';

interface GeneratedSheetProps {
  timesheet: Timesheet;
  workerName: string;
  onClose: () => void;
}

const getGenevaHolidays = (year: number) => {
  const getEaster = (y: number) => {
    const f = Math.floor, G = y % 19, C = f(y / 100), H = (G + f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30,
      I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11)), J = (y + f(y / 4) + I + 2 - C + f(C / 4)) % 7,
      L = I - J, m = 3 + f((L + 40) / 44), d = L + 28 - 31 * f(m / 4);
    return new Date(y, m - 1, d);
  };
  const easter = getEaster(year);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const easterMonday = new Date(easter); easterMonday.setDate(easter.getDate() + 1);
  const ascension = new Date(easter); ascension.setDate(easter.getDate() + 39);
  const whitMonday = new Date(easter); whitMonday.setDate(easter.getDate() + 50);
  let sept1 = new Date(year, 8, 1);
  let firstSunday = new Date(sept1);
  firstSunday.setDate(1 + (7 - sept1.getDay()) % 7);
  let jeuneGenevois = new Date(firstSunday);
  jeuneGenevois.setDate(firstSunday.getDate() + 4);
  return [new Date(year, 0, 1), new Date(year, 0, 2), goodFriday, easterMonday, ascension, whitMonday, new Date(year, 4, 1), new Date(year, 7, 1), jeuneGenevois, new Date(year, 11, 25), new Date(year, 11, 31)];
};

const GeneratedSheet: React.FC<GeneratedSheetProps> = ({ timesheet, workerName, onClose }) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);

  const baseDate = useMemo(() => {
    const [year, month] = timesheet.month.split('-').map(Number);
    return new Date(year, month - 1, 1);
  }, [timesheet.month]);

  const holidays = getGenevaHolidays(baseDate.getFullYear());
  const daysInMonth = getDaysInMonth(baseDate);

  useEffect(() => {
    const updateScale = () => {
      const padding = window.innerWidth < 768 ? 10 : 40;
      setScale(Math.min((window.innerWidth - padding) / 1100, 1));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const handleAction = async (type: 'download' | 'share') => {
    if (!printRef.current) return;
    setIsGenerating(true);
    try {
      const canvas = await html2canvas(printRef.current, { 
        scale: 2, 
        useCORS: true, 
        backgroundColor: '#ffffff',
        logging: false 
      });
      const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/png', 1.0));
      if (!blob) return;
      const fileName = `Feuille_Presence_${workerName.replace(/\s+/g, '_')}_${timesheet.month}.png`;
      if (type === 'share' && navigator.share) {
        const file = new File([blob], fileName, { type: 'image/png' });
        await navigator.share({ files: [file], title: 'Feuille de Présence', text: `Feuille de ${workerName}` });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      alert("Erreur lors de la création de l'image.");
    } finally {
      setIsGenerating(false);
    }
  };

  const daysArray = Array.from({ length: 31 }, (_, i) => i + 1);
  const sites = Array.from(new Set(timesheet.entries.map(e => e.site))).filter(Boolean);
  const displaySites = [...sites];
  while (displaySites.length < 10) displaySites.push("");

  const stats = useMemo(() => {
    const daily = Array(32).fill(0);
    timesheet.entries.forEach(e => {
      if (e.status === 'WORK' || !e.status) daily[e.day] += e.hours;
    });
    let total = 0;
    let sup = 0;
    daily.forEach(h => {
      total += h;
      sup += Math.max(0, h - 8.5);
    });
    const totalPaniers = timesheet.paniers.filter(p => p.active).length;
    return { total, sup, totalPaniers };
  }, [timesheet.entries, timesheet.paniers]);

  return (
    <div className="fixed inset-0 z-[100] bg-gray-900/95 backdrop-blur-sm overflow-y-auto no-print flex flex-col items-center">
      <div className="sticky top-0 z-[120] w-full bg-white border-b border-gray-200 p-4 flex justify-between items-center shadow-lg">
        <button onClick={onClose} className="flex items-center gap-2 font-black text-gray-800 uppercase text-xs tracking-widest"><X size={18} /> Fermer</button>
        <div className="flex gap-3">
          {navigator.share && (
            <button onClick={() => handleAction('share')} disabled={isGenerating} className="bg-black text-white px-5 py-2 rounded-full font-black text-[10px] uppercase tracking-widest flex items-center gap-2 active:scale-95 transition-all">
              <Share2 size={16}/> {isGenerating ? 'Calcul...' : 'Enregistrer'}
            </button>
          )}
          <button onClick={() => handleAction('download')} disabled={isGenerating} className="bg-[#ff3b30] text-white px-5 py-2 rounded-full font-black text-[10px] uppercase tracking-widest flex items-center gap-2 active:scale-95 transition-all">
            <Download size={16}/> Télécharger
          </button>
        </div>
      </div>

      <div className="py-12 flex justify-center w-full">
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top center', width: '1050px' }}>
          <div ref={printRef} className="bg-white p-8 shadow-2xl border border-gray-100 relative text-black leading-tight" style={{ width: '1050px', minHeight: '1400px' }}>
            
            <div className="flex justify-between items-start mb-8">
              <div className="flex flex-col gap-1">
                <Logo />
                <div className="mt-4 text-[9px] font-bold uppercase leading-tight text-gray-600">
                  <p>Entreprise Générale</p>
                  <p>De Construction et de Rénovation</p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 text-right">
                <h2 className="text-xl font-black uppercase tracking-widest border-b-2 border-black pb-1">Feuille de Présence</h2>
                <div className="mt-4 space-y-1 text-xs font-black uppercase tracking-tight">
                  <p><span className="text-gray-400">OUVRIER :</span> {workerName || ''}</p>
                  <p className="mt-4"><span className="text-gray-400">MOIS :</span> {format(baseDate, 'MMMM yyyy', { locale: fr })}</p>
                </div>
              </div>
            </div>

            <div className="w-full">
              <table className="w-full border-collapse border-[1.5px] border-black text-[10px]">
                <thead>
                  <tr className="h-8">
                    <th className="border border-black p-2 text-left uppercase font-black bg-gray-50 w-40">Chantiers</th>
                    {daysArray.map(d => {
                      if (d > daysInMonth) return <th key={d} className="border border-black w-[28px] bg-gray-200"></th>;
                      const dayDate = addDays(baseDate, d - 1);
                      const isWE = isWeekend(dayDate);
                      const isHoliday = holidays.some(h => isSameDay(h, dayDate));
                      return (
                        <th key={d} className={`border border-black w-[28px] text-center font-black ${isWE || isHoliday ? 'bg-red-600 text-white' : 'bg-gray-50'}`}>{d}</th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {displaySites.map((site, sIdx) => (
                    <tr key={sIdx} className="h-8">
                      <td className="border border-black px-2 font-black uppercase text-[11px] truncate">{site}</td>
                      {daysArray.map(d => {
                        if (d > daysInMonth) return <td key={d} className="border border-black bg-gray-100"></td>;
                        const entry = timesheet.entries.find(e => e.day === d && e.site === site);
                        const dayDate = addDays(baseDate, d - 1);
                        const isWE = isWeekend(dayDate);
                        const isHoliday = holidays.some(h => isSameDay(h, dayDate));
                        const val = entry?.hours > 0 ? entry.hours.toString().replace('.', ',') : "";
                        return (
                          <td key={d} className={`border border-black text-center font-black text-[10px] ${(isWE || isHoliday) ? 'bg-red-50' : ''}`}>
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  
                  <tr className="h-10 bg-gray-50 font-black">
                    <td className="border border-black px-2 uppercase text-[11px]">PANIER</td>
                    {daysArray.map(d => {
                      if (d > daysInMonth) return <td key={d} className="border border-black bg-gray-100"></td>;
                      const hasPanier = timesheet.paniers.find(p => p.day === d)?.active;
                      const dayDate = addDays(baseDate, d - 1);
                      const isWE = isWeekend(dayDate);
                      const isHoliday = holidays.some(h => isSameDay(h, dayDate));
                      return (
                        <td key={d} className={`border border-black text-center text-lg leading-none text-[#ff3b30] ${isWE || isHoliday ? 'bg-red-50' : ''}`}>
                          {hasPanier && "×"}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-12 flex justify-between gap-12">
              <div className="w-[45%] space-y-4">
                <div className="flex items-center justify-between border-b border-black/20 pb-1">
                  <span className="text-[11px] font-black uppercase">Heures travaillées :</span>
                  <span className="text-sm font-black underline underline-offset-4">{stats.total.toString().replace('.', ',')}</span>
                </div>
                <div className="flex items-center justify-between border-b border-black/20 pb-1">
                  <span className="text-[11px] font-black uppercase">Heures supplémentaires :</span>
                  <span className="text-sm font-black underline underline-offset-4">{stats.sup.toString().replace('.', ',')}</span>
                </div>
                <div className="flex items-center justify-between border-b border-black/20 pb-1">
                  <span className="text-[11px] font-black uppercase">Jours fériés :</span>
                  <span className="text-sm font-black underline underline-offset-4">0</span>
                </div>
              </div>

              <div className="w-[45%] space-y-4">
                <div className="flex items-center justify-between border-b border-black/20 pb-1">
                  <span className="text-[11px] font-black uppercase">Total Paniers Repas :</span>
                  <span className="text-sm font-black underline underline-offset-4">{stats.totalPaniers}</span>
                </div>
                <div className="flex items-center justify-between border-b border-black/20 pb-1">
                  <span className="text-[11px] font-black uppercase">Déplacement :</span>
                  <span className="text-sm font-black underline underline-offset-4">0,0</span>
                </div>
                <div className="flex items-center justify-between border-b border-black/20 pb-1">
                  <span className="text-[11px] font-black uppercase">Frais divers :</span>
                  <span className="text-sm font-black underline underline-offset-4">-</span>
                </div>
              </div>
            </div>

            <div className="absolute bottom-12 left-8 right-8 flex justify-between items-end border-t border-black/10 pt-4">
              <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest italic">
                {COMPANY_NAME} Digital - Reproduction Fidèle Modèle Papier
              </div>
              <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest italic">
                Généré le {new Date().toLocaleDateString('fr-FR')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneratedSheet;