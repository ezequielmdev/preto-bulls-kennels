import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  FileText,
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { TurnstileWidget } from '@/components/common/TurnstileWidget';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import {
  fetchPublishedAnimals,
  fetchPublishedLitters,
  submitReservationRequest,
} from '@/services/publicApi';
import type {
  Animal,
  Litter,
  PreferredSex,
  ReservationInterestType,
} from '@/types/domain';
import { validatePrivateDocumentFile } from '@/utils/fileValidation';
import { LABELS } from '@/utils/format';
import { buildWhatsAppUrl } from '@/utils/security';
import { reservationFormSchema } from '@/utils/validation';

const BRAZILIAN_STATES = [
  'AC - Acre',
  'AL - Alagoas',
  'AP - Amapá',
  'AM - Amazonas',
  'BA - Bahia',
  'CE - Ceará',
  'DF - Distrito Federal',
  'ES - Espírito Santo',
  'GO - Goiás',
  'MA - Maranhão',
  'MT - Mato Grosso',
  'MS - Mato Grosso do Sul',
  'MG - Minas Gerais',
  'PA - Pará',
  'PB - Paraíba',
  'PR - Paraná',
  'PE - Pernambuco',
  'PI - Piauí',
  'RJ - Rio de Janeiro',
  'RN - Rio Grande do Norte',
  'RS - Rio Grande do Sul',
  'RO - Rondônia',
  'RR - Roraima',
  'SC - Santa Catarina',
  'SP - São Paulo',
  'SE - Sergipe',
  'TO - Tocantins',
] as const;

const BREED_OPTIONS = [
  'Pit Monster',
  'American Bully',
  'Pitbull (APBT)',
  'A confirmar com o canil',
] as const;

const DELIVERY_OPTIONS = [
  'Retirada presencial no canil (Porto Alegre – RS)',
  'Entrega regional agendada (RS / Região Sul)',
  'Transporte especializado terrestre (a combinar)',
  'Transporte aéreo especializado (a combinar)',
  'A definir diretamente com o canil',
] as const;

const PAYMENT_OPTIONS = [
  'PIX à vista',
  'Sinal na reserva + saldo na entrega',
  'Transferência bancária',
  'Cartão de crédito (parcelamento a combinar)',
  'A combinar diretamente com o canil',
] as const;

function formatCpfInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatCepInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function ReservationPage() {
  const { settings, isBackendConfigured } = useSite();
  const [searchParams] = useSearchParams();
  const initialAnimalId = searchParams.get('filhote') ?? '';
  const initialLitterId = searchParams.get('ninhada') ?? '';

  const [puppies, setPuppies] = useState<Animal[]>([]);
  const [litters, setLitters] = useState<Litter[]>([]);

  // Dados do proprietário
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerCpf, setCustomerCpf] = useState('');
  const [customerRg, setCustomerRg] = useState('');
  const [idDocumentFile, setIdDocumentFile] = useState<File | null>(null);
  const [residenceProofFile, setResidenceProofFile] = useState<File | null>(null);
  const [idDocError, setIdDocError] = useState<string | null>(null);
  const [resProofError, setResProofError] = useState<string | null>(null);
  const [customerBirthDate, setCustomerBirthDate] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [customerLandline, setCustomerLandline] = useState('');
  const [addressStreet, setAddressStreet] = useState('');
  const [addressNeighborhood, setAddressNeighborhood] = useState('');
  const [addressZip, setAddressZip] = useState('');
  const [addressComplement, setAddressComplement] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [addressState, setAddressState] = useState('');

  // Dados do filhote
  const [interestType, setInterestType] = useState<ReservationInterestType>(
    initialLitterId ? 'ninhada' : 'filhote',
  );
  const [animalId, setAnimalId] = useState(initialAnimalId);
  const [litterId, setLitterId] = useState(initialLitterId);
  const [puppyQuantity, setPuppyQuantity] = useState('1');
  const [animalName, setAnimalName] = useState('');
  const [puppyBreed, setPuppyBreed] = useState('Pit Monster');
  const [preferredSex, setPreferredSex] = useState<PreferredSex>('indiferente');
  const [preferredColor, setPreferredColor] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('');
  const [notes, setNotes] = useState('');

  // Pagamento e segurança
  const [paymentMethod, setPaymentMethod] = useState('');
  const [lgpdAcknowledged, setLgpdAcknowledged] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot
  const [turnstileToken, setTurnstileToken] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [protocolCode, setProtocolCode] = useState<string | null>(null);
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState('');

  const idInputRef = useRef<HTMLInputElement | null>(null);
  const resInputRef = useRef<HTMLInputElement | null>(null);

  useSeo({
    title: 'Reserva de Filhote Pit Monster',
    description: `Solicite sua reserva oficial de filhote Pit Monster na ${settings.brand_name} em ${settings.location_label}.`,
  });

  useEffect(() => {
    if (!isBackendConfigured) return;
    let cancelled = false;
    async function loadOptions() {
      try {
        const [pupRows, litRows] = await Promise.all([
          fetchPublishedAnimals({ category: 'filhote' }),
          fetchPublishedLitters(),
        ]);
        if (!cancelled) {
          const available = pupRows.filter((p) => p.availability === 'disponivel');
          const activeLitters = litRows.filter((l) => l.status !== 'encerrada');
          setPuppies(available);
          setLitters(activeLitters);

          if (initialAnimalId) {
            const matched = available.find((p) => p.id === initialAnimalId);
            if (matched) {
              setAnimalName(matched.name);
              setPreferredSex(matched.sex);
              if (matched.color_coat) setPreferredColor(matched.color_coat);
            }
          } else if (initialLitterId) {
            const matchedLitter = activeLitters.find((l) => l.id === initialLitterId);
            if (matchedLitter) {
              setAnimalName(`Ninhada ${matchedLitter.name}`);
            }
          }
        }
      } catch {
        // noop
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [isBackendConfigured, initialAnimalId, initialLitterId]);

  function handleSelectPublishedPuppy(selectedId: string) {
    setAnimalId(selectedId);
    const chosen = puppies.find((p) => p.id === selectedId);
    if (chosen) {
      setInterestType('filhote');
      setAnimalName(chosen.name);
      setPreferredSex(chosen.sex);
      if (chosen.color_coat) setPreferredColor(chosen.color_coat);
    }
  }

  function handleSelectPublishedLitter(selectedId: string) {
    setLitterId(selectedId);
    const chosen = litters.find((l) => l.id === selectedId);
    if (chosen) {
      setInterestType('ninhada');
      setAnimalName(`Ninhada ${chosen.name}`);
    }
  }

  async function handleDocFileChange(
    e: ChangeEvent<HTMLInputElement>,
    kind: 'id' | 'residence',
  ) {
    const file = e.target.files?.[0] ?? null;
    if (kind === 'id') {
      setIdDocError(null);
      setIdDocumentFile(null);
    } else {
      setResProofError(null);
      setResidenceProofFile(null);
    }
    if (!file) return;

    const check = await validatePrivateDocumentFile(file);
    if (!check.valid) {
      if (kind === 'id') setIdDocError(check.error ?? 'Documento inválido.');
      else setResProofError(check.error ?? 'Documento inválido.');
      e.target.value = '';
      return;
    }

    if (kind === 'id') setIdDocumentFile(file);
    else setResidenceProofFile(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setProtocolCode(null);

    const parsed = reservationFormSchema.safeParse({
      customerName,
      customerEmail,
      customerCpf,
      customerRg,
      customerBirthDate,
      customerWhatsapp,
      customerLandline: customerLandline || undefined,
      addressStreet,
      addressNeighborhood,
      addressZip,
      addressComplement: addressComplement || undefined,
      customerCity,
      addressState,
      interestType,
      animalId: animalId || undefined,
      litterId: litterId || undefined,
      puppyQuantity,
      animalName,
      puppyBreed,
      preferredSex,
      preferredColor,
      deliveryMethod,
      paymentMethod,
      notes: notes || undefined,
      lgpdAcknowledged,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifique todos os campos obrigatórios da ficha de reserva.');
      return;
    }

    if (!idDocumentFile) {
      setError('Anexe a foto do RG, CPF ou CNH (obrigatório).');
      return;
    }

    if (!residenceProofFile) {
      setError('Anexe a foto do Comprovante de Residência atual — Água ou Luz (obrigatório).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitReservationRequest({
        ...parsed.data,
        idDocumentFile,
        residenceProofFile,
        turnstileToken: turnstileToken || undefined,
        website,
      });

      setLastSubmittedSummary(
        `Olá! Acabei de enviar minha ficha completa de reserva ${res.protocolCode} pelo site da ${settings.brand_name} (Filhote: ${parsed.data.animalName}, Qtd: ${parsed.data.puppyQuantity}, Raça: ${parsed.data.puppyBreed}, Sexo: ${LABELS.preferredSex[parsed.data.preferredSex]}, Cidade: ${parsed.data.customerCity}/${parsed.data.addressState}).`,
      );
      setProtocolCode(res.protocolCode);

      // Limpa o formulário após envio bem-sucedido
      setCustomerName('');
      setCustomerEmail('');
      setCustomerCpf('');
      setCustomerRg('');
      setIdDocumentFile(null);
      setResidenceProofFile(null);
      if (idInputRef.current) idInputRef.current.value = '';
      if (resInputRef.current) resInputRef.current.value = '';
      setCustomerBirthDate('');
      setCustomerWhatsapp('');
      setCustomerLandline('');
      setAddressStreet('');
      setAddressNeighborhood('');
      setAddressZip('');
      setAddressComplement('');
      setCustomerCity('');
      setAddressState('');
      setPuppyQuantity('1');
      setAnimalName('');
      setPreferredColor('');
      setDeliveryMethod('');
      setPaymentMethod('');
      setNotes('');
      setLgpdAcknowledged(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar solicitação de reserva.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <div className="section-header" style={{ marginBottom: '1.5rem' }}>
          <div>
            <span className="eyebrow">
              <CalendarCheck size={14} aria-hidden="true" />
              Ficha Oficial de Reserva
            </span>
            <h1 className="section-title text-metallic">Reserva de Filhote</h1>
            <p className="section-subtitle">
              Para solicitar uma reserva de filhote na {settings.brand_name}, preencha corretamente o formulário
              abaixo e clique no botão <strong>Enviar</strong>.
            </p>
          </div>
        </div>

        {/* 2 Acordeões Informativos (Reserva + Entrega) */}
        <div className="form-stack" style={{ gap: '0.65rem', marginBottom: '1.85rem' }}>
          <details className="kennel-accordion">
            <summary className="kennel-accordion__trigger">
              <span>↓ Reserva de filhote (Clique para ler) ↓</span>
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <div className="kennel-accordion__body">
              <p style={{ marginTop: 0 }}>
                Ao enviar esta ficha, sua solicitação é registrada imediatamente com protocolo exclusivo no painel
                oficial da <strong>{settings.brand_name}</strong>:
              </p>
              <ul>
                <li>Nossa equipe analisa os dados e entra em contato direto pelo WhatsApp para confirmar disponibilidade, valores e ordem de escolha.</li>
                <li>Os documentos enviados são utilizados exclusivamente para identificação do proprietário e formalização contratual da reserva.</li>
                <li>Nenhuma cobrança automática é realizada no site — o sinal e o contrato são formalizados diretamente com o criador.</li>
              </ul>
            </div>
          </details>

          <details className="kennel-accordion">
            <summary className="kennel-accordion__trigger">
              <span>↓ Entrega do filhote (Clique para ler) ↓</span>
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <div className="kennel-accordion__body">
              <p style={{ marginTop: 0 }}>
                A entrega do filhote ocorre somente após a liberação sanitária e veterinária adequada para a viagem:
              </p>
              <ul>
                <li><strong>Retirada presencial:</strong> diretamente em {settings.location_label}, mediante agendamento prévio.</li>
                <li><strong>Entrega regional ou transporte especializado:</strong> terrestre ou aéreo para outras cidades e estados, com logística, prazos e custos combinados diretamente com o canil.</li>
              </ul>
            </div>
          </details>
        </div>

        {protocolCode && (
          <div className="card" style={{ marginBottom: '2rem', borderColor: 'rgba(16, 185, 129, 0.55)' }}>
            <div className="card__body form-stack" style={{ alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#6ee7b7' }}>
                <CheckCircle2 size={24} aria-hidden="true" />
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.2rem' }}>
                  Ficha de Reserva Enviada com Sucesso!
                </h2>
              </div>
              <p style={{ margin: 0 }}>
                Seu protocolo oficial é:{' '}
                <strong style={{ color: 'var(--accent-gold-bright)', fontSize: '1.12rem' }}>{protocolCode}</strong>.
                Sua ficha e seus documentos foram armazenados com segurança no painel administrativo da{' '}
                {settings.brand_name}.
              </p>
              <a
                href={buildWhatsAppUrl(lastSubmittedSummary, settings.whatsapp_number)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
              >
                <MessageCircle size={17} aria-hidden="true" />
                Confirmar reserva no WhatsApp com protocolo
              </a>
            </div>
          </div>
        )}

        <div className="reservation-layout">
          {/* Formulário Completo */}
          <div className="card reservation-form-card">
            <div className="card__body">
              <form onSubmit={handleSubmit} className="form-stack" noValidate>
                {/* Honeypot anti-spam */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="res-website">Não preencha</label>
                  <input
                    id="res-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {/* SEÇÃO 1: DADOS DO PROPRIETÁRIO */}
                <h2 className="form-section-title">Dados do Proprietário</h2>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="res-name">SEU NOME (obrigatório)</label>
                    <input
                      id="res-name"
                      type="text"
                      required
                      maxLength={120}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nome completo do proprietário"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-email">SEU EMAIL (obrigatório)</label>
                    <input
                      id="res-email"
                      type="email"
                      required
                      maxLength={254}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="seu@email.com"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-cpf">CPF (obrigatório)</label>
                    <input
                      id="res-cpf"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={14}
                      value={customerCpf}
                      onChange={(e) => setCustomerCpf(formatCpfInput(e.target.value))}
                      placeholder="000.000.000-00"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-rg">RG (obrigatório)</label>
                    <input
                      id="res-rg"
                      type="text"
                      required
                      maxLength={30}
                      value={customerRg}
                      onChange={(e) => setCustomerRg(e.target.value)}
                      placeholder="Número do RG"
                    />
                  </div>
                </div>

                {/* Documentos Privados (Upload seguro para bucket private-documents) */}
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="res-id-doc">
                      <Upload size={14} style={{ display: 'inline', marginRight: '0.35rem' }} aria-hidden="true" />
                      Foto do RG, CPF ou CNH (obrigatório)
                    </label>
                    <div className="doc-upload-box">
                      <input
                        ref={idInputRef}
                        id="res-id-doc"
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        onChange={(e) => void handleDocFileChange(e, 'id')}
                      />
                      <span className="field-hint">JPG, PNG, WebP ou PDF — máx. 8 MB (armazenamento privado).</span>
                      {idDocumentFile && (
                        <span className="doc-upload-box__status">
                          ✓ Arquivo pronto: {idDocumentFile.name}
                        </span>
                      )}
                      {idDocError && (
                        <span style={{ color: '#fca5a5', fontSize: '0.8rem' }}>{idDocError}</span>
                      )}
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="res-residence-doc">
                      <FileText size={14} style={{ display: 'inline', marginRight: '0.35rem' }} aria-hidden="true" />
                      Foto do Comprovante de Residência atual (Água ou Luz) (obrigatório)
                    </label>
                    <div className="doc-upload-box">
                      <input
                        ref={resInputRef}
                        id="res-residence-doc"
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        onChange={(e) => void handleDocFileChange(e, 'residence')}
                      />
                      <span className="field-hint">JPG, PNG, WebP ou PDF — máx. 8 MB (armazenamento privado).</span>
                      {residenceProofFile && (
                        <span className="doc-upload-box__status">
                          ✓ Arquivo pronto: {residenceProofFile.name}
                        </span>
                      )}
                      {resProofError && (
                        <span style={{ color: '#fca5a5', fontSize: '0.8rem' }}>{resProofError}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="res-birth">Data de Nascimento (obrigatório)</label>
                    <input
                      id="res-birth"
                      type="date"
                      required
                      value={customerBirthDate}
                      onChange={(e) => setCustomerBirthDate(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-wa">TELEFONE CELULAR: (ddd) 00000-0000 (obrigatório)</label>
                    <input
                      id="res-wa"
                      type="tel"
                      required
                      maxLength={20}
                      value={customerWhatsapp}
                      onChange={(e) => setCustomerWhatsapp(formatPhoneInput(e.target.value))}
                      placeholder="(51) 99999-9999"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-landline">TELEFONE RESIDENCIAL: (ddd) 00000-0000</label>
                    <input
                      id="res-landline"
                      type="tel"
                      maxLength={20}
                      value={customerLandline}
                      onChange={(e) => setCustomerLandline(formatPhoneInput(e.target.value))}
                      placeholder="(51) 3333-4444 (opcional)"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-street">ENDEREÇO (obrigatório)</label>
                    <input
                      id="res-street"
                      type="text"
                      required
                      maxLength={180}
                      value={addressStreet}
                      onChange={(e) => setAddressStreet(e.target.value)}
                      placeholder="Rua, Avenida e número"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-neighborhood">BAIRRO (obrigatório)</label>
                    <input
                      id="res-neighborhood"
                      type="text"
                      required
                      maxLength={120}
                      value={addressNeighborhood}
                      onChange={(e) => setAddressNeighborhood(e.target.value)}
                      placeholder="Seu bairro"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-cep">CEP (obrigatório)</label>
                    <input
                      id="res-cep"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={9}
                      value={addressZip}
                      onChange={(e) => setAddressZip(formatCepInput(e.target.value))}
                      placeholder="00000-000"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-complement">COMPLEMENTO</label>
                    <input
                      id="res-complement"
                      type="text"
                      maxLength={120}
                      value={addressComplement}
                      onChange={(e) => setAddressComplement(e.target.value)}
                      placeholder="Apartamento, bloco, casa (opcional)"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-city">CIDADE (obrigatório)</label>
                    <input
                      id="res-city"
                      type="text"
                      required
                      maxLength={120}
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      placeholder="Ex: Porto Alegre"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-state">ESTADO (obrigatório)</label>
                    <select
                      id="res-state"
                      required
                      value={addressState}
                      onChange={(e) => setAddressState(e.target.value)}
                    >
                      <option value="">— Escolha uma opção —</option>
                      {BRAZILIAN_STATES.map((uf) => (
                        <option key={uf} value={uf}>
                          {uf}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* SEÇÃO 2: DADOS DO FILHOTE */}
                <h2 className="form-section-title" style={{ marginTop: '1rem' }}>
                  Dados do Filhote
                </h2>

                {(puppies.length > 0 || litters.length > 0) && (
                  <div className="form-grid">
                    {puppies.length > 0 && (
                      <div className="field">
                        <label htmlFor="res-puppy-picker">Selecionar filhote disponível do site (opcional)</label>
                        <select
                          id="res-puppy-picker"
                          value={animalId}
                          onChange={(e) => handleSelectPublishedPuppy(e.target.value)}
                        >
                          <option value="">— Escolher da vitrine ou digitar abaixo —</option>
                          {puppies.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({LABELS.sex[p.sex]}
                              {p.color_coat ? ` • ${p.color_coat}` : ''})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {litters.length > 0 && (
                      <div className="field">
                        <label htmlFor="res-litter-picker">Ou vincular a uma ninhada ativa (opcional)</label>
                        <select
                          id="res-litter-picker"
                          value={litterId}
                          onChange={(e) => handleSelectPublishedLitter(e.target.value)}
                        >
                          <option value="">— Nenhuma ninhada específica —</option>
                          {litters.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                              {l.sire_name || l.dam_name ? ` (${l.sire_name ?? ''} × ${l.dam_name ?? ''})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="res-qty">QUANTIDADE DE FILHOTE(S) (obrigatório)</label>
                    <input
                      id="res-qty"
                      type="number"
                      min={1}
                      max={10}
                      required
                      value={puppyQuantity}
                      onChange={(e) => setPuppyQuantity(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-puppy-name">NOME DO FILHOTE (obrigatório)</label>
                    <input
                      id="res-puppy-name"
                      type="text"
                      required
                      maxLength={120}
                      value={animalName}
                      onChange={(e) => setAnimalName(e.target.value)}
                      placeholder="Nome do filhote escolhido ou ninhada"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-breed">RAÇA DO FILHOTE (obrigatório)</label>
                    <select
                      id="res-breed"
                      required
                      value={puppyBreed}
                      onChange={(e) => setPuppyBreed(e.target.value)}
                    >
                      <option value="">— Escolha uma opção —</option>
                      {BREED_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="res-sex">SEXO DO FILHOTE (obrigatório)</label>
                    <select
                      id="res-sex"
                      required
                      value={preferredSex}
                      onChange={(e) => setPreferredSex(e.target.value as PreferredSex)}
                    >
                      <option value="macho">Macho</option>
                      <option value="femea">Fêmea</option>
                      <option value="indiferente">Indiferente (Macho ou Fêmea)</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="res-color">COR DO FILHOTE (obrigatório)</label>
                    <input
                      id="res-color"
                      type="text"
                      required
                      maxLength={80}
                      value={preferredColor}
                      onChange={(e) => setPreferredColor(e.target.value)}
                      placeholder="Ex: Blue Nose, Black, Merle, Lilac, Tri..."
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="res-delivery">FORMAS DE ENTREGA DO FILHOTE (obrigatório)</label>
                    <select
                      id="res-delivery"
                      required
                      value={deliveryMethod}
                      onChange={(e) => setDeliveryMethod(e.target.value)}
                    >
                      <option value="">— Escolha uma opção —</option>
                      {DELIVERY_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="res-notes">INFORMAÇÕES ADICIONAIS</label>
                  <textarea
                    id="res-notes"
                    maxLength={1500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Observações sobre o filhote, preferências, dúvidas ou melhor horário para contato..."
                  />
                </div>

                {/* SEÇÃO 3: FORMAS DE PAGAMENTO */}
                <h2 className="form-section-title" style={{ marginTop: '1rem' }}>
                  Formas de Pagamento
                </h2>

                <div className="field">
                  <label htmlFor="res-payment">FORMA DO PAGAMENTO (obrigatório)</label>
                  <select
                    id="res-payment"
                    required
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="">— Escolha uma opção —</option>
                    {PAYMENT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="checkbox-row" style={{ marginTop: '0.35rem' }}>
                  <input
                    type="checkbox"
                    checked={lgpdAcknowledged}
                    onChange={(e) => setLgpdAcknowledged(e.target.checked)}
                  />
                  <span>
                    Autorizo o tratamento destes dados e documentos exclusivamente para análise, identificação e
                    formalização contratual da reserva (Art. 7º, V da LGPD), conforme a{' '}
                    <Link
                      to="/politica-de-privacidade"
                      style={{ color: 'var(--accent-gold-bright)', textDecoration: 'underline' }}
                    >
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>

                <TurnstileWidget onVerify={setTurnstileToken} />

                {error && (
                  <div className="alert alert--error" role="alert">
                    {error}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%' }}>
                  <Send size={16} aria-hidden="true" />
                  {submitting ? 'Enviando ficha e documentos…' : 'ENVIAR RESERVA'}
                </button>
              </form>
            </div>
          </div>

          {/* Lateral Informativa & Segurança */}
          <aside className="form-stack">
            <div className="card">
              <div className="card__body form-stack">
                <h2
                  className="font-heading"
                  style={{ margin: 0, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <Lock size={18} className="accent-icon" aria-hidden="true" />
                  Proteção de Documentos (LGPD)
                </h2>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  Suas fotos de <strong>RG/CPF/CNH</strong> e <strong>Comprovante de Residência</strong> nunca ficam
                  públicas na internet. Elas são enviadas via conexão criptografada para um cofre privado acessível
                  somente pelos administradores autenticados com 2FA da {settings.brand_name}.
                </p>
              </div>
            </div>

            <div className="card">
              <div className="card__body form-stack">
                <h2
                  className="font-heading"
                  style={{ margin: 0, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <Sparkles size={18} className="accent-icon" aria-hidden="true" />
                  Conheça a Genética Antes
                </h2>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  Veja nossos Padreadores e Matrizes Pit Monster no Plantel oficial ou confira os filhotes disponíveis
                  com parentesco fotográfico Pai × Mãe.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <Link to="/plantel" className="btn btn-secondary btn-sm">
                    Conhecer Nosso Plantel
                  </Link>
                  <Link to="/filhotes" className="btn btn-secondary btn-sm">
                    Ver Filhotes Disponíveis
                  </Link>
                </div>
              </div>
            </div>

            <div className="alert alert--info" style={{ fontSize: '0.84rem' }}>
              <ShieldCheck size={15} style={{ display: 'inline', marginRight: '0.4rem' }} aria-hidden="true" />
              Dúvidas antes de enviar sua ficha? Fale direto no WhatsApp da {settings.brand_name}.
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
