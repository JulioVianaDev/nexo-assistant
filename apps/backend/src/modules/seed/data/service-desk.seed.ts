import type { EmployeeKind } from '@global-types/entities/employee.entity-type';
import type {
  TicketAffected,
  TicketCategory,
  TicketEventKind,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '@global-types/entities/ticket.entity-type';

export interface SeedEmployee {
  key: string;
  name: string;
  email: string;
  department: string;
  kind: EmployeeKind;
  supportTeam?: string;
  deviceOs?: string;
}

export interface SeedTicket {
  owner: string;
  number: string;
  type: TicketType;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  affected: TicketAffected;
  status: TicketStatus;
  createdDaysAgo: number;
  /** Days since support last answered; omit when it never did. */
  supportDaysAgo?: number;
  resolvedDaysAgo?: number;
  lastEvent: { kind: TicketEventKind; text: string; author: string };
}

export const serviceDeskEmployees: SeedEmployee[] = [
  {
    key: 'ana',
    name: 'Ana Souza',
    email: 'ana.souza@nexo.com.br',
    department: 'Financeiro',
    kind: 'EMPLOYEE',
    deviceOs: 'Windows 11',
  },
  {
    key: 'bruno',
    name: 'Bruno Tavares',
    email: 'bruno.tavares@nexo.com.br',
    department: 'Logística',
    kind: 'EMPLOYEE',
    deviceOs: 'Windows 10',
  },
  {
    key: 'carla',
    name: 'Carla Mendes',
    email: 'carla.mendes@nexo.com.br',
    department: 'Compras',
    kind: 'EMPLOYEE',
    deviceOs: 'Windows 11',
  },
  {
    key: 'diego',
    name: 'Diego Ramos',
    email: 'diego.ramos@nexo.com.br',
    department: 'Comercial',
    kind: 'EMPLOYEE',
    deviceOs: 'macOS 15',
  },
  {
    key: 'rafael',
    name: 'Rafael Lima',
    email: 'rafael.lima@nexo.com.br',
    department: 'TI',
    kind: 'ANALYST',
    supportTeam: 'Suporte N2',
    deviceOs: 'Windows 11',
  },
  {
    key: 'marina',
    name: 'Marina Alves',
    email: 'marina.alves@nexo.com.br',
    department: 'TI',
    kind: 'ANALYST',
    supportTeam: 'Suporte N1',
    deviceOs: 'Windows 11',
  },
];

export const serviceDeskArticles = [
  {
    code: 'KB-001',
    title: 'VPN com erro 809',
    content:
      'Reinstale o cliente de VPN pelo portal de softwares e reinicie o computador. Vale apenas para Windows 10; no Windows 11, abra um chamado.',
    keywords: ['vpn', '809', 'conexão', 'remoto'],
  },
  {
    code: 'KB-002',
    title: 'Horário do service desk',
    content:
      'De segunda a sexta, das 8h às 18h. Chamados críticos têm plantão 24 horas.',
    keywords: ['horário', 'atendimento', 'plantão', 'funcionamento'],
  },
  {
    code: 'KB-003',
    title: 'Trocar a senha da rede',
    content:
      'Pressione Ctrl+Alt+Del, escolha Alterar uma senha e informe a atual e a nova. A nova senha precisa de 12 caracteres e vale por 90 dias. Fora do escritório, conecte a VPN antes de trocar.',
    keywords: ['senha', 'rede', 'trocar', 'expirada', 'windows'],
  },
  {
    code: 'KB-004',
    title: 'Conta do SAP bloqueada',
    content:
      'Depois de 5 tentativas erradas o SAP bloqueia a conta por 30 minutos e libera sozinho. Se continuar bloqueada após esse tempo, abra um chamado na categoria Acesso.',
    keywords: ['sap', 'bloqueado', 'bloqueada', 'senha', 'acesso'],
  },
  {
    code: 'KB-005',
    title: 'Outlook não sincroniza no celular',
    content:
      'No aplicativo Outlook, abra Configurações, toque na conta corporativa e escolha Redefinir conta. Os e-mails voltam em alguns minutos. É preciso ter o aplicativo de autenticação configurado.',
    keywords: ['outlook', 'email', 'celular', 'sincronizar'],
  },
  {
    code: 'KB-006',
    title: 'Wi-Fi do escritório',
    content:
      'Use a rede Nexo-Corp com seu usuário e senha da rede. Visitantes usam Nexo-Guest, com código gerado na recepção e válido por 8 horas.',
    keywords: ['wifi', 'wi-fi', 'rede', 'visitante', 'internet'],
  },
  {
    code: 'KB-007',
    title: 'Instalar programas',
    content:
      'Os programas homologados ficam no portal de softwares e instalam sem senha de administrador. Se o programa não estiver lá, abra um chamado do tipo requisição na categoria Software e informe a justificativa.',
    keywords: [
      'instalar',
      'programa',
      'software',
      'aplicativo',
      'portal',
    ],
  },
  {
    code: 'KB-008',
    title: 'Impressora não imprime',
    content:
      'Confira se a impressora padrão é a do seu andar e cancele os trabalhos parados na fila. Se a fila travar de novo, abra um chamado com o número da etiqueta da impressora.',
    keywords: ['impressora', 'imprimir', 'fila', 'papel'],
  },
];

export const serviceDeskTickets: SeedTicket[] = [
  {
    owner: 'ana',
    number: 'INC-20311',
    type: 'INC',
    title: 'Notebook lento após atualização do Windows',
    description:
      'Lentidão geral desde a atualização do Windows. Reiniciar e rodar o diagnóstico da central não resolveu.',
    category: 'HARDWARE',
    priority: 'MEDIA',
    affected: 'SOMENTE_EU',
    status: 'AGUARDANDO_ANALISTA',
    createdDaysAgo: 6,
    lastEvent: {
      kind: 'CREATED',
      text: 'Chamado aberto',
      author: 'Ana Souza',
    },
  },
  {
    owner: 'ana',
    number: 'INC-20298',
    type: 'INC',
    title: 'Acesso à pasta Financeiro no SharePoint',
    description:
      'A pasta Financeiro mostra "acesso negado" desde a troca de equipe.',
    category: 'ACESSO',
    priority: 'MEDIA',
    affected: 'SOMENTE_EU',
    status: 'EM_ANDAMENTO',
    createdDaysAgo: 8,
    supportDaysAgo: 0.1,
    lastEvent: {
      kind: 'UPDATED',
      text: 'Permissão solicitada ao dono da pasta',
      author: 'Marina Alves',
    },
  },
  {
    owner: 'ana',
    number: 'REQ-10442',
    type: 'REQ',
    title: 'Segundo monitor para home office',
    description:
      'Solicitação de um segundo monitor para home office.',
    category: 'HARDWARE',
    priority: 'BAIXA',
    affected: 'SOMENTE_EU',
    status: 'APROVADO',
    createdDaysAgo: 8,
    supportDaysAgo: 7,
    lastEvent: {
      kind: 'UPDATED',
      text: 'Pedido aprovado, aguardando estoque',
      author: 'Marina Alves',
    },
  },
  {
    owner: 'ana',
    number: 'INC-20150',
    type: 'INC',
    title: 'Senha do SAP bloqueada',
    description:
      'A conta do SAP bloqueou depois de várias tentativas.',
    category: 'ACESSO',
    priority: 'MEDIA',
    affected: 'SOMENTE_EU',
    status: 'RESOLVIDO',
    createdDaysAgo: 5,
    supportDaysAgo: 4,
    resolvedDaysAgo: 4,
    lastEvent: {
      kind: 'RESOLVED',
      text: 'Conta desbloqueada e senha redefinida',
      author: 'Rafael Lima',
    },
  },
  {
    owner: 'ana',
    number: 'INC-19877',
    type: 'INC',
    title: 'Outlook não sincroniza no celular',
    description: 'Os e-mails param de chegar no celular.',
    category: 'EMAIL',
    priority: 'MEDIA',
    affected: 'SOMENTE_EU',
    status: 'RESOLVIDO',
    createdDaysAgo: 52,
    supportDaysAgo: 50,
    resolvedDaysAgo: 50,
    lastEvent: {
      kind: 'RESOLVED',
      text: 'Conta redefinida no aplicativo',
      author: 'Marina Alves',
    },
  },
  {
    owner: 'bruno',
    number: 'INC-20405',
    type: 'INC',
    title: 'Coletor do estoque não lê código de barras',
    description:
      'Um dos coletores do armazém não lê etiquetas; a equipe usa os outros.',
    category: 'HARDWARE',
    priority: 'MEDIA',
    affected: 'EQUIPE',
    status: 'ABERTO',
    createdDaysAgo: 0.2,
    lastEvent: {
      kind: 'CREATED',
      text: 'Chamado aberto',
      author: 'Bruno Tavares',
    },
  },
  {
    owner: 'carla',
    number: 'REQ-10431',
    type: 'REQ',
    title: 'Acesso ao módulo de compras do SAP',
    description:
      'Precisa do perfil de aprovação no módulo de compras do SAP.',
    category: 'ACESSO',
    priority: 'ALTA',
    affected: 'SOMENTE_EU',
    status: 'AGUARDANDO_ANALISTA',
    createdDaysAgo: 5,
    lastEvent: {
      kind: 'CREATED',
      text: 'Chamado aberto',
      author: 'Carla Mendes',
    },
  },
  {
    owner: 'diego',
    number: 'REQ-10447',
    type: 'REQ',
    title: 'Licença do Adobe Acrobat',
    description: 'Licença para assinar propostas em PDF.',
    category: 'SOFTWARE',
    priority: 'BAIXA',
    affected: 'SOMENTE_EU',
    status: 'EM_ANDAMENTO',
    createdDaysAgo: 2,
    supportDaysAgo: 0.5,
    lastEvent: {
      kind: 'UPDATED',
      text: 'Licença em compra',
      author: 'Marina Alves',
    },
  },
];
