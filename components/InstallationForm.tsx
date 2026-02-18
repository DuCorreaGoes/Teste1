
import React, { useState, useEffect } from 'react';
import { User, Client, RadioItem, InstallationRequest, Repeater } from '../types';
import { apiService } from '../services/apiService';

interface InstallationFormProps {
  user: User;
  editData?: InstallationRequest | null;
  onSuccess: () => void;
}

const InstallationForm: React.FC<InstallationFormProps> = ({ user, editData, onSuccess }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [availableRadios, setAvailableRadios] = useState<RadioItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedClientIndex, setSelectedClientIndex] = useState('');
  const [selectedAddressIndex, setSelectedAddressIndex] = useState('');
  const [dataInstalacao, setDataInstalacao] = useState('');
  const [horarioInstalacao, setHorarioInstalacao] = useState('');
  const [tipoSistema, setTipoSistema] = useState('');
  const [bandaFrequencia, setBandaFrequencia] = useState('');
  const [frequenciaLicenciada, setFrequenciaLicenciada] = useState('');
  const [isFreqUnknown, setIsFreqUnknown] = useState(false);
  const [bateria, setBateria] = useState('');
  const [quantidadeRepetidoras, setQuantidadeRepetidoras] = useState(0);
  const [repetidoras, setRepetidoras] = useState<Repeater[]>([]);
  const [selectedRadioModels, setSelectedRadioModels] = useState<string[]>([]);
  const [canaisPP, setCanaisPP] = useState(0);
  const [observacoes, setObservacoes] = useState('');
  const [timeWarning, setTimeWarning] = useState(false);

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [clientsData, radiosData] = await Promise.all([
          apiService.getClients(),
          apiService.getRadios()
        ]);
        setClients(clientsData);
        setAvailableRadios(radiosData);
        
        if (editData) {
          setSelectedClientIndex(editData.clienteIndex);
          setSelectedAddressIndex(editData.enderecoIndex);
          setDataInstalacao(editData.dataInstalacao);
          setHorarioInstalacao(editData.horarioInstalacao);
          setTipoSistema(editData.tipoSistema);
          setBandaFrequencia(editData.bandaFrequencia);
          setFrequenciaLicenciada(editData.frequenciaLicenciada);
          setIsFreqUnknown(editData.frequenciaLicenciada === 'Não definido');
          setBateria(editData.bateria);
          setQuantidadeRepetidoras(editData.quantidadeRepetidoras);
          setRepetidoras(editData.repetidoras || []);
          setSelectedRadioModels(editData.radiosPortateis || []);
          setCanaisPP(editData.canaisPP);
          setObservacoes(editData.observacoes);
        }
      } catch (err) {
        console.error("Erro ao carregar metadados:", err);
      } finally {
        setLoading(false);
      }
    };
    loadMetadata();
  }, [editData]);

  useEffect(() => {
    if (dataInstalacao) {
      const now = new Date();
      const instDate = new Date(`${dataInstalacao}T00:00:00`);
      const diffHrs = (instDate.getTime() - now.getTime()) / (1000 * 60 * 60);
      setTimeWarning(diffHrs < 24 && diffHrs > -24);
    }
  }, [dataInstalacao]);

  const handleRepeaterCountChange = (count: number) => {
    setQuantidadeRepetidoras(count);
    const newReps: Repeater[] = Array.from({ length: count }, (_, i) => ({
      numero: i + 1,
      modelo: repetidoras[i]?.modelo || '',
      condicao: repetidoras[i]?.condicao || 'Nova',
      duplexador: repetidoras[i]?.duplexador || 'Com duplexador'
    }));
    setRepetidoras(newReps);
  };

  const updateRepeater = (index: number, field: keyof Repeater, value: any) => {
    const newReps = [...repetidoras];
    newReps[index] = { ...newReps[index], [field]: value };
    setRepetidoras(newReps);
  };

  const toggleRadio = (modelo: string) => {
    setSelectedRadioModels(prev => 
      prev.includes(modelo) ? prev.filter(m => m !== modelo) : [...prev, modelo]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedClientIndex || !selectedAddressIndex) {
      alert("Selecione cliente e endereço.");
      return;
    }

    const client = clients[parseInt(selectedClientIndex)];
    const address = client.enderecos[parseInt(selectedAddressIndex)];
    const addrStr = address.nome ? `${address.nome} - ${address.endereco}` : address.endereco;

    const request: InstallationRequest = {
      id: editData?.id, // ID undefined se for novo registro
      responsavel: user.name,
      criadoPor: user.email,
      criadoEm: editData?.criadoEm || new Date().toISOString(),
      editadoEm: editData ? new Date().toISOString() : null,
      clienteIndex: selectedClientIndex,
      clienteNome: client.nome,
      enderecoIndex: selectedAddressIndex,
      enderecoCompleto: addrStr,
      dataInstalacao,
      horarioInstalacao,
      tipoSistema,
      bandaFrequencia,
      frequenciaLicenciada: isFreqUnknown ? 'Não definido' : frequenciaLicenciada,
      bateria,
      quantidadeRepetidoras,
      repetidoras,
      radiosPortateis: selectedRadioModels,
      canaisPP,
      observacoes
    };

    try {
      await apiService.saveSolicitacao(request, user.name);
      alert(`Solicitação processada com sucesso!`);
      onSuccess();
    } catch (err) {
      console.error(err);
      alert("Erro ao salvar dados no Supabase.");
    }
  };

  if (loading) return (
    <div className="p-20 text-center">
      <div className="w-10 h-10 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-blue-900 font-bold uppercase text-xs tracking-widest">Sincronizando Metadados...</p>
    </div>
  );

  const selectedClient = clients[parseInt(selectedClientIndex)];

  return (
    <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 border border-gray-100">
      <div className="p-8 md:p-12">
        <header className="mb-10">
          <h2 className="text-3xl font-black text-blue-900 flex items-center gap-3 uppercase tracking-tighter">
            {editData ? '✏️ Editar Protocolo' : '📤 Novo Lançamento Cloud'}
          </h2>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">Preencha os requisitos técnicos da instalação</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* Seção Cliente */}
          <section className="bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6">01. Identificação</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Cliente Solicitante</label>
                <select 
                  required
                  value={selectedClientIndex}
                  onChange={(e) => { setSelectedClientIndex(e.target.value); setSelectedAddressIndex(''); }}
                  className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none font-bold text-sm shadow-sm transition-all"
                >
                  <option value="">Selecione o cliente</option>
                  {clients.map((c, i) => <option key={i} value={i}>{c.nome}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Local da Instalação</label>
                <select 
                  required
                  disabled={!selectedClientIndex}
                  value={selectedAddressIndex}
                  onChange={(e) => setSelectedAddressIndex(e.target.value)}
                  className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400 font-bold text-sm shadow-sm transition-all"
                >
                  <option value="">Selecione o endereço</option>
                  {selectedClient?.enderecos.map((a, i) => (
                    <option key={i} value={i}>{a.nome ? `${a.nome} - ${a.endereco}` : a.endereco}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Seção Agendamento */}
          <section className="bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6">02. Cronograma</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Data de Execução</label>
                <input 
                  type="date" 
                  required 
                  value={dataInstalacao}
                  onChange={(e) => setDataInstalacao(e.target.value)}
                  className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none font-bold text-sm shadow-sm"
                />
                {timeWarning && (
                  <div className="flex items-center gap-2 mt-2 px-3 py-1 bg-amber-50 rounded-lg border border-amber-100">
                    <span className="animate-ping w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                    <span className="text-[9px] font-black text-amber-600 uppercase">Prioridade: Instalação Imediata</span>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Horário Previsto</label>
                <input 
                  type="time" 
                  required 
                  value={horarioInstalacao}
                  onChange={(e) => setHorarioInstalacao(e.target.value)}
                  className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none font-bold text-sm shadow-sm"
                />
              </div>
            </div>
          </section>

          {/* Seção Técnica */}
          <section className="bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6">03. Parâmetros do Sistema</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase">Tecnologia</label>
                <select required value={tipoSistema} onChange={(e) => setTipoSistema(e.target.value)} className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 font-bold text-sm">
                  <option value="">Selecione</option>
                  <option value="Convencional">Convencional</option>
                  <option value="Trunking">Trunking</option>
                  <option value="Digital">Digital</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase">Banda</label>
                <select required value={bandaFrequencia} onChange={(e) => setBandaFrequencia(e.target.value)} className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 font-bold text-sm">
                  <option value="">Selecione</option>
                  <option value="VHF">VHF</option>
                  <option value="UHF">UHF</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase">Frequência Licenciada</label>
                <div className="flex flex-col gap-2">
                  <input 
                    type="text" 
                    disabled={isFreqUnknown}
                    value={isFreqUnknown ? 'Não definido' : frequenciaLicenciada}
                    onChange={(e) => setFrequenciaLicenciada(e.target.value)}
                    placeholder="Ex: 155.450"
                    className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 font-bold text-sm disabled:bg-gray-100"
                  />
                  <button 
                    type="button" 
                    onClick={() => setIsFreqUnknown(!isFreqUnknown)}
                    className={`text-[9px] font-black uppercase px-3 py-1 rounded-lg w-fit transition-all ${isFreqUnknown ? 'bg-amber-500 text-white' : 'bg-gray-200 text-gray-500 hover:bg-gray-300'}`}
                  >
                    Marcar como Pendente
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase">Voltagem Bateria</label>
                <select required value={bateria} onChange={(e) => setBateria(e.target.value)} className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 font-bold text-sm">
                  <option value="">Selecione</option>
                  <option value="12V">12V</option>
                  <option value="24V">24V</option>
                  <option value="48V">48V</option>
                </select>
              </div>
            </div>
          </section>

          {/* Seção Repetidoras */}
          <section className="bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6">04. Infraestrutura de Repetidoras</h3>
            <div className="space-y-6">
              <div className="space-y-2 max-w-xs">
                <label className="text-[10px] font-black text-gray-400 uppercase">Quantidade de Unidades</label>
                <input 
                  type="number" 
                  min="0" 
                  value={quantidadeRepetidoras} 
                  onChange={(e) => handleRepeaterCountChange(parseInt(e.target.value) || 0)}
                  className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 font-black text-blue-900 text-lg shadow-inner"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {repetidoras.map((rep, idx) => (
                  <div key={idx} className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-6 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-900 group-hover:bg-blue-600 transition-colors"></div>
                    <div className="flex justify-between items-center">
                      <h4 className="font-black text-blue-900 uppercase text-xs tracking-widest flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-[10px]">#0{rep.numero}</span>
                        Módulo Repetidor
                      </h4>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-gray-400 uppercase">Modelo do Hardware</label>
                      <input 
                        type="text" 
                        required 
                        value={rep.modelo}
                        onChange={(e) => updateRepeater(idx, 'modelo', e.target.value)}
                        placeholder="Ex: Motorola SLR5100"
                        className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-900 focus:bg-white rounded-2xl outline-none text-sm font-bold transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <label className="text-[9px] font-black text-gray-400 uppercase">Condição de Entrega</label>
                        <div className="flex gap-4">
                          {['Nova', 'Usada'].map(c => (
                            <label key={c} className="flex items-center gap-2 text-xs font-bold cursor-pointer hover:text-blue-900">
                              <input 
                                type="radio" 
                                checked={rep.condicao === c}
                                onChange={() => updateRepeater(idx, 'condicao', c)}
                                className="w-4 h-4 accent-blue-900" 
                              /> {c}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-gray-400 uppercase">Tipo Duplexador</label>
                        <select 
                          value={rep.duplexador}
                          onChange={(e) => updateRepeater(idx, 'duplexador', e.target.value as any)}
                          className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold focus:border-blue-900 outline-none"
                        >
                          <option value="Com duplexador">Integrado (Com)</option>
                          <option value="Sem duplexador">Externo (Sem)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Seção Portáteis */}
          <section className="bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6">05. Equipamentos Terminais</h3>
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-gray-400 uppercase">Modelos em Estoque Cloud (Selecione os que levará)</label>
                <div className="flex flex-wrap gap-3">
                  {availableRadios.map((radio, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleRadio(radio.modelo)}
                      className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                        selectedRadioModels.includes(radio.modelo) 
                        ? 'bg-blue-900 border-blue-900 text-white shadow-lg shadow-blue-900/30 -translate-y-1' 
                        : 'bg-white border-gray-100 text-gray-400 hover:border-blue-200'
                      }`}
                    >
                      {radio.modelo} 
                      <span className={`ml-2 px-2 py-0.5 rounded-full text-[8px] ${selectedRadioModels.includes(radio.modelo) ? 'bg-blue-700' : 'bg-gray-100'}`}>
                        {radio.quantidade} UN
                      </span>
                    </button>
                  ))}
                  {availableRadios.length === 0 && <p className="text-xs italic text-gray-400">Nenhum rádio no estoque central.</p>}
                </div>
              </div>
              <div className="max-w-xs space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase">Canais PP Configuráveis</label>
                <input 
                  type="number" 
                  min="0" 
                  value={canaisPP} 
                  onChange={(e) => setCanaisPP(parseInt(e.target.value) || 0)}
                  className="w-full p-4 bg-white border-2 border-gray-100 rounded-2xl focus:border-blue-900 font-black text-blue-900 text-lg shadow-inner"
                />
              </div>
            </div>
          </section>

          {/* Seção Obs */}
          <section className="bg-gray-50/50 p-8 rounded-3xl border border-gray-100">
            <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-6">06. Observações e Recomendações</h3>
            <textarea 
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Descreva detalhes importantes da infraestrutura ou recomendações para a equipe de campo..."
              className="w-full p-6 bg-white border-2 border-gray-100 rounded-[2rem] focus:border-blue-900 focus:outline-none h-40 resize-none font-medium text-sm shadow-sm"
            />
          </section>

          <div className="flex flex-col items-center gap-4 pt-6 border-t border-gray-50">
            <button 
              type="submit" 
              className="w-full md:w-auto px-20 py-6 bg-blue-900 text-white rounded-3xl font-black text-xl shadow-2xl shadow-blue-900/30 hover:shadow-blue-900/50 hover:-translate-y-1.5 transition-all active:scale-95 uppercase tracking-tighter"
            >
              {editData ? '💾 Salvar Alterações' : '🚀 Transmitir para o Banco'}
            </button>
            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.3em]">Criptografia SSL ativa | Conectado ao Supabase</p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InstallationForm;
