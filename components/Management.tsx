
import React, { useState, useEffect, useCallback } from 'react';
import { User, Client, AuditLog, RadioItem, UserRole } from '../types';
import { apiService } from '../services/apiService';

interface ManagementProps {
  user: User;
}

type ConfigTab = 'itens' | 'clientes' | 'equipe' | 'nuvem';
type DeleteTarget = { type: 'user', data: User } | { type: 'client', data: Client } | null;

const Management: React.FC<ManagementProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<ConfigTab>('equipe');
  const [users, setUsers] = useState<User[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [radios, setRadios] = useState<RadioItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Novo sistema de confirmação customizado
  const [confirmDelete, setConfirmDelete] = useState<DeleteTarget>(null);

  // Estados dos formulários
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('tecnico');
  const [newRadioModel, setNewRadioModel] = useState('');
  const [newRadioQty, setNewRadioQty] = useState<number>(0);
  const [newClientName, setNewClientName] = useState('');
  const [newLocName, setNewLocName] = useState('');
  const [newAddr, setNewAddr] = useState('');
  
  const loadTabData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      switch (activeTab) {
        case 'equipe':
          const uData = await apiService.getUsers();
          setUsers(uData);
          break;
        case 'clientes':
          const cData = await apiService.getClients();
          setClients(cData);
          break;
        case 'itens':
          const rData = await apiService.getRadios();
          setRadios(rData);
          break;
        case 'nuvem':
          const lData = await apiService.getLogs();
          setLogs(lData);
          break;
      }
    } catch (err: any) {
      console.error(`Erro ao carregar ${activeTab}:`, err);
      setError(`Erro de sincronização: ${err.message || 'Verifique sua conexão.'}`);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const executeDelete = async () => {
    if (!confirmDelete || actionLoading) return;
    
    setActionLoading(true);
    const target = confirmDelete;
    setConfirmDelete(null); // Fecha o modal imediatamente

    try {
      if (target.type === 'user') {
        await apiService.deleteUser(target.data.id!, target.data.name, user.name);
      } else if (target.type === 'client') {
        await apiService.deleteClient(target.data.id, target.data.nome, user.name);
      }
      await loadTabData();
    } catch (err: any) {
      alert(`Falha na exclusão: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateUser = async (targetUser: User, newApproved?: boolean, newRole?: UserRole) => {
    if (!targetUser.id || actionLoading) return;
    setActionLoading(true);
    try {
      await apiService.updateUserStatus(
        targetUser.id, 
        newApproved !== undefined ? newApproved : targetUser.approved, 
        newRole !== undefined ? newRole : targetUser.role, 
        user.name
      );
      await loadTabData();
    } catch (err: any) {
      alert(`Falha ao atualizar: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserName || actionLoading) return;
    setActionLoading(true);
    try {
      await apiService.createUserAdmin(newUserEmail, newUserName, newUserRole, true, user.name);
      setNewUserEmail('');
      setNewUserName('');
      await loadTabData();
    } catch (err: any) {
      alert(`Erro ao cadastrar: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRadioModel || actionLoading) return;
    setActionLoading(true);
    try {
      await apiService.updateRadioStock(newRadioModel, newRadioQty, user.name);
      setNewRadioModel('');
      setNewRadioQty(0);
      await loadTabData();
    } catch (err: any) {
      alert(`Erro ao atualizar: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const SidebarItem = ({ id, icon, label }: { id: ConfigTab, icon: string, label: string }) => (
    <button 
      disabled={loading || actionLoading}
      onClick={() => { setActiveTab(id); setSearchTerm(''); }}
      className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 cursor-pointer ${
        activeTab === id 
          ? 'bg-blue-900 text-white shadow-xl shadow-blue-900/10' 
          : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-50'
      }`}
    >
      <span className="text-sm">{icon}</span>
      <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
    </button>
  );

  return (
    <div className="flex bg-white rounded-[2.5rem] shadow-sm min-h-[80vh] overflow-hidden border border-gray-100 relative">
      
      {/* Modal de Confirmação Customizado */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-blue-900/40 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md p-10 rounded-[2.5rem] shadow-2xl border border-white/20 text-center scale-in-center">
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-6">🗑️</div>
            <h3 className="text-2xl font-black text-blue-900 uppercase tracking-tighter mb-2">Exclusão Permanente</h3>
            <p className="text-gray-500 text-sm font-medium mb-8">
              Deseja realmente remover <span className="font-black text-red-600">
                {confirmDelete.type === 'user' ? confirmDelete.data.name : confirmDelete.data.nome}
              </span> da base de dados cloud?
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={executeDelete}
                className="w-full py-4 bg-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 active:scale-95 cursor-pointer"
              >
                Confirmar Exclusão
              </button>
              <button 
                onClick={() => setConfirmDelete(null)}
                className="w-full py-4 bg-gray-100 text-gray-400 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-gray-200 transition-all cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Lateral */}
      <div className="w-72 bg-gray-50/50 border-r border-gray-100 p-8 flex flex-col gap-2 shrink-0">
        <h3 className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mb-8 ml-6">CONSOLE CONFIG</h3>
        <SidebarItem id="equipe" icon="👤" label="EQUIPE" />
        <SidebarItem id="clientes" icon="👥" label="BASE CLIENTES" />
        <SidebarItem id="itens" icon="📻" label="ITENS SISTEMA" />
        <SidebarItem id="nuvem" icon="☁️" label="NUVEM / LOGS" />
      </div>

      {/* Área Principal */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3 bg-white">
          <div className="flex-1 flex items-center bg-gray-50 border border-gray-200 rounded-lg overflow-hidden max-w-xl">
             <div className="px-4 border-r border-gray-200 flex items-center gap-2 text-gray-400 text-xs font-bold uppercase">
               <span>🔍</span>
             </div>
             <input 
               type="text" 
               placeholder="Buscar na base de dados..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="flex-1 bg-transparent px-4 py-2 text-sm outline-none font-medium"
             />
          </div>
          <button 
            onClick={loadTabData} 
            disabled={loading || actionLoading}
            className="p-2 border border-gray-200 rounded-lg text-gray-400 hover:text-blue-600 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading || actionLoading ? '⌛' : '🔄'} Sincronizar
          </button>
        </div>

        <div className="flex-1 overflow-auto p-8 relative">
          
          {(loading || actionLoading) && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-50 flex flex-col items-center justify-center">
              <div className="w-12 h-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-blue-900 font-black uppercase text-[10px] tracking-[0.3em] animate-pulse">Processando na nuvem...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-r-2xl mb-8">
              <p className="text-red-700 font-bold text-sm uppercase">{error}</p>
              <button onClick={loadTabData} className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg text-[10px] font-black uppercase cursor-pointer">Tentar novamente</button>
            </div>
          )}

          {!loading && activeTab === 'equipe' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100">
                <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest mb-4">Cadastrar Novo Colaborador</h4>
                <form onSubmit={handleAddUser} className="flex flex-wrap gap-3">
                  <input placeholder="Nome Completo" value={newUserName} onChange={e => setNewUserName(e.target.value)} className="flex-1 min-w-[150px] p-3 rounded-xl border-2 border-white focus:border-blue-900 outline-none font-bold text-sm shadow-sm" />
                  <input placeholder="E-mail" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} className="flex-1 min-w-[200px] p-3 rounded-xl border-2 border-white focus:border-blue-900 outline-none font-bold text-sm shadow-sm" />
                  <select value={newUserRole} onChange={e => setNewUserRole(e.target.value as UserRole)} className="p-3 rounded-xl border-2 border-white bg-white font-bold text-sm shadow-sm cursor-pointer">
                    <option value="tecnico">Técnico</option>
                    <option value="vendedor">Vendedor</option>
                    <option value="gerente">Gerente</option>
                    <option value="administrador">Administrador</option>
                  </select>
                  <button type="submit" disabled={actionLoading} className="bg-blue-900 text-white px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg disabled:opacity-50 cursor-pointer">Adicionar</button>
                </form>
              </div>

              <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-gray-50/50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Colaborador</th>
                      <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Função</th>
                      <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {users.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase())).map(u => (
                      <tr key={u.id || u.email} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center font-black text-[10px]">{(u.name || 'U').charAt(0)}</div>
                            <div>
                              <p className="text-sm font-black text-blue-900 uppercase">{u.name}</p>
                              <p className="text-[10px] text-gray-400 font-bold">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <select 
                            disabled={actionLoading}
                            value={u.role}
                            onChange={(e) => handleUpdateUser(u, undefined, e.target.value as UserRole)}
                            className="bg-gray-100 text-[10px] font-black text-gray-600 uppercase tracking-widest px-3 py-2 rounded-xl border-none focus:ring-2 focus:ring-blue-900 outline-none cursor-pointer transition-all hover:bg-gray-200"
                          >
                            <option value="pendente">Pendente</option>
                            <option value="tecnico">Técnico</option>
                            <option value="vendedor">Vendedor</option>
                            <option value="gerente">Gerente</option>
                            <option value="administrador">Administrador</option>
                          </select>
                        </td>
                        <td className="px-6 py-5 text-right flex items-center justify-end gap-2">
                          <button 
                            disabled={actionLoading}
                            onClick={() => handleUpdateUser(u, !u.approved)} 
                            className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer ${u.approved ? 'bg-green-100 text-green-600 hover:bg-red-50' : 'bg-red-100 text-red-600 hover:bg-green-50'} disabled:opacity-50`}
                          >
                            {u.approved ? '● Ativo' : '○ Bloqueado'}
                          </button>
                          <button 
                            disabled={actionLoading}
                            onClick={() => {
                              console.log("Acionando Confirmação de Exclusão para Usuário:", u);
                              setConfirmDelete({ type: 'user', data: u });
                            }}
                            title="Remover Colaborador"
                            className="z-10 w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 border border-gray-100 text-gray-400 hover:text-red-600 hover:bg-red-50 hover:border-red-100 transition-all cursor-pointer shadow-sm active:scale-90"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan={3} className="py-20 text-center text-gray-400 font-bold uppercase text-[10px]">Nenhum colaborador encontrado.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!loading && activeTab === 'clientes' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100">
                <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest mb-4">Adicionar Cliente e Endereço</h4>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if(!newClientName || actionLoading) return;
                  setActionLoading(true);
                  try {
                    const client = await apiService.addClient(newClientName, user.name);
                    if (newAddr) await apiService.addAddress(client.id, newLocName || 'Sede', newAddr, user.name);
                    setNewClientName(''); setNewLocName(''); setNewAddr('');
                    await loadTabData();
                  } catch (err: any) { alert(`Erro: ${err.message}`); }
                  finally { setActionLoading(false); }
                }} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input placeholder="Empresa" value={newClientName} onChange={e => setNewClientName(e.target.value)} className="p-3 rounded-xl border-2 border-white focus:border-blue-900 outline-none font-bold text-sm shadow-sm" />
                  <input placeholder="Nome Local (ex: Sede)" value={newLocName} onChange={e => setNewLocName(e.target.value)} className="p-3 rounded-xl border-2 border-white focus:border-blue-900 outline-none font-bold text-sm shadow-sm" />
                  <input placeholder="Endereço Completo" value={newAddr} onChange={e => setNewAddr(e.target.value)} className="p-3 rounded-xl border-2 border-white focus:border-blue-900 outline-none font-bold text-sm shadow-sm" />
                  <button type="submit" disabled={actionLoading} className="md:col-span-3 bg-blue-900 text-white py-3 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg disabled:opacity-50 cursor-pointer">Sincronizar Novo Cliente</button>
                </form>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {clients.filter(c => c.nome.toLowerCase().includes(searchTerm.toLowerCase())).map(c => (
                  <div key={c.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:border-blue-200 transition-all group relative">
                    <div className="flex justify-between items-start mb-4">
                      <h5 className="font-black text-blue-900 uppercase tracking-tighter text-lg">{c.nome}</h5>
                      <button 
                        disabled={actionLoading}
                        onClick={() => {
                          console.log("Acionando Confirmação de Exclusão para Cliente:", c);
                          setConfirmDelete({ type: 'client', data: c });
                        }}
                        title="Excluir Cliente"
                        className="z-10 w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 border border-gray-100 text-gray-400 hover:text-red-600 hover:bg-red-50 hover:border-red-100 transition-all cursor-pointer shadow-sm active:scale-90"
                      >
                        🗑️
                      </button>
                    </div>
                    <div className="space-y-2">
                      {c.enderecos.map(e => (
                        <div key={e.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl border border-transparent hover:border-blue-100">
                          <span className="text-xs text-blue-600">📍</span>
                          <div className="flex-1">
                            <p className="text-[10px] font-black text-gray-400 uppercase">{e.nome || 'Local'}</p>
                            <p className="text-xs font-bold text-gray-600">{e.endereco}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && activeTab === 'itens' && (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest mb-4">Atualizar Estoque Central</h4>
                <form onSubmit={handleUpdateStock} className="flex flex-wrap gap-3">
                  <input placeholder="Modelo (ex: DEP450)" value={newRadioModel} onChange={e => setNewRadioModel(e.target.value)} className="flex-1 min-w-[200px] p-3 rounded-xl border-2 border-white focus:border-blue-900 font-bold text-sm shadow-sm" />
                  <input type="number" placeholder="Qtd" value={newRadioQty} onChange={e => setNewRadioQty(parseInt(e.target.value) || 0)} className="w-24 p-3 rounded-xl border-2 border-white font-bold text-sm shadow-sm" />
                  <button type="submit" disabled={actionLoading} className="bg-blue-900 text-white px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg disabled:opacity-50 cursor-pointer">Salvar</button>
                </form>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {radios.map((r, i) => (
                  <div key={i} className="p-6 bg-white border border-gray-100 rounded-3xl flex justify-between items-center shadow-sm">
                    <div><p className="text-[10px] font-black text-gray-400 uppercase">Modelo</p><p className="font-black text-blue-900 uppercase">{r.modelo}</p></div>
                    <div className="text-right"><p className="text-[10px] font-black text-gray-400 uppercase">Estoque</p><p className="text-xl font-black text-blue-600">{r.quantidade}</p></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && activeTab === 'nuvem' && (
            <div className="space-y-4 animate-in fade-in duration-500">
              {logs.map(log => (
                <div key={log.id} className="flex items-center gap-6 p-4 border border-gray-50 rounded-2xl hover:bg-gray-50 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-gray-100 text-gray-500 rounded">{log.entidade}</span>
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-blue-100 text-blue-600 rounded">{log.acao}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-700">{log.detalhes}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-black text-blue-900 uppercase">{log.usuario_nome}</p>
                    <p className="text-[9px] text-gray-400">{new Date(log.data).toLocaleString('pt-BR')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Management;
