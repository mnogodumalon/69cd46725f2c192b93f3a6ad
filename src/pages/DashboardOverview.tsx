import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAuftraege, enrichRechnungen } from '@/lib/enrich';
import type { EnrichedAuftraege, EnrichedRechnungen } from '@/types/enriched';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AuftraegeDialog } from '@/components/dialogs/AuftraegeDialog';
import { RechnungenDialog } from '@/components/dialogs/RechnungenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash,
  IconUsers, IconFileInvoice, IconClipboardList, IconCurrencyEuro,
  IconInbox, IconChevronRight, IconClipboardPlus, IconReceiptRefund,
} from '@tabler/icons-react';

const APPGROUP_ID = '69cd46725f2c192b93f3a6ad';
const REPAIR_ENDPOINT = '/claude/build/repair';

const KANBAN_COLUMNS = [
  { key: 'angelegt', label: 'Angelegt', topColor: '#3b82f6', badgeClass: 'bg-blue-50 text-blue-700' },
  { key: 'in_arbeit', label: 'In Arbeit', topColor: '#f59e0b', badgeClass: 'bg-amber-50 text-amber-700' },
  { key: 'abgeschlossen', label: 'Abgeschlossen', topColor: '#10b981', badgeClass: 'bg-emerald-50 text-emerald-700' },
  { key: 'abgerechnet', label: 'Abgerechnet', topColor: '#8b5cf6', badgeClass: 'bg-purple-50 text-purple-700' },
];

const RECHNUNG_STATUS_CLASS: Record<string, string> = {
  entwurf: 'bg-gray-100 text-gray-600',
  versendet: 'bg-blue-100 text-blue-700',
  bezahlt: 'bg-emerald-100 text-emerald-700',
  storniert: 'bg-red-100 text-red-600',
};

