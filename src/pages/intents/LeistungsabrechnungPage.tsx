import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Kunden, Auftraege, Leistungen } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useDashboardData } from '@/hooks/useDashboardData';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { AuftraegeDialog } from '@/components/dialogs/AuftraegeDialog';
import { LeistungenDialog } from '@/components/dialogs/LeistungenDialog';
import { RechnungenDialog } from '@/components/dialogs/RechnungenDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  IconTool,
  IconArrowRight,
  IconArrowLeft,
  IconPlus,
  IconTrash,
  IconCheck,
  IconFileInvoice,
  IconRefresh,
} from '@tabler/icons-react';

// ---------- helpers ----------

function calcTotals(leistungen: Leistungen[]) {
  let netto = 0;
  let ust = 0;
  for (const l of leistungen) {
    const z = l.fields.zeilensumme_netto ?? 0;
    netto += z;
    const key = l.fields.steuersatz?.key ?? '';
    if (key === 'steuersatz_19') ust += z * 0.19;
    else if (key === 'steuersatz_7') ust += z * 0.07;
  }
  return { netto, ust, brutto: netto + ust };
}

const STATUS_FILTER_OPTIONS = [
  { key: 'alle', label: 'Alle' },
  { key: 'angelegt', label: 'Angelegt' },
  { key: 'in_arbeit', label: 'In Arbeit' },
  { key: 'abgeschlossen', label: 'Abgeschlossen' },
];

// ---------- component ----------

