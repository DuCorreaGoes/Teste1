
export type UserRole = 'administrador' | 'gerente' | 'tecnico' | 'vendedor' | 'pendente';

export interface User {
  id?: string;
  email: string;
  password?: string;
  role: UserRole;
  name: string;
  approved: boolean;
  requestedAt?: string;
}

export interface AuditLog {
  id: string;
  usuario_nome: string;
  acao: string;
  entidade: string;
  detalhes: string;
  data: string;
}

export interface Address {
  id?: string;
  nome?: string;
  endereco: string;
}

export interface Client {
  id: string;
  nome: string;
  enderecos: Address[];
}

export interface RadioItem {
  modelo: string;
  quantidade: number;
}

export interface Repeater {
  numero: number;
  modelo: string;
  condicao: 'Nova' | 'Usada';
  duplexador: 'Com duplexador' | 'Sem duplexador';
}

export interface InstallationRequest {
  id?: number; // Agora opcional para permitir que o banco gere o BigInt
  responsavel: string;
  criadoPor: string;
  criadoEm: string;
  editadoEm?: string | null;
  clienteIndex: string;
  clienteNome: string;
  enderecoIndex: string;
  enderecoCompleto: string;
  dataInstalacao: string;
  horarioInstalacao: string;
  tipoSistema: string;
  bandaFrequencia: string;
  frequenciaLicenciada: string;
  bateria: string;
  quantidadeRepetidoras: number;
  repetidoras: Repeater[];
  radiosPortateis: string[];
  canaisPP: number;
  observacoes: string;
}
