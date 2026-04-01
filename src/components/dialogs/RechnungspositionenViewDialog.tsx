import type { Rechnungspositionen, Rechnungen, Leistungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface RechnungspositionenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Rechnungspositionen | null;
  onEdit: (record: Rechnungspositionen) => void;
  rechnungenList: Rechnungen[];
  leistungenList: Leistungen[];
}

export function RechnungspositionenViewDialog({ open, onClose, record, onEdit, rechnungenList, leistungenList }: RechnungspositionenViewDialogProps) {
  function getRechnungenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return rechnungenList.find(r => r.record_id === id)?.fields.rechnungsnummer ?? '—';
  }

  function getLeistungenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return leistungenList.find(r => r.record_id === id)?.fields.monteur ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Rechnungspositionen anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Rechnung</Label>
            <p className="text-sm">{getRechnungenDisplayName(record.fields.pos_rechnung)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ursprung Leistung</Label>
            <p className="text-sm">{getLeistungenDisplayName(record.fields.ursprung_leistung)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Positionsnummer</Label>
            <p className="text-sm">{record.fields.positionsnummer ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.pos_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Menge</Label>
            <p className="text-sm">{record.fields.pos_menge ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Einheit</Label>
            <Badge variant="secondary">{record.fields.pos_einheit?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Einzelpreis Netto (€)</Label>
            <p className="text-sm">{record.fields.pos_einzelpreis_netto ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Steuer-Satz (%)</Label>
            <Badge variant="secondary">{record.fields.pos_steuersatz?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zeilensumme Netto (€)</Label>
            <p className="text-sm">{record.fields.pos_zeilensumme_netto ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zeilensumme Umsatzsteuer (€)</Label>
            <p className="text-sm">{record.fields.pos_zeilensumme_ust ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zeilensumme Brutto (€)</Label>
            <p className="text-sm">{record.fields.pos_zeilensumme_brutto ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}