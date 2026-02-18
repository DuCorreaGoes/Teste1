
import { supabase } from './supabaseClient';
import { Client, InstallationRequest, RadioItem, User, AuditLog, UserRole } from '../types';

export const apiService = {
  // Logs de Auditoria
  async createLog(user: string, action: string, entity: string, details: string) {
    try {
      await supabase.from('audit_logs').insert([{
        usuario_nome: user ?? 'Sistema',
        acao: action,
        entidade: entity,
        detalhes: details
      }]);
    } catch (e) {
      console.warn("Erro ao logar ação.");
    }
  },

  async getLogs(): Promise<AuditLog[]> {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (error) throw error;
    return (data || []).map(d => ({
      id: d.id,
      usuario_nome: d.usuario_nome || 'Sistema',
      acao: d.acao || 'Ação',
      entidade: d.entidade || 'Geral',
      detalhes: d.detalhes || '',
      data: d.created_at
    }));
  },

  // Usuários / Colaboradores
  async getUsers(): Promise<User[]> {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .order('nome', { ascending: true });
    
    if (error) throw error;
    return (data || []).map(u => ({
      id: u.id,
      email: u.email || '',
      name: u.nome || 'Sem Nome',
      role: (u.cargo || 'pendente') as UserRole,
      approved: !!u.aprovado
    }));
  },

  async createUserAdmin(email: string, nome: string, cargo: string, aprovado: boolean, adminName: string) {
    const { error } = await supabase.from('colaboradores').insert([{
      email,
      nome,
      cargo,
      aprovado
    }]);
    if (error) throw error;
    await this.createLog(adminName, 'CADASTRO', 'USUÁRIO', `Cadastrou colaborador: ${email}`);
  },

  async updateUserStatus(userId: string, approved: boolean, role: string, adminName: string) {
    const { error } = await supabase
      .from('colaboradores')
      .update({ aprovado: approved, cargo: role })
      .eq('id', userId);
    if (error) throw error;
    await this.createLog(adminName, 'MODERAÇÃO', 'USUÁRIO', `Atualizou colaborador ID ${userId.substring(0,8)} para ${role} (${approved ? 'Ativo' : 'Bloqueado'})`);
  },

  async deleteUser(userId: string, userName: string, adminName: string) {
    // Tenta deletar. Se houver erro de RLS, o catch pegará.
    const { error } = await supabase.from('colaboradores').delete().eq('id', userId);
    
    if (error) {
      console.error("Erro Supabase Delete User:", error);
      throw new Error(`O banco de dados recusou a exclusão: ${error.message}. Verifique as políticas RLS.`);
    }
    
    await this.createLog(adminName, 'EXCLUSÃO', 'USUÁRIO', `Removeu colaborador: ${userName}`);
  },

  // Clientes
  async getClients(): Promise<Client[]> {
    const { data, error } = await supabase
      .from('clientes')
      .select('*, enderecos(*)');
    if (error) throw error;
    return (data || []).map(c => ({
      id: c.id,
      nome: c.nome || 'Empresa S/N',
      enderecos: (c.enderecos || []).map((e: any) => ({ 
        id: e.id,
        nome: e.nome_local, 
        endereco: e.endereco_completo || 'Endereço não informado'
      }))
    }));
  },

  async addClient(nome: string, adminName: string) {
    const { data, error } = await supabase.from('clientes').insert([{ nome }]).select().single();
    if (error) throw error;
    await this.createLog(adminName, 'CRIAÇÃO', 'CLIENTE', `Adicionou cliente: ${nome}`);
    return data;
  },

  async deleteClient(id: string, clientName: string, adminName: string) {
    // Forçar limpeza de endereços primeiro caso o banco não tenha CASCADE
    await supabase.from('enderecos').delete().eq('cliente_id', id);
    
    const { error } = await supabase.from('clientes').delete().eq('id', id);
    
    if (error) {
      if (error.code === '23503') {
        throw new Error("Não é possível apagar: este cliente possui solicitações de instalação no histórico.");
      }
      throw new Error(`Erro no banco: ${error.message}`);
    }
    
    await this.createLog(adminName, 'EXCLUSÃO', 'CLIENTE', `Removeu cliente: ${clientName}`);
  },

  async addAddress(clientId: string, nomeLocal: string, enderecoCompleto: string, adminName: string) {
    const { data, error } = await supabase.from('enderecos').insert([{
      cliente_id: clientId,
      nome_local: nomeLocal,
      endereco_completo: enderecoCompleto
    }]).select().single();
    if (error) throw error;
    await this.createLog(adminName, 'CRIAÇÃO', 'ENDEREÇO', `Adicionou local ${nomeLocal}`);
    return data;
  },

  // Rádios
  async getRadios(): Promise<RadioItem[]> {
    const { data, error } = await supabase.from('radios').select('*').order('modelo', { ascending: true });
    return data || [];
  },

  async updateRadioStock(modelo: string, quantidade: number, adminName: string) {
    const { error } = await supabase
      .from('radios')
      .upsert({ modelo, quantidade }, { onConflict: 'modelo' });
    if (error) throw error;
    await this.createLog(adminName, 'ESTOQUE', 'EQUIPAMENTO', `Atualizou ${modelo} para ${quantidade}`);
  },

  // Solicitações
  async getSolicitacoes(): Promise<InstallationRequest[]> {
    const { data, error } = await supabase.from('solicitacoes').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(s => ({
      ...s.dados_completos,
      id: s.id,
      criadoEm: s.created_at
    }));
  },

  async saveSolicitacao(req: InstallationRequest, adminName: string) {
    const payload = {
      criado_por: req.criadoPor,
      cliente_nome: req.clienteNome,
      endereco_completo: req.enderecoCompleto,
      dados_completos: req 
    };
    const { error } = req.id 
      ? await supabase.from('solicitacoes').update(payload).eq('id', req.id)
      : await supabase.from('solicitacoes').insert([payload]);
    if (error) throw error;
    await this.createLog(adminName, req.id ? 'EDIÇÃO' : 'LANÇAMENTO', 'SOLICITAÇÃO', `Pedido para ${req.clienteNome}`);
  },

  async deleteSolicitacao(id: number, adminName: string) {
    const { error } = await supabase.from('solicitacoes').delete().eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'SOLICITAÇÃO', `Removeu protocolo ID ${id}`);
  }
};
