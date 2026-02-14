
import React, { useState } from 'react';
import { User, Timesheet, TimesheetStatus, Role } from '../types';
import TimesheetGrid from './TimesheetGrid';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Users, FileText, Download, Filter, ChevronLeft, Search, CheckCircle, XCircle } from 'lucide-react';
import { Logo } from '../constants';

interface DashboardAdminProps {
  users: User[];
  timesheets: Timesheet[];
  onApprove: (id: string) => void;
  onLogout: () => void;
}

const DashboardAdmin: React.FC<DashboardAdminProps> = ({ users, timesheets, onApprove, onLogout }) => {
  const [view, setView] = useState<'overview' | 'users' | 'sheet'>('overview');
  const [selectedSheet, setSelectedSheet] = useState<{ ts: Timesheet, worker: User } | null>(null);
  const [filterMonth, setFilterMonth] = useState('');

  const workers = users.filter(u => u.role === Role.WORKER);
  const pendingSheets = timesheets.filter(ts => ts.status === TimesheetStatus.SUBMITTED);

  const handleOpenSheet = (ts: Timesheet) => {
    const worker = users.find(u => u.id === ts.userId);
    if (worker) {
      setSelectedSheet({ ts, worker });
      setView('sheet');
    }
  };

  const exportData = () => {
    alert("Export Excel / PDF en cours de génération pour la période sélectionnée...");
  };

  if (view === 'sheet' && selectedSheet) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setView('overview')} className="flex items-center gap-2 text-gray-600">
            <ChevronLeft size={20} /> Retour Dashboard
          </button>
          <div className="flex gap-2">
            {selectedSheet.ts.status === TimesheetStatus.SUBMITTED && (
              <button
                onClick={() => { onApprove(selectedSheet.ts.id); setView('overview'); }}
                className="bg-green-600 text-white px-4 py-2 rounded-md font-medium hover:bg-green-700 transition flex items-center gap-2"
              >
                <CheckCircle size={18} /> Valider la feuille
              </button>
            )}
            <button
              onClick={exportData}
              className="bg-gray-800 text-white px-4 py-2 rounded-md font-medium hover:bg-black transition flex items-center gap-2"
            >
              <Download size={18} /> Exporter PDF
            </button>
          </div>
        </div>
        <TimesheetGrid timesheet={selectedSheet.ts} worker={selectedSheet.worker} readOnly />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Admin Nav */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-30">
        <Logo />
        <div className="flex gap-8 text-sm font-medium">
          <button onClick={() => setView('overview')} className={`${view === 'overview' ? 'text-orange-600' : 'text-gray-500'}`}>Vue d'ensemble</button>
          <button onClick={() => setView('users')} className={`${view === 'users' ? 'text-orange-600' : 'text-gray-500'}`}>Salariés</button>
        </div>
        <button onClick={onLogout} className="text-gray-400 hover:text-red-600">Déconnexion</button>
      </nav>

      <main className="flex-1 p-6 md:p-10 max-w-7xl mx-auto w-full">
        {view === 'overview' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-orange-100 text-orange-600 rounded-xl"><Users /></div>
                <div><p className="text-sm text-gray-500">Salariés actifs</p><p className="text-2xl font-bold">{workers.length}</p></div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><FileText /></div>
                <div><p className="text-sm text-gray-500">Feuilles en attente</p><p className="text-2xl font-bold">{pendingSheets.length}</p></div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-green-100 text-green-600 rounded-xl"><CheckCircle /></div>
                <div><p className="text-sm text-gray-500">Total heures (mois)</p><p className="text-2xl font-bold">1 428h</p></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h2 className="font-bold text-lg">Dernières transmissions</h2>
                <button onClick={exportData} className="text-orange-600 text-sm font-bold flex items-center gap-1"><Download size={16}/> Tout exporter (CSV)</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500 font-medium">
                    <tr>
                      <th className="px-6 py-4">Salarié</th>
                      <th className="px-6 py-4">Période</th>
                      <th className="px-6 py-4">Heures</th>
                      <th className="px-6 py-4">Statut</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {timesheets.map(ts => {
                      const worker = users.find(u => u.id === ts.userId);
                      return (
                        <tr key={ts.id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 font-medium">{worker?.firstName} {worker?.lastName}</td>
                          <td className="px-6 py-4 capitalize">{format(parseISO(`${ts.month}-01`), 'MMMM yyyy', { locale: fr })}</td>
                          <td className="px-6 py-4">{ts.entries.reduce((a, b) => a + b.hours, 0)}h</td>
                          <td className="px-6 py-4"><StatusBadge status={ts.status} /></td>
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => handleOpenSheet(ts)} className="text-orange-600 hover:text-orange-800 font-bold">Consulter</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-bold text-lg">Gestion des salariés</h2>
              <button className="bg-orange-600 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-orange-700 transition">+ Ajouter un salarié</button>
            </div>
            <div className="grid gap-4">
              {workers.map(w => (
                <div key={w.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-400">{w.firstName[0]}{w.lastName[0]}</div>
                    <div>
                      <p className="font-bold">{w.firstName} {w.lastName}</p>
                      <p className="text-xs text-gray-400">ID: {w.id}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="text-gray-400 hover:text-black p-2"><Filter size={18}/></button>
                    <button className="text-gray-400 hover:text-red-600 p-2"><XCircle size={18}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const StatusBadge = ({ status }: { status: TimesheetStatus }) => {
  const styles = {
    [TimesheetStatus.DRAFT]: "bg-gray-100 text-gray-600",
    [TimesheetStatus.SUBMITTED]: "bg-blue-100 text-blue-600",
    [TimesheetStatus.APPROVED]: "bg-green-100 text-green-600"
  };
  const labels = {
    [TimesheetStatus.DRAFT]: "Brouillon",
    [TimesheetStatus.SUBMITTED]: "Soumis",
    [TimesheetStatus.APPROVED]: "Validé"
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${styles[status]}`}>{labels[status]}</span>;
};

export default DashboardAdmin;
