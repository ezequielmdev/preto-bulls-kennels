import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { RotateCcw, Save, Upload } from 'lucide-react';
import { BRAND_CONSTANTS } from '@/config/env';
import { useSite } from '@/contexts/SiteContext';
import { useSeo } from '@/hooks/useSeo';
import {
  deletePublicMediaPaths,
  updateSiteSettings,
  uploadPublicMediaFile,
} from '@/services/adminApi';

export function AdminContentSettingsPage({ mode }: { mode: 'content' | 'settings' }) {
  const { settings, refreshSettings } = useSite();
  const [brandName, setBrandName] = useState(settings.brand_name);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [locationLabel, setLocationLabel] = useState(settings.location_label);
  const [instagramHandle, setInstagramHandle] = useState(settings.instagram_handle);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsapp_number);
  const [aboutTitle, setAboutTitle] = useState(settings.about_title);
  const [aboutText, setAboutText] = useState(settings.about_text);
  const [seoDescription, setSeoDescription] = useState(settings.seo_description);
  const [canonicalUrl, setCanonicalUrl] = useState(settings.canonical_url ?? '');
  const [logoUrl, setLogoUrl] = useState(settings.logo_url);
  const [logoPath, setLogoPath] = useState(settings.logo_storage_path);
  const [heroUrl, setHeroUrl] = useState(settings.hero_image_url);
  const [heroPath, setHeroPath] = useState(settings.hero_image_storage_path);

  // Campos editáveis do controlador LGPD
  const [controllerName, setControllerName] = useState(settings.lgpd_controller_name ?? '');
  const [controllerDoc, setControllerDoc] = useState(settings.lgpd_controller_document ?? '');
  const [controllerAddress, setControllerAddress] = useState(settings.lgpd_controller_address ?? '');
  const [dpoName, setDpoName] = useState(settings.lgpd_dpo_name ?? '');
  const [dpoEmail, setDpoEmail] = useState(settings.lgpd_dpo_email ?? '');
  const [retentionContactDays, setRetentionContactDays] = useState(settings.lgpd_retention_contact_days);
  const [retentionAuditDays, setRetentionAuditDays] = useState(settings.lgpd_retention_audit_days);

  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logo' | 'hero' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useSeo({
    title: mode === 'content' ? 'Conteúdo Institucional' : 'Configurações Gerais',
    noIndex: true,
  });

  useEffect(() => {
    setBrandName(settings.brand_name);
    setSubtitle(settings.subtitle);
    setLocationLabel(settings.location_label);
    setInstagramHandle(settings.instagram_handle);
    setWhatsappNumber(settings.whatsapp_number);
    setAboutTitle(settings.about_title);
    setAboutText(settings.about_text);
    setSeoDescription(settings.seo_description);
    setCanonicalUrl(settings.canonical_url ?? '');
    setLogoUrl(settings.logo_url);
    setLogoPath(settings.logo_storage_path);
    setHeroUrl(settings.hero_image_url);
    setHeroPath(settings.hero_image_storage_path);
    setControllerName(settings.lgpd_controller_name ?? '');
    setControllerDoc(settings.lgpd_controller_document ?? '');
    setControllerAddress(settings.lgpd_controller_address ?? '');
    setDpoName(settings.lgpd_dpo_name ?? '');
    setDpoEmail(settings.lgpd_dpo_email ?? '');
    setRetentionContactDays(settings.lgpd_retention_contact_days);
    setRetentionAuditDays(settings.lgpd_retention_audit_days);
  }, [settings]);

  async function handleAssetUpload(kind: 'logo' | 'hero', e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingField(kind);
    setFeedback(null);
    try {
      const uploaded = await uploadPublicMediaFile(file, 'brand', false);
      const oldPath = kind === 'logo' ? logoPath : heroPath;
      if (kind === 'logo') {
        setLogoUrl(uploaded.publicUrl);
        setLogoPath(uploaded.storagePath);
      } else {
        setHeroUrl(uploaded.publicUrl);
        setHeroPath(uploaded.storagePath);
      }
      if (oldPath) {
        await deletePublicMediaPaths([oldPath]);
      }
      setFeedback({ type: 'success', text: 'Imagem enviada! Clique em "Salvar alterações" para aplicar no site.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Erro no upload.' });
    } finally {
      setUploadingField(null);
    }
  }

  async function handleRestoreDefault(kind: 'logo' | 'hero') {
    setFeedback(null);
    const oldPath = kind === 'logo' ? logoPath : heroPath;
    if (kind === 'logo') {
      setLogoUrl(null);
      setLogoPath(null);
    } else {
      setHeroUrl(null);
      setHeroPath(null);
    }
    if (oldPath) {
      await deletePublicMediaPaths([oldPath]).catch(() => {});
    }
    setFeedback({
      type: 'success',
      text: 'Imagem padrão restaurada! Clique em "Salvar alterações" para aplicar no site.',
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateSiteSettings({
        brand_name: brandName.trim(),
        subtitle: subtitle.trim(),
        location_label: locationLabel.trim(),
        instagram_handle: instagramHandle.trim(),
        whatsapp_number: whatsappNumber.replace(/\D/g, ''),
        about_title: aboutTitle.trim(),
        about_text: aboutText.trim(),
        seo_description: seoDescription.trim(),
        canonical_url: canonicalUrl.trim() || null,
        logo_url: logoUrl,
        logo_storage_path: logoPath,
        hero_image_url: heroUrl,
        hero_image_storage_path: heroPath,
        lgpd_controller_name: controllerName.trim() || null,
        lgpd_controller_document: controllerDoc.trim() || null,
        lgpd_controller_address: controllerAddress.trim() || null,
        lgpd_dpo_name: dpoName.trim() || null,
        lgpd_dpo_email: dpoEmail.trim() || null,
        lgpd_retention_contact_days: Number(retentionContactDays),
        lgpd_retention_audit_days: Number(retentionAuditDays),
      });
      await refreshSettings();
      setFeedback({ type: 'success', text: 'Alterações salvas e publicadas automaticamente no site!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : 'Erro ao salvar configurações.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form-stack" style={{ maxWidth: '900px' }}>
      <h1 className="font-heading" style={{ margin: 0, fontSize: '1.55rem' }}>
        {mode === 'content' ? 'Conteúdo Institucional & Identidade Visual' : 'Configurações Gerais, SEO & LGPD'}
      </h1>

      {feedback && (
        <div className={`alert alert--${feedback.type === 'success' ? 'success' : 'error'}`}>{feedback.text}</div>
      )}

      <form onSubmit={handleSubmit} className="form-stack">
        {mode === 'content' ? (
          <>
            <div className="card">
              <div className="card__body form-stack">
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                  Logotipo Oficial e Banner Principal (Pit Monster)
                </h2>
                <div className="form-grid">
                  <div className="alert">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong>Logotipo da Marca</strong>
                      <span className="badge badge--neutral">{logoUrl ? 'Personalizado' : 'Padrão Oficial'}</span>
                    </div>
                    <img
                      src={logoUrl || BRAND_CONSTANTS.defaultLogoPath}
                      alt="Logotipo atual"
                      style={{ width: 92, height: 92, objectFit: 'contain', margin: '0.75rem 0' }}
                    />
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={14} /> {uploadingField === 'logo' ? 'Enviando…' : 'Trocar logotipo'}
                        <input
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          onChange={(e) => void handleAssetUpload('logo', e)}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {logoUrl && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void handleRestoreDefault('logo')}
                        >
                          <RotateCcw size={13} /> Restaurar padrão
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="alert">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong>Fotografia Principal do Banner (Hero)</strong>
                      <span className="badge badge--neutral">{heroUrl ? 'Personalizado' : 'Padrão Pit Monster'}</span>
                    </div>
                    <img
                      src={heroUrl || BRAND_CONSTANTS.defaultHeroImagePath}
                      alt="Banner atual"
                      style={{ width: '100%', height: 92, objectFit: 'cover', borderRadius: 6, margin: '0.75rem 0' }}
                    />
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={14} /> {uploadingField === 'hero' ? 'Enviando…' : 'Trocar foto do topo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleAssetUpload('hero', e)}
                          style={{ display: 'none' }}
                        />
                      </label>
                      {heroUrl && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void handleRestoreDefault('hero')}
                        >
                          <RotateCcw size={13} /> Restaurar padrão
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card__body form-stack">
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                  Textos da Página Inicial
                </h2>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="set-brand">Nome da marca</label>
                    <input id="set-brand" type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="set-loc">Localização</label>
                    <input id="set-loc" type="text" value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="set-sub">Subtítulo do Banner</label>
                  <input id="set-sub" type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="set-about-title">Título da seção Sobre o Canil</label>
                  <input id="set-about-title" type="text" value={aboutTitle} onChange={(e) => setAboutTitle(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="set-about-text">Texto de apresentação do canil</label>
                  <textarea id="set-about-text" value={aboutText} onChange={(e) => setAboutText(e.target.value)} />
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="card">
              <div className="card__body form-stack">
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                  Canais, Domínio e SEO
                </h2>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="cfg-wa">WhatsApp (apenas números com DDI 55)</label>
                    <input id="cfg-wa" type="text" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="cfg-ig">Instagram</label>
                    <input id="cfg-ig" type="text" value={instagramHandle} onChange={(e) => setInstagramHandle(e.target.value)} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="cfg-canonical">Domínio próprio / URL canônica</label>
                  <input
                    id="cfg-canonical"
                    type="url"
                    placeholder="https://pretobullskennels.com"
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cfg-seo">Meta Description padrão (SEO)</label>
                  <textarea id="cfg-seo" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card__body form-stack">
                <h2 className="font-heading" style={{ margin: 0, fontSize: '1.05rem' }}>
                  Dados Reais do Controlador LGPD (Política de Privacidade)
                </h2>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                  Preencha com os dados verdadeiros do responsável pelo negócio. Estes campos alimentam
                  automaticamente a página <code>/politica-de-privacidade</code>.
                </p>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="lgpd-ctrl-name">Controlador (Nome ou Razão Social)</label>
                    <input id="lgpd-ctrl-name" type="text" value={controllerName} onChange={(e) => setControllerName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="lgpd-ctrl-doc">CNPJ ou CPF do responsável (se aplicável)</label>
                    <input id="lgpd-ctrl-doc" type="text" value={controllerDoc} onChange={(e) => setControllerDoc(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="lgpd-dpo-name">Encarregado / Responsável LGPD (DPO)</label>
                    <input id="lgpd-dpo-name" type="text" value={dpoName} onChange={(e) => setDpoName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="lgpd-dpo-email">E-mail de privacidade (DPO)</label>
                    <input id="lgpd-dpo-email" type="email" value={dpoEmail} onChange={(e) => setDpoEmail(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="lgpd-ret-contact">Retenção de contatos e reservas (dias)</label>
                    <input
                      id="lgpd-ret-contact"
                      type="number"
                      min={30}
                      max={3650}
                      value={retentionContactDays}
                      onChange={(e) => setRetentionContactDays(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="lgpd-ret-audit">Retenção de logs de auditoria (dias)</label>
                    <input
                      id="lgpd-ret-audit"
                      type="number"
                      min={180}
                      max={3650}
                      value={retentionAuditDays}
                      onChange={(e) => setRetentionAuditDays(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="lgpd-ctrl-addr">Endereço comercial / Cidade</label>
                  <input id="lgpd-ctrl-addr" type="text" value={controllerAddress} onChange={(e) => setControllerAddress(e.target.value)} />
                </div>
              </div>
            </div>
          </>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Salvando…' : 'Salvar alterações'}
          </button>
        </div>
      </form>
    </div>
  );
}