export default function LeistungsabrechnungPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const { kunden, pumpenAnlagen, auftraege, leistungen, fetchAll, loading, error } =
    useDashboardData();

  // --- wizard state ---
  const initialStep = parseInt(searchParams.get('step') ?? '1', 10);
  const [currentStep, setCurrentStep] = useState<number>(
    isNaN(initialStep) || initialStep < 1 || initialStep > 3 ? 1 : initialStep,
  );

  const [selectedAuftragId, setSelectedAuftragId] = useState<string | null>(
    searchParams.get('auftragId') ?? null,
  );
  const [statusFilter, setStatusFilter] = useState<string>('alle');

  // dialog state
  const [auftragDialogOpen, setAuftragDialogOpen] = useState(false);
  const [leistungDialogOpen, setLeistungDialogOpen] = useState(false);
  const [rechnungDialogOpen, setRechnungDialogOpen] = useState(false);

  // step-3 state
  const [creatingRechnung, setCreatingRechnung] = useState(false);
  const [createProgress, setCreateProgress] = useState<string | null>(null);
  const [createdRechnungId, setCreatedRechnungId] = useState<string | null>(null);
  const [createdRechnungsnummer, setCreatedRechnungsnummer] = useState<string | null>(null);

  // --- sync step to URL ---
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    params.set('step', String(currentStep));
    if (selectedAuftragId) {
      params.set('auftragId', selectedAuftragId);
    } else {
      params.delete('auftragId');
    }
    setSearchParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, selectedAuftragId]);

  // --- deep-link: if auftragId already set, jump to step 2 ---
  useEffect(() => {
    const auftragId = searchParams.get('auftragId');
    if (auftragId && currentStep === 1) {
      setSelectedAuftragId(auftragId);
      setCurrentStep(2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- derived data ---

  const kundenMap = useMemo(() => {
    const m = new Map<string, Kunden>();
    kunden.forEach(k => m.set(k.record_id, k));
    return m;
  }, [kunden]);

  const pumpenMap = useMemo(() => {
    const m = new Map<string, { bezeichnung?: string }>();
    pumpenAnlagen.forEach(p => m.set(p.record_id, p.fields));
    return m;
  }, [pumpenAnlagen]);

  const sortedAuftraege = useMemo(() => {
    const ORDER: Record<string, number> = { abgeschlossen: 0, in_arbeit: 1, angelegt: 2, abgerechnet: 3 };
    return [...auftraege].sort((a, b) => {
      const oa = ORDER[a.fields.auftrag_status?.key ?? ''] ?? 9;
      const ob = ORDER[b.fields.auftrag_status?.key ?? ''] ?? 9;
      return oa - ob;
    });
  }, [auftraege]);

  const filteredAuftraege = useMemo(() => {
    if (statusFilter === 'alle') return sortedAuftraege;
    return sortedAuftraege.filter(a => a.fields.auftrag_status?.key === statusFilter);
  }, [sortedAuftraege, statusFilter]);

  const selectedAuftrag: Auftraege | undefined = useMemo(
    () => auftraege.find(a => a.record_id === selectedAuftragId),
    [auftraege, selectedAuftragId],
  );

  const selectedKundeId = useMemo(() => {
    if (!selectedAuftrag?.fields.auftrag_kunde) return null;
    return extractRecordId(selectedAuftrag.fields.auftrag_kunde);
  }, [selectedAuftrag]);

  const selectedKunde: Kunden | undefined = useMemo(
    () => (selectedKundeId ? kundenMap.get(selectedKundeId) : undefined),
    [selectedKundeId, kundenMap],
  );

  const selectedPumpeName = useMemo(() => {
    if (!selectedAuftrag?.fields.auftrag_pumpe) return '';
    const pumpeId = extractRecordId(selectedAuftrag.fields.auftrag_pumpe);
    if (!pumpeId) return '';
    return pumpenMap.get(pumpeId)?.bezeichnung ?? '';
  }, [selectedAuftrag, pumpenMap]);

  const auftragsLeistungen = useMemo(() => {
    if (!selectedAuftragId) return [];
    return leistungen.filter(l => {
      const url = l.fields.leistung_auftrag ?? '';
      return url.includes(selectedAuftragId);
    });
  }, [leistungen, selectedAuftragId]);

  const totals = useMemo(() => calcTotals(auftragsLeistungen), [auftragsLeistungen]);

  const today = new Date().toISOString().slice(0, 10);

  const zahlungszielStr = useMemo(() => {
    const tage = selectedKunde?.fields.zahlungsziel_tage ?? 14;
    const d = new Date();
    d.setDate(d.getDate() + tage);
    return d.toISOString().slice(0, 10);
  }, [selectedKunde]);

  const kundeName = useMemo(() => {
    if (!selectedKunde) return '–';
    const f = selectedKunde.fields;
    return f.firmenname_kunde ?? (`${f.ansprechpartner_vorname ?? ''} ${f.ansprechpartner_nachname ?? ''}`.trim() || '–');
  }, [selectedKunde]);

  const rechnungDefaults = useMemo(() => {
    if (!selectedAuftragId || !selectedKundeId) return {};
    const statusOpt = LOOKUP_OPTIONS['rechnungen']?.rechnung_status?.find(o => o.key === 'entwurf');
    return {
      rechnung_kunde: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId),
      rechnung_auftrag: createRecordUrl(APP_IDS.AUFTRAEGE, selectedAuftragId),
      rechnungsdatum: today,
      rechnung_status: statusOpt,
      summe_netto: totals.netto,
      summe_ust: totals.ust,
      summe_brutto: totals.brutto,
      zahlungsziel_datum: zahlungszielStr,
    };
  }, [selectedAuftragId, selectedKundeId, today, totals, zahlungszielStr]);

  // --- handlers ---

  function handleSelectAuftrag(id: string) {
    setSelectedAuftragId(id);
    setCurrentStep(2);
  }

  async function handleDeleteLeistung(recordId: string) {
    await LivingAppsService.deleteLeistungenEntry(recordId);
    await fetchAll();
  }

  async function handleCreateRechnung(fields: Record<string, unknown>) {
    setCreatingRechnung(true);
    setCreateProgress('Rechnung wird erstellt...');
    try {
      const result = await LivingAppsService.createRechnungenEntry(fields);
      const newRechnungId = Object.keys(result)[0];
      const newRechnung = Object.values(result)[0] as { fields?: { rechnungsnummer?: string } };
      setCreatedRechnungId(newRechnungId);
      setCreatedRechnungsnummer(newRechnung?.fields?.rechnungsnummer ?? null);

      // create Rechnungspositionen for each Leistung
      for (let i = 0; i < auftragsLeistungen.length; i++) {
        const l = auftragsLeistungen[i];
        setCreateProgress(`Erstelle Position ${i + 1} von ${auftragsLeistungen.length}...`);
        await LivingAppsService.createRechnungspositionenEntry({
          pos_rechnung: createRecordUrl(APP_IDS.RECHNUNGEN, newRechnungId),
          ursprung_leistung: createRecordUrl(APP_IDS.LEISTUNGEN, l.record_id),
          positionsnummer: i + 1,
          pos_beschreibung: l.fields.leistung_beschreibung,
          pos_menge: l.fields.menge,
          pos_einheit: l.fields.einheit?.key,
          pos_einzelpreis_netto: l.fields.einzelpreis_netto,
          pos_steuersatz: l.fields.steuersatz?.key,
          pos_zeilensumme_netto: l.fields.zeilensumme_netto,
        });
      }

      await fetchAll();
      setCreateProgress(null);
      setRechnungDialogOpen(false);
      setCurrentStep(3);
    } catch (err) {
      console.error(err);
      setCreateProgress(null);
    } finally {
      setCreatingRechnung(false);
    }
  }

  function handleReset() {
    setSelectedAuftragId(null);
    setCreatedRechnungId(null);
    setCreatedRechnungsnummer(null);
    setCurrentStep(1);
  }

  // ---------- render ----------

  return (
    <IntentWizardShell
      title="Leistungsabrechnung"
      subtitle="Reparaturauftrag abrechnen – Schritt für Schritt"
      steps={[
        { label: 'Auftrag' },
        { label: 'Leistungen' },
        { label: 'Rechnung' },
      ]}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ===== STEP 1: Auftrag auswählen ===== */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Auftrag auswählen</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Wähle den abzurechnenden Reparaturauftrag aus.
            </p>
          </div>

          {/* Status filter tabs */}
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_FILTER_OPTIONS.map(opt => (
              <button
                key={opt.key}
                onClick={() => setStatusFilter(opt.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === opt.key
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <EntitySelectStep
            items={filteredAuftraege.map(a => {
              const kundeId = a.fields.auftrag_kunde ? extractRecordId(a.fields.auftrag_kunde) : null;
              const kunde = kundeId ? kundenMap.get(kundeId) : undefined;
              const kundeLabel = kunde
                ? kunde.fields.firmenname_kunde ??
                  `${kunde.fields.ansprechpartner_vorname ?? ''} ${kunde.fields.ansprechpartner_nachname ?? ''}`.trim()
                : '–';
              const pumpeId = a.fields.auftrag_pumpe ? extractRecordId(a.fields.auftrag_pumpe) : null;
              const pumpeLabel = pumpeId ? (pumpenMap.get(pumpeId)?.bezeichnung ?? '') : '';
              return {
                id: a.record_id,
                title: kundeLabel,
                subtitle: [pumpeLabel, a.fields.auftragsdatum ? formatDate(a.fields.auftragsdatum) : '']
                  .filter(Boolean)
                  .join(' · '),
                status: a.fields.auftrag_status
                  ? { key: a.fields.auftrag_status.key, label: a.fields.auftrag_status.label }
                  : undefined,
                icon: <IconTool size={20} className="text-primary" />,
              };
            })}
            onSelect={handleSelectAuftrag}
            searchPlaceholder="Auftrag suchen..."
            emptyText="Keine Aufträge gefunden."
            createLabel="Neuer Auftrag"
            onCreateNew={() => setAuftragDialogOpen(true)}
            createDialog={
              <AuftraegeDialog
                open={auftragDialogOpen}
                onClose={() => setAuftragDialogOpen(false)}
                onSubmit={async (fields) => {
                  await LivingAppsService.createAuftraegeEntry(fields);
                  await fetchAll();
                  setAuftragDialogOpen(false);
                }}
                kundenList={kunden}
                pumpenAnlagenList={pumpenAnlagen}
                enablePhotoScan={false}
                enablePhotoLocation={false}
              />
            }
          />
        </div>
      )}

      {/* ===== STEP 2: Leistungen erfassen ===== */}
      {currentStep === 2 && (
        <div className="space-y-5">
          {/* Header summary */}
          <div className="rounded-xl border bg-card p-4 space-y-1 overflow-hidden">
            <div className="flex items-center gap-2">
              <IconTool size={16} className="text-primary shrink-0" />
              <span className="font-semibold text-sm truncate">{kundeName}</span>
              {selectedAuftrag?.fields.auftrag_status && (
                <Badge variant="secondary" className="shrink-0 text-xs">
                  {selectedAuftrag.fields.auftrag_status.label}
                </Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {[selectedPumpeName, selectedAuftrag?.fields.auftragsdatum ? formatDate(selectedAuftrag.fields.auftragsdatum) : '']
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>

          {/* Live totals panel */}
          <div className="rounded-xl border bg-secondary/40 p-4 flex gap-6 flex-wrap">
            <div>
              <p className="text-xs text-muted-foreground">Anzahl Leistungen</p>
              <p className="text-xl font-bold text-foreground">{auftragsLeistungen.length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Netto-Summe</p>
              <p className="text-xl font-bold text-foreground">{formatCurrency(totals.netto)}</p>
            </div>
          </div>

          {/* Leistungen list */}
          <div className="space-y-2">
            {auftragsLeistungen.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground border rounded-xl">
                <p className="text-sm">Noch keine Leistungen erfasst.</p>
                <p className="text-xs mt-1">Füge jetzt Leistungen hinzu.</p>
              </div>
            ) : (
              auftragsLeistungen.map(l => (
                <div
                  key={l.record_id}
                  className="flex items-start gap-3 p-3 rounded-xl border bg-card overflow-hidden"
                >
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      {l.fields.leistungsart && (
                        <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                          {l.fields.leistungsart.label}
                        </span>
                      )}
                      {l.fields.leistung_datum && (
                        <span className="text-xs text-muted-foreground">{formatDate(l.fields.leistung_datum)}</span>
                      )}
                    </div>
                    {l.fields.leistung_beschreibung && (
                      <p className="text-sm text-foreground truncate">{l.fields.leistung_beschreibung}</p>
                    )}
                    <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
                      {l.fields.menge != null && (
                        <span>
                          {l.fields.menge} {l.fields.einheit?.label ?? ''}
                        </span>
                      )}
                      {l.fields.einzelpreis_netto != null && (
                        <span>EP: {formatCurrency(l.fields.einzelpreis_netto)}</span>
                      )}
                      {l.fields.zeilensumme_netto != null && (
                        <span className="font-semibold text-foreground">
                          {formatCurrency(l.fields.zeilensumme_netto)}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteLeistung(l.record_id)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                    title="Leistung löschen"
                  >
                    <IconTrash size={15} />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add Leistung button */}
          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={() => setLeistungDialogOpen(true)}
          >
            <IconPlus size={16} />
            Leistung hinzufügen
          </Button>

          <LeistungenDialog
            open={leistungDialogOpen}
            onClose={() => setLeistungDialogOpen(false)}
            onSubmit={async (fields) => {
              await LivingAppsService.createLeistungenEntry(fields);
              await fetchAll();
              setLeistungDialogOpen(false);
            }}
            defaultValues={
              selectedAuftragId
                ? {
                    leistung_auftrag: createRecordUrl(APP_IDS.AUFTRAEGE, selectedAuftragId),
                    leistung_datum: today,
                  }
                : undefined
            }
            auftraegeList={auftraege}
            enablePhotoScan={false}
            enablePhotoLocation={false}
          />

          {/* Navigation */}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setCurrentStep(1)} className="gap-1.5">
              <IconArrowLeft size={16} />
              Zurück
            </Button>
            <Button
              className="flex-1 gap-1.5"
              disabled={auftragsLeistungen.length === 0}
              onClick={() => setCurrentStep(3)}
            >
              Weiter
              <IconArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 3: Rechnung erstellen ===== */}
      {currentStep === 3 && (
        <div className="space-y-5">
          {/* Success screen after Rechnung created */}
          {createdRechnungId ? (
            <div className="flex flex-col items-center justify-center py-12 gap-5 text-center">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <IconCheck size={32} className="text-green-600" stroke={2.5} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground">Rechnung erstellt!</h2>
                {createdRechnungsnummer && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Rechnungsnummer: <span className="font-semibold text-foreground">{createdRechnungsnummer}</span>
                  </p>
                )}
                <p className="text-base font-semibold text-foreground mt-2">
                  Brutto-Betrag: {formatCurrency(totals.brutto)}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
                <Button variant="outline" className="flex-1 gap-2" onClick={handleReset}>
                  <IconRefresh size={16} />
                  Weitere Leistungen abrechnen
                </Button>
                <Button className="flex-1 gap-2" onClick={handleReset}>
                  Neue Abrechnung starten
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Header recap */}
              <div className="rounded-xl border bg-card p-4 space-y-1 overflow-hidden">
                <div className="flex items-center gap-2">
                  <IconFileInvoice size={16} className="text-primary shrink-0" />
                  <span className="font-semibold text-sm truncate">{kundeName}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {[selectedPumpeName, selectedAuftrag?.fields.auftragsdatum ? formatDate(selectedAuftrag.fields.auftragsdatum) : '']
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                <div className="text-xs text-muted-foreground">
                  {auftragsLeistungen.length} Leistung{auftragsLeistungen.length !== 1 ? 'en' : ''}
                </div>
              </div>

              {/* Leistungen summary table */}
              <div className="rounded-xl border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground">Beschreibung</th>
                        <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Menge</th>
                        <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">EP netto</th>
                        <th className="text-right px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">Summe</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auftragsLeistungen.map(l => (
                        <tr key={l.record_id} className="border-b last:border-0 hover:bg-muted/20">
                          <td className="px-4 py-2.5 max-w-[200px]">
                            <p className="truncate text-xs font-medium">{l.fields.leistung_beschreibung ?? '–'}</p>
                            {l.fields.leistungsart && (
                              <p className="text-xs text-muted-foreground">{l.fields.leistungsart.label}</p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs whitespace-nowrap">
                            {l.fields.menge ?? '–'} {l.fields.einheit?.label ?? ''}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs whitespace-nowrap">
                            {l.fields.einzelpreis_netto != null ? formatCurrency(l.fields.einzelpreis_netto) : '–'}
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs font-semibold whitespace-nowrap">
                            {l.fields.zeilensumme_netto != null ? formatCurrency(l.fields.zeilensumme_netto) : '–'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals panel */}
              <div className="rounded-xl border bg-card p-4 space-y-2 overflow-hidden">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Netto</span>
                  <span className="font-medium">{formatCurrency(totals.netto)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Umsatzsteuer</span>
                  <span className="font-medium">{formatCurrency(totals.ust)}</span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex justify-between text-base">
                  <span className="font-semibold">Brutto</span>
                  <span className="font-bold text-primary">{formatCurrency(totals.brutto)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Zahlungsziel</span>
                  <span>{formatDate(zahlungszielStr)}</span>
                </div>
              </div>

              {/* Progress indicator during creation */}
              {createProgress && (
                <div className="rounded-lg bg-primary/10 px-4 py-3 text-sm text-primary font-medium flex items-center gap-2">
                  <IconRefresh size={16} className="animate-spin" />
                  {createProgress}
                </div>
              )}

              <RechnungenDialog
                open={rechnungDialogOpen}
                onClose={() => setRechnungDialogOpen(false)}
                onSubmit={handleCreateRechnung}
                defaultValues={rechnungDefaults}
                kundenList={kunden}
                auftraegeList={auftraege}
                enablePhotoScan={false}
                enablePhotoLocation={false}
              />

              {/* Navigation */}
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setCurrentStep(2)} className="gap-1.5">
                  <IconArrowLeft size={16} />
                  Zurück
                </Button>
                <Button
                  className="flex-1 gap-2"
                  disabled={creatingRechnung || auftragsLeistungen.length === 0}
                  onClick={() => setRechnungDialogOpen(true)}
                >
                  <IconFileInvoice size={16} />
                  Rechnung erstellen
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </IntentWizardShell>
  );
}
