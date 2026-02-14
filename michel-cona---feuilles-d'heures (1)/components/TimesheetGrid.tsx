import React, { useMemo, useState } from 'react';
import { Timesheet, User, EntryStatus } from '../types';
import { getDaysInMonth, format, isWeekend, isSameDay, addDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Plus, Trash2, X } from 'lucide-react';

interface TimesheetGridProps {
  timesheet: Timesheet;
  worker: User;
  onUpdate?: (updated: Timesheet) => void;
  readOnly?: boolean;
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

const TimesheetGrid: React.FC<TimesheetGridProps> = ({ timesheet, onUpdate, readOnly }) => {
  const baseDate = useMemo(() => {
    const [year, month] = timesheet.month.split('-').map(Number);
    return new Date(year, month - 1, 1);
  }, [timesheet.month]);

  const daysCount = getDaysInMonth(baseDate);
  const daysArray = Array.from({ length: 31 }, (_, i) => i + 1);
  const holidays = useMemo(() => getGenevaHolidays(baseDate.getFullYear()), [baseDate]);

  const [activeCell, setActiveCell] = useState<{ day: number, siteIdx: number } | null>(null);
  const [localInputs, setLocalInputs] = useState<Record<string, string>>({});
  
  const [sites, setSites] = useState<string[]>(() => {
    const uniqueSites = Array.from(new Set(timesheet.entries.map(e => e.site))).filter(Boolean);
    return uniqueSites.length > 0 ? uniqueSites : [""];
  });

  const getDayInfo = (d: number) => {
    const dayDate = addDays(baseDate, d - 1);
    const isSpecial = isWeekend(dayDate) || holidays.some(h => isSameDay(h, dayDate));
    return { dayDate, isSpecial };
  };

  const handleEntryUpdate = (day: number, site: string, value: string, status: EntryStatus = 'WORK') => {
    if (readOnly) return;
    const normalizedValue = value.replace(',', '.');
    const floatValue = value === "" ? 0 : parseFloat(normalizedValue);
    const newEntries = [...timesheet.entries].filter(e => !(e.day === day && e.site === site));
    
    if (status !== 'WORK') {
      newEntries.push({ day, site, hours: 0, status });
    } else if (!isNaN(floatValue) && (floatValue > 0 || value === "")) {
      newEntries.push({ day, site, hours: floatValue, status: 'WORK' });
    }

    const dayEntries = newEntries.filter(e => e.day === day && (e.status === 'WORK' || !e.status));
    const dayTotal = dayEntries.reduce((acc, curr) => acc + curr.hours, 0);
    
    let newPaniers = [...timesheet.paniers].filter(p => p.day !== day);
    if (dayTotal > 0) newPaniers.push({ day, active: true });

    onUpdate?.({ ...timesheet, entries: newEntries, paniers: newPaniers });
  };

  const togglePanier = (day: number) => {
    if (readOnly) return;
    const existing = timesheet.paniers.find(p => p.day === day);
    const newPaniers = existing 
      ? timesheet.paniers.filter(p => p.day !== day) 
      : [...timesheet.paniers, { day, active: true }];
    onUpdate?.({ ...timesheet, paniers: newPaniers });
  };

  const dailyTotals = useMemo(() => {
    const totals = Array(32).fill(0);
    timesheet.entries.forEach(e => { if (e.status === 'WORK' || !e.status) totals[e.day] += e.hours; });
    return totals;
  }, [timesheet.entries]);

  const stats = useMemo(() => {
    let std = 0, sup = 0;
    dailyTotals.forEach(t => {
      std += Math.min(t, 8.5);
      sup += Math.max(0, t - 8.5);
    });
    return { std, sup, total: std + sup };
  }, [dailyTotals]);

  return (
    <div className="w-full">
      <div 
        className="overflow-x-auto border-[1.5px] border-black rounded-xl mb-6 shadow-sm no-scrollbar"
        style={{ 
          overscrollBehaviorX: 'contain', 
          WebkitOverflowScrolling: 'touch',
          scrollPaddingLeft: '100px'
        }}
      >
        <table className="min-w-max border-collapse bg-white table-fixed">
          <thead>
            <tr className="border-b-[1.5px] border-black bg-gray-50/30">
              <th className="p-1 text-left font-black text-[8px] uppercase w-[90px] md:w-[110px] sticky left-0 bg-white z-30 border-r border-black/20">Chantiers</th>
              {daysArray.map(d => {
                const { dayDate, isSpecial } = getDayInfo(d);
                const dayLetter = format(dayDate, 'EE', { locale: fr }).slice(0,1).toUpperCase();
                const isOff = d > daysCount;
                return (
                  <th key={d} className={`p-0 border-l border-black/10 text-center w-[30px] md:w-[34px] ${isOff ? 'bg-gray-100' : isSpecial ? 'bg-red-600 text-white' : ''}`}>
                    <div className="flex flex-col py-1">
                      <span className="text-[10px] font-black">{d}</span>
                      <span className={`text-[6px] font-black uppercase ${isSpecial ? 'opacity-90' : 'opacity-30'}`}>{dayLetter}</span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sites.map((site, sIdx) => (
              <tr key={sIdx} className="border-b border-black/10 last:border-b-0">
                <td className="p-0 sticky left-0 bg-white z-20 border-r border-black/20 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                  <div className="flex items-center px-1 h-8">
                    <input 
                      type="text" value={site} 
                      onChange={(e) => {
                        const newSites = [...sites];
                        const oldName = newSites[sIdx];
                        newSites[sIdx] = e.target.value;
                        setSites(newSites);
                        onUpdate?.({ ...timesheet, entries: timesheet.entries.map(ent => ent.site === oldName ? { ...ent, site: e.target.value } : ent) });
                      }} 
                      placeholder="CHANTIER..." 
                      className="w-full h-full outline-none font-black text-[8px] uppercase placeholder:text-gray-100 bg-transparent"
                    />
                    {sites.length > 1 && <button onClick={() => setSites(sites.filter((_, i) => i !== sIdx))} className="text-gray-200 hover:text-red-500 p-0.5"><Trash2 size={9}/></button>}
                  </div>
                </td>
                {daysArray.map(d => {
                  const cellId = `${sIdx}-${d}`;
                  const entry = timesheet.entries.find(e => e.day === d && e.site === site);
                  const isOff = d > daysCount;
                  const { isSpecial } = getDayInfo(d);
                  
                  let displayVal = "";
                  if (localInputs[cellId] !== undefined) {
                    displayVal = localInputs[cellId];
                  } else if (entry) {
                    if (entry.status === 'ABS') displayVal = "ABS";
                    else if (entry.status === 'VAC') displayVal = "VAC";
                    else displayVal = entry.hours > 0 ? entry.hours.toString().replace('.', ',') : "";
                  }

                  return (
                    <td key={d} className={`p-0 border-l border-black/5 text-center relative h-8 ${isOff ? 'bg-gray-100' : isSpecial ? 'bg-red-50' : ''}`}>
                      {!isOff && (
                        <div className="relative h-full">
                          <input 
                            type="text" 
                            inputMode="decimal"
                            value={displayVal} 
                            onFocus={() => setActiveCell({ day: d, siteIdx: sIdx })}
                            onChange={(e) => {
                              let val = e.target.value.replace('.', ',');
                              const upperVal = val.toUpperCase();
                              if (/^[0-9]*,?[0-9]*$/.test(val) || upperVal === "A" || upperVal === "V" || upperVal === "ABS" || upperVal === "VAC") {
                                setLocalInputs(prev => ({ ...prev, [cellId]: val }));
                                if (upperVal === "A" || upperVal === "ABS") handleEntryUpdate(d, site, "0", 'ABS');
                                else if (upperVal === "V" || upperVal === "VAC") handleEntryUpdate(d, site, "0", 'VAC');
                                else {
                                  if (val !== "" && val !== "," && !val.endsWith(',')) {
                                    handleEntryUpdate(d, site, val, 'WORK');
                                  } else if (val === "") {
                                    handleEntryUpdate(d, site, "", 'WORK');
                                  }
                                }
                              }
                            }}
                            onBlur={() => {
                              // Augmentation du délai pour laisser le temps de cliquer sur le menu
                              setTimeout(() => {
                                setLocalInputs(prev => {
                                  const next = { ...prev };
                                  delete next[cellId];
                                  return next;
                                });
                                setActiveCell(null);
                              }, 1000);
                            }}
                            className={`w-full h-full text-center outline-none font-black text-[10px] ${entry?.status === 'ABS' ? 'text-red-500 font-black' : entry?.status === 'VAC' ? 'text-blue-500 font-black' : 'text-black'} focus:bg-white/80 bg-transparent`}
                          />
                          {activeCell?.day === d && activeCell?.siteIdx === sIdx && (
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-16 bg-white shadow-2xl z-[100] border-2 border-black rounded-b-lg flex flex-col text-[7px] font-black uppercase overflow-hidden">
                              <button onMouseDown={(e) => { e.preventDefault(); handleEntryUpdate(d, site, "0", 'ABS'); }} className="py-2 hover:bg-red-50 text-red-500 active:bg-red-100">ABSENT</button>
                              <button onMouseDown={(e) => { e.preventDefault(); handleEntryUpdate(d, site, "0", 'VAC'); }} className="py-2 hover:bg-blue-50 border-t border-black/10 text-blue-500 active:bg-blue-100">VACANCES</button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            
            <tr className="border-t-[1.5px] border-black bg-gray-50/40">
              <td className="p-1 font-black text-[7px] uppercase sticky left-0 bg-gray-50 z-20 text-gray-400 border-r border-black/20">Total</td>
              {daysArray.map(d => {
                const { isSpecial } = getDayInfo(d);
                return (
                  <td key={d} className={`border-l border-black/10 text-center text-[9px] font-black h-7 ${isSpecial ? 'bg-red-100 text-red-700' : ''}`}>
                    {d <= daysCount && dailyTotals[d] > 0 ? dailyTotals[d].toString().replace('.', ',') : ''}
                  </td>
                );
              })}
            </tr>

            <tr className="border-t border-black bg-white">
              <td className="p-1 font-black text-[7px] uppercase sticky left-0 bg-white z-20 border-r border-black/20">Panier</td>
              {daysArray.map(d => {
                const hasPanier = timesheet.paniers.find(p => p.day === d)?.active;
                const { isSpecial } = getDayInfo(d);
                return (
                  <td key={d} onClick={() => togglePanier(d)} className={`border-l border-black/10 text-center cursor-pointer h-7 transition-colors ${isSpecial ? 'bg-red-50' : ''}`}>
                    {d <= daysCount && hasPanier && <X size={12} className="text-[#ff3b30] mx-auto stroke-[4px]" />}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="max-w-md mx-auto mb-10 px-4">
        <button onClick={() => setSites([...sites, ""])} className="w-full bg-white border-2 border-black py-2 rounded-lg flex items-center justify-center gap-2 font-black uppercase text-[8px] tracking-widest hover:bg-gray-50 transition-all active:scale-95 shadow-sm">
          <Plus size={12}/> AJOUTER UN CHANTIER
        </button>
      </div>

      <div className="space-y-4 max-w-lg mx-auto mb-12 px-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#f2f2f7] p-3 rounded-[1.5rem] flex flex-col items-center text-center">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 mb-0.5">NORMALES</span>
              <span className="text-lg font-black text-black">{stats.std.toString().replace('.', ',')} H</span>
          </div>
          <div className="bg-[#fff2f2] p-3 rounded-[1.5rem] flex flex-col items-center border border-red-50 text-center">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-[#ff3b30]/50 mb-0.5">SUPP.</span>
              <span className="text-lg font-black text-[#ff3b30]">{stats.sup.toString().replace('.', ',')} H</span>
          </div>
        </div>
        
        <div className="bg-black p-5 rounded-[2rem] flex flex-col items-center shadow-xl shadow-black/20 text-center">
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-white/30 mb-0.5">TOTAL TRAVAILLÉ</span>
            <span className="text-2xl font-black text-white">{stats.total.toString().replace('.', ',')} HEURES</span>
        </div>

        <div className="bg-gray-50 p-3 rounded-[1.5rem] flex flex-col items-center text-center">
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 mb-0.5">PANIERS</span>
            <span className="text-lg font-black text-black">{timesheet.paniers.length} REPAS</span>
        </div>
      </div>
    </div>
  );
};

export default TimesheetGrid;