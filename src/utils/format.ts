/**
 * Calcula automaticamente a idade do animal em português a partir da data de nascimento.
 */
export function calculateAgeLabel(birthDateIso: string, referenceDate: Date = new Date()): string {
  const parts = birthDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return 'Idade não informada';
  }

  const [year, month, day] = parts;
  const birth = new Date(year, month - 1, day);
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  if (birth > ref) {
    return 'Nascimento futuro';
  }

  let years = ref.getFullYear() - birth.getFullYear();
  let months = ref.getMonth() - birth.getMonth();
  let days = ref.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
    days += prevMonthDays;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years >= 1) {
    const yLabel = years === 1 ? '1 ano' : `${years} anos`;
    if (months === 0) return yLabel;
    const mLabel = months === 1 ? '1 mês' : `${months} meses`;
    return `${yLabel} e ${mLabel}`;
  }

  if (months >= 1) {
    const mLabel = months === 1 ? '1 mês' : `${months} meses`;
    if (days >= 7) {
      const weeks = Math.floor(days / 7);
      const wLabel = weeks === 1 ? '1 semana' : `${weeks} semanas`;
      return `${mLabel} e ${wLabel}`;
    }
    return mLabel;
  }

  return days <= 1 ? `${days} dia` : `${days} dias`;
}

export function formatDatePtBr(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Não informada';
  const datePart = isoDate.slice(0, 10);
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatDateTimePtBr(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '—';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function formatPriceBrl(priceCents: number | null | undefined): string | null {
  if (priceCents === null || priceCents === undefined || Number.isNaN(priceCents)) {
    return null;
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(priceCents / 100);
}

export const LABELS = {
  category: {
    filhote: 'Filhote',
    adulto: 'Cão Adulto',
  },
  sex: {
    macho: 'Macho',
    femea: 'Fêmea',
  },
  availability: {
    disponivel: 'Disponível',
    reservado: 'Reservado',
    vendido: 'Vendido',
    indisponivel: 'Indisponível',
  },
  litterStatus: {
    planejada: 'Planejada',
    em_andamento: 'Em acompanhamento',
    disponivel: 'Filhotes disponíveis',
    encerrada: 'Encerrada',
  },
  galleryCategory: {
    filhotes: 'Filhotes',
    adultos: 'Adultos',
    matrizes: 'Matrizes',
    padreadores: 'Padreadores',
    ninhadas: 'Ninhadas',
    estrutura: 'Estrutura do Canil',
    eventos: 'Eventos',
  },
  role: {
    super_admin: 'Superadministrador',
    admin: 'Administrador',
    editor: 'Editor',
  },
  lgpdRequestType: {
    confirmacao_tratamento: 'Confirmação de existência de tratamento',
    acesso_dados: 'Acesso aos dados pessoais',
    correcao_dados: 'Correção de dados incompletos, inexatos ou desatualizados',
    anonimizacao_bloqueio_eliminacao: 'Anonimização, bloqueio ou eliminação de dados desnecessários',
    eliminacao_consentimento: 'Eliminação de dados tratados com consentimento',
    informacao_compartilhamento: 'Informação sobre compartilhamento de dados',
    revogacao_consentimento: 'Revogação de consentimento',
    outro: 'Outro direito previsto na LGPD',
  },
  lgpdStatus: {
    pendente: 'Pendente',
    em_analise: 'Em análise',
    atendida: 'Atendida',
    recusada: 'Recusada (fundamentada)',
  },
  reservationStatus: {
    nova: 'Nova solicitação',
    em_contato: 'Em atendimento',
    aguardando_sinal: 'Aguardando sinal',
    confirmada: 'Reserva confirmada',
    concluida: 'Concluída / Entregue',
    cancelada: 'Cancelada',
  },
  reservationInterest: {
    filhote: 'Filhote específico',
    ninhada: 'Ninhada / Cruzamento',
    lista_espera: 'Próxima ninhada / Lista de espera',
  },
  preferredSex: {
    macho: 'Macho',
    femea: 'Fêmea',
    indiferente: 'Indiferente (Macho ou Fêmea)',
  },
} as const;