export default function DashboardOverview() {
  const {
    kunden, pumpenAnlagen, auftraege, rechnungen,
    kundenMap, pumpenAnlagenMap, auftraegeMap,
    loading, error, fetchAll,
  } = useDashboardData();

  // All hooks before early returns
  const [auftragDialogOpen, setAuftragDialogOpen] = useState(false);
  const [editAuftrag, setEditAuftrag] = useState<EnrichedAuftraege | null>(null);
  const [deleteAuftrag, setDeleteAuftrag] = useState<EnrichedAuftraege | null>(null);
  const [newAuftragStatus, setNewAuftragStatus] = useState<string | null>(null);
  const [rechnungDialogOpen, setRechnungDialogOpen] = useState(false);
  const [editRechnung, setEditRechnung] = useState<EnrichedRechnungen | null>(null);
  const [deleteRechnung, setDeleteRechnung] = useState<EnrichedRechnungen | null>(null);

  const enrichedAuftraege = useMemo(
    () => enrichAuftraege(auftraege, { kundenMap, pumpenAnlagenMap }),
    [auftraege, kundenMap, pumpenAnlagenMap]
  );
  const enrichedRechnungen = useMemo(
    () => enrichRechnungen(rechnungen, { kundenMap, auftraegeMap }),
    [rechnungen, kundenMap, auftraegeMap]
  );

  const offeneAuftraege = useMemo(
    () => enrichedAuftraege.filter(a => ['angelegt', 'in_arbeit'].includes(a.fields.auftrag_status?.key ?? '')).length,
    [enrichedAuftraege]
  );
  const offeneRechnungen = useMemo(
    () => enrichedRechnungen.filter(r => ['entwurf', 'versendet'].includes(r.fields.rechnung_status?.key ?? '')),
    [enrichedRechnungen]
  );
  const umsatzBezahlt = useMemo(
    () => enrichedRechnungen
      .filter(r => r.fields.rechnung_status?.key === 'bezahlt')
      .reduce((sum, r) => sum + (r.fields.summe_brutto ?? 0), 0),
    [enrichedRechnungen]
  );
  const newAuftragDefaults = useMemo(() => {
    if (!newAuftragStatus) return undefined;
    const opt = LOOKUP_OPTIONS['auftraege']?.auftrag_status?.find(o => o.key === newAuftragStatus);
    return opt ? { auftrag_status: opt } : undefined;
  }, [newAuftragStatus]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const openCreateAuftrag = (statusKey: string) => {
    setNewAuftragStatus(statusKey);
    setEditAuftrag(null);
    setAuftragDialogOpen(true);
  };

  const openEditAuftrag = (a: EnrichedAuftraege) => {
    setEditAuftrag(a);
    setNewAuftragStatus(null);
    setAuftragDialogOpen(true);
  };

  const openEditRechnung = (r: EnrichedRechnungen) => {
    setEditRechnung(r);
    setRechnungDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Workflow Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a href="#/intents/auftrag-erfassen" className="flex items-center gap-4 bg-card border border-border border-l-4 border-l-primary rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow group">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <IconClipboardPlus size={20} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-foreground">Reparaturauftrag erfassen</p>
            <p className="text-xs text-muted-foreground mt-0.5">Kunde → Pumpe → Auftrag anlegen</p>
          </div>
          <IconChevronRight size={18} className="text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
        </a>
        <a href="#/intents/leistungsabrechnung" className="flex items-center gap-4 bg-card border border-border border-l-4 border-l-primary rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow group">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <IconReceiptRefund size={20} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-foreground">Leistungen abrechnen</p>
            <p className="text-xs text-muted-foreground mt-0.5">Auftrag → Leistungen → Rechnung erstellen</p>
          </div>
          <IconChevronRight size={18} className="text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
        </a>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Offene Aufträge"
          value={String(offeneAuftraege)}
          description="Angelegt + In Arbeit"
          icon={<IconClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kunden"
          value={String(kunden.length)}
          description="Gesamt"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offene Rechnungen"
          value={String(offeneRechnungen.length)}
          description="Entwurf + Versendet"
          icon={<IconFileInvoice size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Umsatz bezahlt"
          value={formatCurrency(umsatzBezahlt)}
          description="Brutto gesamt"
          icon={<IconCurrencyEuro size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Kanban Board */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Auftragsübersicht</h2>
          <Button size="sm" onClick={() => openCreateAuftrag('angelegt')}>
            <IconPlus size={16} className="mr-1 shrink-0" />
            Neuer Auftrag
          </Button>
        </div>
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div className="flex gap-3 min-w-max">
            {KANBAN_COLUMNS.map(col => {
              const cards = enrichedAuftraege.filter(a => a.fields.auftrag_status?.key === col.key);
              return (
                <div key={col.key} className="w-72 flex flex-col rounded-xl border border-border bg-muted/20 overflow-hidden">
                  <div style={{ height: 4, backgroundColor: col.topColor }} />
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${col.badgeClass}`}>
                        {col.label}
                      </span>
                      <span className="text-xs text-muted-foreground font-semibold">{cards.length}</span>
                    </div>
                    <button
                      onClick={() => openCreateAuftrag(col.key)}
                      className="p-1 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground shrink-0"
                    >
                      <IconPlus size={15} />
                    </button>
                  </div>
                  <div className="flex-1 px-3 pb-3 space-y-2" style={{ minHeight: 120 }}>
                    {cards.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                        <IconInbox size={24} stroke={1.5} />
                        <span className="text-xs mt-1">Keine Aufträge</span>
                      </div>
                    )}
                    {cards.map(a => (
                      <div key={a.record_id} className="bg-card rounded-lg border border-border p-3 shadow-sm">
                        <div className="flex items-start justify-between gap-1.5 mb-1">
                          <p className="font-semibold text-sm truncate min-w-0">{a.auftrag_kundeName || '—'}</p>
                          <div className="flex gap-0.5 shrink-0">
                            <button
                              onClick={() => openEditAuftrag(a)}
                              className="p-1 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            >
                              <IconPencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteAuftrag(a)}
                              className="p-1 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            >
                              <IconTrash size={13} />
                            </button>
                          </div>
                        </div>
                        {a.auftrag_pumpeName && (
                          <p className="text-xs text-muted-foreground truncate">{a.auftrag_pumpeName}</p>
                        )}
                        {a.fields.fehlerbeschreibung && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{a.fields.fehlerbeschreibung}</p>
                        )}
                        {a.fields.auftragsdatum && (
                          <p className="text-xs text-muted-foreground mt-1.5 font-medium">{formatDate(a.fields.auftragsdatum)}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Open Invoices */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Offene Rechnungen</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => { setEditRechnung(null); setRechnungDialogOpen(true); }}
          >
            <IconPlus size={16} className="mr-1 shrink-0" />
            Neue Rechnung
          </Button>
        </div>
        {offeneRechnungen.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 rounded-xl border border-border bg-muted/10 text-muted-foreground gap-2">
            <IconFileInvoice size={36} stroke={1.5} />
            <p className="text-sm">Keine offenen Rechnungen</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b border-border">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Nr.</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Kunde</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide hidden sm:table-cell">Fällig am</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Betrag</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">Status</th>
                    <th className="px-4 py-3 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {offeneRechnungen.map(r => (
                    <tr key={r.record_id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {r.fields.rechnungsnummer || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium">{r.rechnung_kundeName || '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell whitespace-nowrap">
                        {r.fields.zahlungsziel_datum ? formatDate(r.fields.zahlungsziel_datum) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className="font-semibold">
                          {r.fields.summe_brutto != null ? formatCurrency(r.fields.summe_brutto) : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {r.fields.rechnung_status && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${RECHNUNG_STATUS_CLASS[r.fields.rechnung_status.key] ?? 'bg-gray-100 text-gray-600'}`}>
                            {r.fields.rechnung_status.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1 justify-end">
                          <button
                            onClick={() => openEditRechnung(r)}
                            className="p-1 rounded hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                          >
                            <IconPencil size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteRechnung(r)}
                            className="p-1 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <AuftraegeDialog
        open={auftragDialogOpen}
        onClose={() => setAuftragDialogOpen(false)}
        onSubmit={async (fields) => {
          if (editAuftrag) {
            await LivingAppsService.updateAuftraegeEntry(editAuftrag.record_id, fields);
          } else {
            await LivingAppsService.createAuftraegeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editAuftrag ? editAuftrag.fields : newAuftragDefaults as any}
        kundenList={kunden}
        pumpenAnlagenList={pumpenAnlagen}
        enablePhotoScan={AI_PHOTO_SCAN['Auftraege']}
      />

      <RechnungenDialog
        open={rechnungDialogOpen}
        onClose={() => setRechnungDialogOpen(false)}
        onSubmit={async (fields) => {
          if (editRechnung) {
            await LivingAppsService.updateRechnungenEntry(editRechnung.record_id, fields);
          } else {
            await LivingAppsService.createRechnungenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRechnung?.fields}
        kundenList={kunden}
        auftraegeList={auftraege}
        enablePhotoScan={AI_PHOTO_SCAN['Rechnungen']}
      />

      <ConfirmDialog
        open={!!deleteAuftrag}
        title="Auftrag löschen"
        description={`Auftrag für "${deleteAuftrag?.auftrag_kundeName ?? '—'}" wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteAuftrag) return;
          await LivingAppsService.deleteAuftraegeEntry(deleteAuftrag.record_id);
          setDeleteAuftrag(null);
          fetchAll();
        }}
        onClose={() => setDeleteAuftrag(null)}
      />

      <ConfirmDialog
        open={!!deleteRechnung}
        title="Rechnung löschen"
        description={`Rechnung "${deleteRechnung?.fields.rechnungsnummer ?? ''}" wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteRechnung) return;
          await LivingAppsService.deleteRechnungenEntry(deleteRechnung.record_id);
          setDeleteRechnung(null);
          fetchAll();
        }}
        onClose={() => setDeleteRechnung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
