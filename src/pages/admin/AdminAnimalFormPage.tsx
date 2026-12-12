import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, RefreshCw, Save, Star, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useSeo } from '@/hooks/useSeo';
import {
  addAnimalMedia,
  fetchAdminAnimalById,
  fetchAdminAnimals,
  fetchAdminLitters,
  removeAnimalMedia,
  reorderAnimalMedia,
  replaceAnimalMedia,
  saveAnimal,
  setPrimaryAnimalMedia,
} from '@/services/adminApi';
import type { Animal, AnimalAvailability, AnimalCategory, AnimalMedia, AnimalSex, Litter } from '@/types/domain';
import { MAX_FILES_PER_BATCH, validateMediaFile } from '@/utils/fileValidation';
import { calculateAgeLabel } from '@/utils/format';
import { slugify } from '@/utils/security';
import { animalFormSchema } from '@/utils/validation';

interface PendingFile {
  id: string;
  file: File;
  previewUrl: string;
  isPrimary: boolean;
}

export function AdminAnimalFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id && id !== 'novo');
  const navigate = useNavigate();

  const [litters, setLitters] = useState<Litter[]>([]);
  const [adultPool, setAdultPool] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<AnimalCategory>(
    searchParams.get('litterId') ? 'filhote' : 'filhote',
  );
  const [sex, setSex] = useState<AnimalSex>('macho');
  const [birthDate, setBirthDate] = useState('');
  const [litterId, setLitterId] = useState<string>(searchParams.get('litterId') ?? '');
  const [description, setDescription] = useState('');
  const [lineageInfo, setLineageInfo] = useState('');
  const [pedigreeDocumented, setPedigreeDocumented] = useState(false);
  const [pedigreeInfo, setPedigreeInfo] = useState('');
  const [vaccinationConfirmed, setVaccinationConfirmed] = useState(false);
  const [vaccinationInfo, setVaccinationInfo] = useState('');
  const [veterinaryConfirmed, setVeterinaryConfirmed] = useState(false);
  const [veterinaryInfo, setVeterinaryInfo] = useState('');
  const [availability, setAvailability] = useState<AnimalAvailability>('disponivel');
  const [priceBrl, setPriceBrl] = useState('');
  const [showPrice, setShowPrice] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPlantel, setIsPlantel] = useState(false);
  const [sireAnimalId, setSireAnimalId] = useState('');
  const [damAnimalId, setDamAnimalId] = useState('');
  const [sireName, setSireName] = useState('');
  const [damName, setDamName] = useState('');
  const [colorCoat, setColorCoat] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [bloodlineTag, setBloodlineTag] = useState('Pit Monster');

  // Existing media (edit mode) + pending files (create mode)
  const [existingMedia, setExistingMedia] = useState<AnimalMedia[]>([]);
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [mediaToDelete, setMediaToDelete] = useState<AnimalMedia | null>(null);

  useSeo({
    title: isEditing ? 'Editar Animal' : 'Cadastrar Novo Animal',
    noIndex: true,
  });

  useEffect(() => {
    void fetchAdminLitters()
      .then((rows) => {
        setLitters(rows);
        const initialLitter = searchParams.get('litterId');
        if (!isEditing && initialLitter) {
          const matched = rows.find((l) => l.id === initialLitter);
          if (matched) {
            if (matched.birth_date) setBirthDate((prev) => prev || matched.birth_date || '');
            if (matched.sire_animal_id) setSireAnimalId((prev) => prev || matched.sire_animal_id || '');
            if (matched.dam_animal_id) setDamAnimalId((prev) => prev || matched.dam_animal_id || '');
            if (matched.sire_name) setSireName((prev) => prev || matched.sire_name || '');
            if (matched.dam_name) setDamName((prev) => prev || matched.dam_name || '');
          }
        }
      })
      .catch(() => {});
    void fetchAdminAnimals()
      .then((rows) => setAdultPool(rows.filter((a) => a.category === 'adulto' && a.id !== id)))
      .catch(() => {});
  }, [id, isEditing, searchParams]);

  useEffect(() => {
    if (!isEditing || !id) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const animal = await fetchAdminAnimalById(id!);
        if (!animal || cancelled) return;
        setName(animal.name);
        setSlug(animal.slug);
        setSlugTouched(true);
        setCategory(animal.category);
        setSex(animal.sex);
        setBirthDate(animal.birth_date);
        setLitterId(animal.litter_id ?? '');
        setDescription(animal.description);
        setLineageInfo(animal.lineage_info ?? '');
        setPedigreeDocumented(animal.pedigree_documented);
        setPedigreeInfo(animal.pedigree_info ?? '');
        setVaccinationConfirmed(animal.vaccination_confirmed);
        setVaccinationInfo(animal.vaccination_info ?? '');
        setVeterinaryConfirmed(animal.veterinary_confirmed);
        setVeterinaryInfo(animal.veterinary_info ?? '');
        setAvailability(animal.availability);
        setPriceBrl(animal.price_cents != null ? (animal.price_cents / 100).toFixed(2).replace('.', ',') : '');
        setShowPrice(animal.show_price);
        setVideoUrl(animal.video_url ?? '');
        setIsPublished(animal.is_published);
        setIsFeatured(animal.is_featured);
        setIsPlantel(Boolean(animal.is_plantel));
        setSireAnimalId(animal.sire_animal_id ?? '');
        setDamAnimalId(animal.dam_animal_id ?? '');
        setSireName(animal.sire_name ?? '');
        setDamName(animal.dam_name ?? '');
        setColorCoat(animal.color_coat ?? '');
        setWeightKg(animal.weight_kg ?? '');
        setBloodlineTag(animal.bloodline_tag ?? '');
        setExistingMedia(animal.media ?? []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar animal.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing]);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  async function handleSelectFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setError(null);

    if (files.length > MAX_FILES_PER_BATCH) {
      setError(`Envie no máximo ${MAX_FILES_PER_BATCH} arquivos por operação.`);
      return;
    }

    for (const f of files) {
      const check = await validateMediaFile(f, true);
      if (!check.valid) {
        setError(`${f.name}: ${check.error}`);
        return;
      }
    }

    if (isEditing && id) {
      setUploading(true);
      try {
        const added: AnimalMedia[] = [];
        for (let i = 0; i < files.length; i++) {
          const isFirst = existingMedia.length === 0 && i === 0;
          const record = await addAnimalMedia(
            id,
            files[i],
            `${name || 'Animal'} — fotografia ${existingMedia.length + i + 1}`,
            existingMedia.length + i,
            isFirst,
          );
          added.push(record);
        }
        setExistingMedia((prev) => [...prev, ...added]);
        setSuccessMsg(`${added.length} arquivo(s) enviado(s) com segurança para o Supabase Storage.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro no upload de mídia.');
      } finally {
        setUploading(false);
      }
    } else {
      const mapped: PendingFile[] = files.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        isPrimary: pendingFiles.length === 0 && idx === 0,
      }));
      setPendingFiles((prev) => [...prev, ...mapped]);
    }
  }

  async function handleReplaceExisting(media: AnimalMedia, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const updated = await replaceAnimalMedia(media, file);
      setExistingMedia((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setSuccessMsg('Fotografia substituída e arquivo anterior removido com segurança.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao substituir mídia.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSetPrimaryExisting(mediaId: string) {
    if (!id) return;
    try {
      await setPrimaryAnimalMedia(id, mediaId);
      setExistingMedia((prev) => prev.map((m) => ({ ...m, is_primary: m.id === mediaId })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao definir foto principal.');
    }
  }

  async function handleMoveExisting(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= existingMedia.length) return;
    const copy = [...existingMedia];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setExistingMedia(copy);
    await reorderAnimalMedia(copy.map((m) => m.id));
  }

  async function confirmRemoveExistingMedia() {
    if (!mediaToDelete) return;
    try {
      await removeAnimalMedia(mediaToDelete);
      setExistingMedia((prev) => prev.filter((m) => m.id !== mediaToDelete.id));
      setMediaToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover fotografia.');
    }
  }

  function movePending(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= pendingFiles.length) return;
    const copy = [...pendingFiles];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setPendingFiles(copy);
  }

  function setPrimaryPending(pendingId: string) {
    setPendingFiles((prev) => prev.map((p) => ({ ...p, isPrimary: p.id === pendingId })));
  }

  function removePending(pendingId: string) {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === pendingId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((p) => p.id !== pendingId);
      if (next.length > 0 && !next.some((p) => p.isPrimary)) {
        next[0].isPrimary = true;
      }
      return next;
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsed = animalFormSchema.safeParse({
      name,
      slug,
      category,
      sex,
      birth_date: birthDate,
      litter_id: litterId || null,
      description,
      lineage_info: lineageInfo || null,
      pedigree_documented: pedigreeDocumented,
      pedigree_info: pedigreeInfo || null,
      vaccination_confirmed: vaccinationConfirmed,
      vaccination_info: vaccinationInfo || null,
      veterinary_confirmed: veterinaryConfirmed,
      veterinary_info: veterinaryInfo || null,
      availability,
      price_brl: priceBrl,
      show_price: showPrice,
      video_url: videoUrl,
      is_published: isPublished,
      is_featured: isFeatured,
      is_plantel: isPlantel,
      sire_animal_id: sireAnimalId || null,
      dam_animal_id: damAnimalId || null,
      sire_name: sireName || null,
      dam_name: damName || null,
      color_coat: colorCoat || null,
      weight_kg: weightKg || null,
      bloodline_tag: bloodlineTag || null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifique os campos obrigatórios.');
      return;
    }

    const numericPrice = priceBrl.trim()
      ? Math.round(Number(priceBrl.replace(/\./g, '').replace(',', '.')) * 100)
      : null;

    if (numericPrice !== null && (Number.isNaN(numericPrice) || numericPrice < 0)) {
      setError('Informe um preço válido em Reais (ex: 3500,00) ou deixe em branco.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveAnimal(
        {
          name: parsed.data.name,
          slug: parsed.data.slug,
          category: parsed.data.category,
          sex: parsed.data.sex,
          birth_date: parsed.data.birth_date,
          litter_id: parsed.data.litter_id ?? null,
          description: parsed.data.description,
          lineage_info: parsed.data.lineage_info ?? null,
          pedigree_documented: parsed.data.pedigree_documented,
          pedigree_info: parsed.data.pedigree_documented ? parsed.data.pedigree_info ?? null : null,
          vaccination_confirmed: parsed.data.vaccination_confirmed,
          vaccination_info: parsed.data.vaccination_confirmed ? parsed.data.vaccination_info ?? null : null,
          veterinary_confirmed: parsed.data.veterinary_confirmed,
          veterinary_info: parsed.data.veterinary_confirmed ? parsed.data.veterinary_info ?? null : null,
          availability: parsed.data.availability,
          price_cents: numericPrice,
          show_price: parsed.data.show_price && numericPrice !== null,
          video_url: parsed.data.video_url || null,
          is_published: parsed.data.is_published,
          is_featured: parsed.data.is_featured,
          is_plantel: parsed.data.is_plantel,
          sire_animal_id: parsed.data.sire_animal_id ?? null,
          dam_animal_id: parsed.data.dam_animal_id ?? null,
          sire_name: parsed.data.sire_name ?? null,
          dam_name: parsed.data.dam_name ?? null,
          color_coat: parsed.data.color_coat ?? null,
          weight_kg: parsed.data.weight_kg ?? null,
          bloodline_tag: parsed.data.bloodline_tag ?? null,
          display_order: 0,
        },
        isEditing ? id : undefined,
      );

      // Envia arquivos selecionados no momento do cadastro
      if (!isEditing && pendingFiles.length > 0) {
        for (let i = 0; i < pendingFiles.length; i++) {
          const item = pendingFiles[i];
          await addAnimalMedia(saved.id, item.file, `${saved.name} — fotografia ${i + 1}`, i, item.isPrimary);
        }
      }

      navigate(`/admin/animais/${saved.id}`, { replace: true });
      setSuccessMsg('Cadastro salvo no PostgreSQL com sucesso!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar animal.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-muted">Carregando formulário…</p>;

  return (
    <div className="form-stack" style={{ maxWidth: '940px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <Link to="/admin/animais" className="btn btn-secondary btn-sm" style={{ marginBottom: '0.6rem' }}>
            <ArrowLeft size={14} /> Voltar à lista
          </Link>
          <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
            {isEditing ? `Editar: ${name}` : 'Cadastrar Novo Animal'}
          </h1>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {successMsg && <div className="alert alert--success">{successMsg}</div>}

      <form onSubmit={handleSubmit} className="form-stack">
        <div className="card">
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
              Dados Principais
            </h2>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="animal-name">Nome do animal *</label>
                <input
                  id="animal-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="animal-slug">URL amigável (slug) *</label>
                <input
                  id="animal-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                />
                <span className="field-hint">Endereço público: /animais/{slug || 'nome-do-cao'}</span>
              </div>

              <div className="field">
                <label htmlFor="animal-category">Categoria *</label>
                <select
                  id="animal-category"
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as AnimalCategory;
                    setCategory(nextCat);
                    if (!isEditing && nextCat === 'adulto') {
                      setIsPlantel(true);
                    }
                  }}
                >
                  <option value="filhote">Filhote</option>
                  <option value="adulto">Cão Adulto / Plantel</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="animal-sex">Sexo *</label>
                <select id="animal-sex" value={sex} onChange={(e) => setSex(e.target.value as AnimalSex)}>
                  <option value="macho">Macho</option>
                  <option value="femea">Fêmea</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="animal-birth">Data de nascimento *</label>
                <input
                  id="animal-birth"
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />
                {birthDate && (
                  <span className="field-hint">Idade calculada automaticamente: {calculateAgeLabel(birthDate)}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="animal-litter">Ninhada vinculada (opcional)</label>
                <select
                  id="animal-litter"
                  value={litterId}
                  onChange={(e) => {
                    const nextLitterId = e.target.value;
                    setLitterId(nextLitterId);
                    const matched = litters.find((l) => l.id === nextLitterId);
                    if (matched) {
                      if (!birthDate && matched.birth_date) setBirthDate(matched.birth_date);
                      if (!sireAnimalId && matched.sire_animal_id) setSireAnimalId(matched.sire_animal_id);
                      if (!damAnimalId && matched.dam_animal_id) setDamAnimalId(matched.dam_animal_id);
                      if (!sireName && matched.sire_name) setSireName(matched.sire_name);
                      if (!damName && matched.dam_name) setDamName(matched.dam_name);
                    }
                  }}
                >
                  <option value="">Sem vínculo de ninhada</option>
                  {litters.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="animal-avail">Status / Disponibilidade *</label>
                <select
                  id="animal-avail"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AnimalAvailability)}
                >
                  <option value="disponivel">Disponível</option>
                  <option value="reservado">Reservado</option>
                  <option value="vendido">Vendido</option>
                  <option value="indisponivel">Indisponível</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="animal-price">Preço opcional (R$)</label>
                <input
                  id="animal-price"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex: 3500,00"
                  value={priceBrl}
                  onChange={(e) => setPriceBrl(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="animal-desc">Descrição</label>
              <textarea
                id="animal-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva estrutura, temperamento e informações reais do animal…"
              />
            </div>

            <div className="field">
              <label htmlFor="animal-lineage">Informações de Linhagem (opcional)</label>
              <textarea
                id="animal-lineage"
                value={lineageInfo}
                onChange={(e) => setLineageInfo(e.target.value)}
                placeholder="Informe pai, mãe e linhagem apenas quando confirmados."
              />
            </div>

            <div className="field">
              <label htmlFor="animal-video">Link de vídeo externo opcional (HTTPS)</label>
              <input
                id="animal-video"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="animal-color">Pelagem / Cor (opcional)</label>
                <input
                  id="animal-color"
                  type="text"
                  placeholder="Ex: Blue Nose, Black, Merle, Lilac"
                  value={colorCoat}
                  onChange={(e) => setColorCoat(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="animal-weight">Peso documentado (opcional)</label>
                <input
                  id="animal-weight"
                  type="text"
                  placeholder="Ex: 48 kg"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="animal-bloodline-tag">Etiqueta de raça/linhagem</label>
                <input
                  id="animal-bloodline-tag"
                  type="text"
                  placeholder="Ex: Pit Monster"
                  value={bloodlineTag}
                  onChange={(e) => setBloodlineTag(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid">
              <label className="checkbox-row">
                <input type="checkbox" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} />
                <span>Exibir preço publicamente no anúncio</span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                <span>Publicar no catálogo público</span>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                <span>Destacar na página inicial</span>
              </label>
              {category === 'adulto' && (
                <label className="checkbox-row">
                  <input type="checkbox" checked={isPlantel} onChange={(e) => setIsPlantel(e.target.checked)} />
                  <span>Exibir em <strong>Nosso Plantel</strong> ({sex === 'macho' ? 'Padreador' : 'Matriz'})</span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Parentesco Visual (Pai x Mãe com fotos) */}
        <div className="card">
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
              Parentesco (Pai × Mãe com Imagens)
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Selecione o Padreador (Pai) e a Matriz (Mãe) cadastrados no Plantel para exibir automaticamente as
              fotografias dos pais no card e na página individual do filhote.
            </p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="animal-sire-id">Pai / Padreador cadastrado no Plantel</label>
                <select
                  id="animal-sire-id"
                  value={sireAnimalId}
                  onChange={(e) => setSireAnimalId(e.target.value)}
                >
                  <option value="">Nenhum selecionado</option>
                  {adultPool
                    .filter((a) => a.sex === 'macho')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="animal-dam-id">Mãe / Matriz cadastrada no Plantel</label>
                <select
                  id="animal-dam-id"
                  value={damAnimalId}
                  onChange={(e) => setDamAnimalId(e.target.value)}
                >
                  <option value="">Nenhuma selecionada</option>
                  {adultPool
                    .filter((a) => a.sex === 'femea')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="animal-sire-name">Ou nome do Pai (se não estiver cadastrado)</label>
                <input
                  id="animal-sire-name"
                  type="text"
                  placeholder="Opcional"
                  value={sireName}
                  onChange={(e) => setSireName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="animal-dam-name">Ou nome da Mãe (se não estiver cadastrada)</label>
                <input
                  id="animal-dam-name"
                  type="text"
                  placeholder="Opcional"
                  value={damName}
                  onChange={(e) => setDamName(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Documentação e Saúde (Somente informações confirmadas) */}
        <div className="card">
          <div className="card__body form-stack">
            <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
              Pedigree, Vacinação e Informações Veterinárias (Somente Confirmadas)
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Preencha apenas informações oficialmente documentadas e confirmadas.
            </p>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={pedigreeDocumented}
                onChange={(e) => setPedigreeDocumented(e.target.checked)}
              />
              <span>Pedigree documentado</span>
            </label>
            {pedigreeDocumented && (
              <div className="field">
                <label htmlFor="animal-pedigree">Detalhes do pedigree</label>
                <textarea
                  id="animal-pedigree"
                  value={pedigreeInfo}
                  onChange={(e) => setPedigreeInfo(e.target.value)}
                />
              </div>
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={vaccinationConfirmed}
                onChange={(e) => setVaccinationConfirmed(e.target.checked)}
              />
              <span>Vacinação confirmada</span>
            </label>
            {vaccinationConfirmed && (
              <div className="field">
                <label htmlFor="animal-vacc">Informações de vacinação confirmadas</label>
                <textarea
                  id="animal-vacc"
                  value={vaccinationInfo}
                  onChange={(e) => setVaccinationInfo(e.target.value)}
                />
              </div>
            )}

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={veterinaryConfirmed}
                onChange={(e) => setVeterinaryConfirmed(e.target.checked)}
              />
              <span>Informações veterinárias confirmadas</span>
            </label>
            {veterinaryConfirmed && (
              <div className="field">
                <label htmlFor="animal-vet">Detalhes veterinários documentados</label>
                <textarea
                  id="animal-vet"
                  value={veterinaryInfo}
                  onChange={(e) => setVeterinaryInfo(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Upload Múltiplo de Fotografias e Vídeos */}
        <div className="card">
          <div className="card__body form-stack">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                  Fotografias e Vídeos (Supabase Storage)
                </h2>
                <p className="text-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.84rem' }}>
                  JPG, PNG, WebP (comprimidas automaticamente) ou MP4/WebM. Validação real de assinatura binária.
                </p>
              </div>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} aria-hidden="true" />
                {uploading ? 'Enviando…' : 'Selecionar da Galeria / Arquivos'}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  onChange={(e) => void handleSelectFiles(e)}
                  style={{ display: 'none' }}
                  disabled={uploading}
                />
              </label>
            </div>

            {/* Mídias já enviadas (modo edição) */}
            {existingMedia.length > 0 && (
              <div className="grid-cards">
                {existingMedia.map((m, idx) => (
                  <div key={m.id} className="card" style={{ background: '#0e0f12' }}>
                    <div className="animal-card__media">
                      {m.media_type === 'video' ? (
                        <video src={m.public_url} controls style={{ width: '100%', height: '100%' }} />
                      ) : (
                        <img src={m.public_url} alt={m.alt_text || 'Pré-visualização'} />
                      )}
                      {m.is_primary && (
                        <div className="animal-card__badges">
                          <span className="badge badge--blue">Principal</span>
                        </div>
                      )}
                    </div>
                    <div className="card__body" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleSetPrimaryExisting(m.id)}
                        disabled={m.is_primary}
                        title="Definir como principal"
                      >
                        <Star size={13} /> Principal
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleMoveExisting(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Mover para cima"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleMoveExisting(idx, 1)}
                        disabled={idx === existingMedia.length - 1}
                        aria-label="Mover para baixo"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }} title="Substituir foto">
                        <RefreshCw size={13} />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleReplaceExisting(m, e)}
                          style={{ display: 'none' }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setMediaToDelete(m)}
                        aria-label="Remover mídia"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Arquivos pendentes (modo cadastro) */}
            {!isEditing && pendingFiles.length > 0 && (
              <div className="grid-cards">
                {pendingFiles.map((p, idx) => (
                  <div key={p.id} className="card" style={{ background: '#0e0f12' }}>
                    <div className="animal-card__media">
                      <img src={p.previewUrl} alt={`Prévia ${idx + 1}`} />
                      {p.isPrimary && (
                        <div className="animal-card__badges">
                          <span className="badge badge--blue">Principal</span>
                        </div>
                      )}
                    </div>
                    <div className="card__body" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPrimaryPending(p.id)}
                        disabled={p.isPrimary}
                      >
                        <Star size={13} /> Principal
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => movePending(idx, -1)}
                        disabled={idx === 0}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => movePending(idx, 1)}
                        disabled={idx === pendingFiles.length - 1}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => removePending(p.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <Link to="/admin/animais" className="btn btn-secondary">
            Cancelar
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
            <Save size={16} aria-hidden="true" />
            {saving ? 'Salvando no Supabase…' : isEditing ? 'Salvar alterações' : 'Salvar cadastro'}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(mediaToDelete)}
        title="Remover fotografia?"
        description="O arquivo será removido do anúncio e excluído com segurança do Supabase Storage."
        confirmLabel="Remover fotografia"
        onConfirm={() => void confirmRemoveExistingMedia()}
        onCancel={() => setMediaToDelete(null)}
      />
    </div>
  );
}
