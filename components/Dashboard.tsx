
import React, { useState } from 'react';
import { User, InstallationRequest } from '../types';
import InstallationForm from './InstallationForm';
import SolicitacoesList from './SolicitacoesList';
import Management from './Management';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [view, setView] = useState<'form' | 'list' | 'manage'>('form');
  const [editingRequest, setEditingRequest] = useState<InstallationRequest | null>(null);

  const handleEdit = (request: InstallationRequest) => {
    setEditingRequest(request);
    setView('form');
  };

  const clearEdit = () => {
    setEditingRequest(null);
  };

  const getCargoLabel = (role: string) => {
    const roles: Record<string, string> = {
      'administrador': 'Administrador',
      'gerente': 'Gerente',
      'tecnico': 'Técnico',
      'vendedor': 'Vendedor',
      'pendente': 'Pendente'
    };
    return roles[role] || role;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-900 to-blue-700 text-white shadow-lg sticky top-0 z-50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <h1 className="text-xl md:text-2xl font-black uppercase tracking-tighter">Gestão de Instalações</h1>
            <div className="flex items-center justify-center md:justify-start gap-2 mt-1">
              <p className="text-sm font-medium text-blue-100">
                Bem-vindo(a), <span className="font-bold text-white">{user.name}</span>.
              </p>
              <div className="px-3 py-0.5 bg-blue-500/30 rounded-full border border-white/20">
                <span className="text-[10px] font-black uppercase tracking-widest text-white">
                  {getCargoLabel(user.role)}
                </span>
              </div>
            </div>
          </div>
          
          <nav className="flex flex-wrap justify-center gap-2">
            <button 
              onClick={() => { setView('form'); clearEdit(); }}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${view === 'form' ? 'bg-white text-blue-900 shadow-lg scale-105' : 'hover:bg-white/10 text-white/70 hover:text-white'}`}
            >
              🚀 Lançar
            </button>
            <button 
              onClick={() => setView('list')}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${view === 'list' ? 'bg-white text-blue-900 shadow-lg scale-105' : 'hover:bg-white/10 text-white/70 hover:text-white'}`}
            >
              📋 Histórico
            </button>
            {(user.role === 'administrador' || user.role === 'gerente') && (
              <button 
                onClick={() => setView('manage')}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${view === 'manage' ? 'bg-white text-blue-900 shadow-lg scale-105' : 'hover:bg-white/10 text-white/70 hover:text-white'}`}
              >
                ⚙️ Config
              </button>
            )}
            <button 
              onClick={onLogout}
              className="px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest bg-red-500/10 hover:bg-red-500 text-white transition-all border border-red-500/20 ml-2"
            >
              Sair
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="transition-all duration-300">
          {view === 'form' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <InstallationForm 
                user={user} 
                editData={editingRequest} 
                onSuccess={() => { setView('list'); clearEdit(); }} 
              />
            </div>
          )}
          {view === 'list' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <SolicitacoesList 
                user={user} 
                onEdit={handleEdit} 
              />
            </div>
          )}
          {view === 'manage' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Management user={user} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
