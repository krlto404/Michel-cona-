
import React, { useState } from 'react';
import { User, Timesheet, TimesheetStatus } from '../types';
import TimesheetGrid from './TimesheetGrid';
// Added parseISO to the imports from date-fns
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Plus, ChevronLeft, Send, CheckCircle } from 'lucide-react';

interface DashboardWorkerProps {
  user: User;
  timesheets: Timesheet[];
  onSave: (ts: Timesheet) => void;
  onLogout: () => void;
}

const DashboardWorker: React.FC<DashboardWorkerProps> = ({ user, timesheets, onSave, onLogout }) => {
  const [selectedSheet, setSelectedSheet] = useState<Timesheet | null>(null);

  const handleCreateNew = () => {
    const now = new Date();
    const monthStr = format(now, 'yyyy-MM');
    const newTs: Timesheet = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      month: monthStr,
      status: TimesheetStatus.DRAFT,
      entries: [],
      paniers: [],
      // Fix: Added missing property required by Timesheet interface
      deplacementsDaily: [],
      deplacements: 0,
      fraisDivers: 0,
      heuresRTT: 0,
      joursFeries: 0
    };
    setSelectedSheet(newTs);
  };

  const submitSheet = (ts: Timesheet) => {
    onSave({ ...ts, status: TimesheetStatus.SUBMITTED });
    setSelectedSheet(null);
  };

  if (selectedSheet) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setSelectedSheet(null)} className="flex items-center gap-2 text-gray-600 hover:text-black">
            <ChevronLeft size={20} /> Retour
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => onSave(selectedSheet)}
              className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md font-medium hover:bg-gray-300 transition"
            >
              Enregistrer Brouillon
            </button>
            <button
              onClick={() => submitSheet(selectedSheet)}
              className="bg-orange-600 text-white px-4 py-2 rounded-md font-medium hover:bg-orange-700 transition flex items-center gap-2"
            >
              <Send size={18} /> Transmettre à la direction
            </button>
          </div>
        </div>

        <TimesheetGrid
          timesheet={selectedSheet}
          worker={user}
          onUpdate={setSelectedSheet}
          readOnly={selectedSheet.status === TimesheetStatus.APPROVED}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Bonjour, {user.firstName}</h1>
          <p className="text-gray-500">Accédez à vos feuilles d'heures mensuelles</p>
        </div>
        <button
          onClick={onLogout}
          className="text-sm text-red-600 hover:underline"
        >
          Se déconnecter
        </button>
      </div>

      <div className="grid gap-4">
        <button
          onClick={handleCreateNew}
          className="bg-white border-2 border-dashed border-orange-200 p-6 rounded-xl flex items-center justify-center gap-2 text-orange-600 font-bold hover:bg-orange-50 transition"
        >
          <Plus size={24} /> Créer la feuille du mois en cours
        </button>

        <h2 className="text-lg font-bold mt-6 mb-2">Mes archives</h2>
        {timesheets.length === 0 ? (
          <p className="text-gray-400 italic text-center py-10">Aucune feuille enregistrée pour le moment.</p>
        ) : (
          timesheets.map(ts => (
            <div
              key={ts.id}
              onClick={() => setSelectedSheet(ts)}
              className="bg-white p-4 rounded-xl border border-gray-200 flex items-center justify-between cursor-pointer hover:shadow-md transition"
            >
              <div>
                <p className="font-bold text-lg capitalize">{format(parseISO(`${ts.month}-01`), 'MMMM yyyy', { locale: fr })}</p>
                <div className="flex gap-4 text-sm text-gray-500 mt-1">
                  <span>{ts.entries.reduce((a, b) => a + b.hours, 0)}h travaillées</span>
                  <span>•</span>
                  <span>{ts.paniers.filter(p => p.active).length} paniers</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={ts.status} />
                <ChevronLeft className="rotate-180 text-gray-400" />
              </div>
            </div>
          ))
        )}
      </div>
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
    [TimesheetStatus.SUBMITTED]: "En attente",
    [TimesheetStatus.APPROVED]: "Validée"
  };
  return <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[status]}`}>{labels[status]}</span>;
};

export default DashboardWorker;
