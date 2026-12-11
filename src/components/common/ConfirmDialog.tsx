import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar exclusão',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="modal-panel" style={{ maxWidth: '460px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#fca5a5' }}>
          <AlertTriangle size={22} aria-hidden="true" />
          <h2 id="confirm-title" className="font-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
            {title}
          </h2>
        </div>
        <p className="text-muted" style={{ marginTop: '0.75rem' }}>
          {description}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.35rem' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} disabled={loading}>
            Cancelar
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={onConfirm} disabled={loading}>
            {loading ? 'Processando…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
