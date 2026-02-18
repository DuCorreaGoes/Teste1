
import React, { useState, useEffect } from 'react';
import { User, InstallationRequest } from '../types';
import { apiService } from '../services/apiService';

interface SolicitacoesListProps {
  user: User;
  onEdit: (request: InstallationRequest) => void;
}

const SolicitacoesList: React.FC<SolicitacoesListProps> = ({ user, onEdit }) => {
  const [requests, setRequests] = useState<InstallationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewDetail, setViewDetail] = useState<InstallationRequest | null>(null);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const all = await apiService.getSolicitacoes();
      if (user.role === 'administrador' || user.role === 'gerente') {
        setRequests(all);
      } else {
        setRequests(all.filter(r => r.criadoPor === user.email));
      }
    } catch (err) {
      console.error("Erro ao carregar solicitações:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [user]);

  const handleDelete = async (id: number) => {
    if (window.confirm('Excluir esta solicitação da nuvem permanentemente?')) {
      try {
        await apiService.deleteSolicitacao(id, user.name || user.email);
        loadRequests();
      } catch (err) {
        alert("Erro ao excluir do Supabase.");
      }
    }
  };

  const resendEmail = (request: InstallationRequest) => {
    alert(`Reenviando email da solicitação #${request.id?.toString().slice(-4)} via serviço cloud...`);
  };

  if (loading) return <div className="p-20 text-center text-blue-900 font-black uppercase tracking-widest animate-pulse">Sincronizando com a Nuvem...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
          <div>
            <h2 className="text-2xl font-black text-blue-900 uppercase tracking-tighter">Histórico Cloud</h2>
            <p className="text-xs font-bold text-gray-400 mt-1 uppercase tracking-widest">Base de Dados Supabase PostgreSQL</p>
          </div>
          <span className="bg-blue-900 text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest shadow-lg shadow-blue-900/20">{requests.length} Registros</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest border-b border-gray-100">
              <tr>
                <th className="px-8 py-5">ID</th>
                <th className="px-8 py-5">Cliente / Local</th>
                <th className="px-8 py-5">Agendamento</th>
                <th className="px-8 py-5">Criado Por</th>
                <th className="px-8 py-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-gray-400 font-bold italic">Nenhuma solicitação encontrada na nuvem.</td>
                </tr>
              ) : (
                requests.map(req => (
                  <tr key={req.id} className="hover:bg-blue-50/50 transition-colors group">
                    <td className="px-8 py-6 font-black text-blue-900 text-xs">#{req.id?.toString().slice(-4)}</td>
                    <td className="px-8 py-6">
                      <p className="font-black text-gray-800 uppercase text-xs">{req.clienteNome}</p>
                      <p className="text-[10px] text-gray-400 font-medium truncate max-w-xs">{req.enderecoCompleto}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-bold text-gray-700">{new Date(req.dataInstalacao + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
                      <p className="text-[10px] text-blue-500 font-black uppercase">{req.horarioInstalacao}</p>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-xs font-bold text-gray-500">{req.responsavel}</p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex justify-end gap-2 transition-opacity">
                        <button onClick={() => setViewDetail(req)} title="Visualizar Detalhes" className="p-2.5 bg-gray-50 border border-gray-100 text-gray-500 rounded-xl hover:text-blue-900 hover:bg-white hover:shadow-md transition-all cursor-pointer">👁️</button>
                        <button onClick={() => onEdit(req)} title="Editar Protocolo" className="p-2.5 bg-gray-50 border border-gray-100 text-gray-500 rounded-xl hover:text-amber-500 hover:bg-white hover:shadow-md transition-all cursor-pointer">✏️</button>
                        <button onClick={() => resendEmail(req)} title="Reenviar Email" className="p-2.5 bg-gray-50 border border-gray-100 text-gray-500 rounded-xl hover:text-green-500 hover:bg-white hover:shadow-md transition-all cursor-pointer">📧</button>
                        <button onClick={() => req.id && handleDelete(req.id)} title="Excluir Protocolo" className="p-2.5 bg-gray-50 border border-gray-100 text-gray-500 rounded-xl hover:text-red-600 hover:bg-red-50 hover:shadow-md transition-all cursor-pointer">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail */}
      {viewDetail && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-blue-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-[2.5rem] shadow-2xl overflow-y-auto">
            <div className="sticky top-0 bg-blue-900 text-white p-10 flex justify-between items-center">
              <div>
                <h3 className="text-3xl font-black uppercase tracking-tighter">Detalhes Cloud</h3>
                <p className="text-xs font-bold opacity-60 mt-1 uppercase tracking-widest">Protocolo #{viewDetail.id}</p>
              </div>
              <button onClick={() => setViewDetail(null)} className="w-12 h-12 flex items-center justify-center bg-white/10 rounded-full text-2xl hover:bg-white/20 transition-all cursor-pointer">&times;</button>
            </div>
            <div className="p-12 space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div>
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Dados do Cliente</h4>
                  <p className="font-black text-blue-900 text-2xl uppercase tracking-tighter mb-1">{viewDetail.clienteNome}</p>
                  <p className="text-gray-500 font-medium text-sm leading-relaxed">{viewDetail.enderecoCompleto}</p>
                </div>
                <div>
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Agendamento</h4>
                  <p className="font-black text-blue-900 text-2xl uppercase tracking-tighter mb-1">{new Date(viewDetail.dataInstalacao + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
                  <p className="text-blue-500 font-black text-sm uppercase">Horário: {viewDetail.horarioInstalacao}</p>
                </div>
              </div>

              <div className="border-t border-gray-50 pt-10">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Especificações Técnicas</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="bg-gray-50 p-6 rounded-2xl"><p className="text-[9px] font-black text-gray-400 uppercase mb-2">Sistema</p><p className="font-bold text-gray-800">{viewDetail.tipoSistema}</p></div>
                  <div className="bg-gray-50 p-6 rounded-2xl"><p className="text-[9px] font-black text-gray-400 uppercase mb-2">Banda</p><p className="font-bold text-gray-800">{viewDetail.bandaFrequencia}</p></div>
                  <div className="bg-gray-50 p-6 rounded-2xl"><p className="text-[9px] font-black text-gray-400 uppercase mb-2">Frequência</p><p className="font-bold text-gray-800">{viewDetail.frequenciaLicenciada}</p></div>
                  <div className="bg-gray-50 p-6 rounded-2xl"><p className="text-[9px] font-black text-gray-400 uppercase mb-2">Bateria</p><p className="font-bold text-gray-800">{viewDetail.bateria}</p></div>
                </div>
              </div>

              {viewDetail.quantidadeRepetidoras > 0 && (
                <div className="border-t border-gray-50 pt-10">
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Repetidoras ({viewDetail.quantidadeRepetidoras})</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {viewDetail.repetidoras.map(rep => (
                      <div key={rep.numero} className="flex justify-between items-center p-5 bg-blue-50/50 border border-blue-100 rounded-2xl">
                        <div>
                          <p className="text-[9px] font-black text-blue-400 uppercase mb-1">REP #{rep.numero}</p>
                          <p className="font-black text-blue-900 text-sm uppercase">{rep.modelo}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] font-black text-blue-400 uppercase mb-1">{rep.condicao}</p>
                          <p className="text-[10px] font-bold text-blue-900/60 uppercase">{rep.duplexador}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {viewDetail.observacoes && (
                <div className="border-t border-gray-50 pt-10 pb-4">
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Notas Técnicas</h4>
                  <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100 font-medium text-gray-600 text-sm leading-relaxed italic">
                    "{viewDetail.observacoes}"
                  </div>
                </div>
              )}
            </div>
            <div className="p-10 bg-gray-50 flex justify-end">
              <button onClick={() => setViewDetail(null)} className="px-10 py-4 bg-blue-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-900/20 active:scale-95 transition-all cursor-pointer">Fechar Detalhes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SolicitacoesList;
