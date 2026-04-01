import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Kunden, PumpenAnlagen } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { useDashboardData } from '@/hooks/useDashboardData';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { KundenDialog } from '@/components/dialogs/KundenDialog';
import { PumpenAnlagenDialog } from '@/components/dialogs/PumpenAnlagenDialog';
import { AuftraegeDialog } from '@/components/dialogs/AuftraegeDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  IconUser,
  IconTool,
  IconCheck,
  IconPlus,
  IconArrowRight,
  IconArrowLeft,
  IconRefresh,
  IconBuilding,
  IconPhone,
  IconMapPin,
} from '@tabler/icons-react';

export default function AuftragErfassenPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { kunden, pumpenAnlagen, fetchAll, loading, error } = useDashboardData();

  // wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedKundeId, setSelectedKundeId] = useState<string | null>(null);
  const [selectedPumpeId, setSelectedPumpeId] = useState<string | null>(null);
  const [showAllPumps, setShowAllPumps] = useState(false);

  // dialog state
  const [kundenDialogOpen, setKundenDialogOpen] = useState(false);
  const [pumpeDialogOpen, setPumpeDialogOpen] = useState(false);
  const [auftragDialogOpen, setAuftragDialogOpen] = useState(false);

  // success state
  const [successAuftragId, setSuccessAuftragId] = useState<string | null>(null);

  // deep-link: read ?kundeId=, ?pumpeId= on mount
  useEffect(() => {
    const paramKundeId = searchParams.get('kundeId');
    const paramPumpeId = searchParams.get('pumpeId');

    if (paramPumpeId) {
      setSelectedPumpeId(paramPumpeId);
      // infer kundeId from pump's kunde_ref
      const pumpe = pumpenAnlagen.find(p => p.record_id === paramPumpeId);
      if (pumpe?.fields.kunde_ref) {
        const inferredKundeId = extractRecordId(pumpe.fields.kunde_ref);
        if (inferredKundeId) {
          setSelectedKundeId(inferredKundeId);
        }
      }
      setCurrentStep(3);
    } else if (paramKundeId) {
      setSelectedKundeId(paramKundeId);
      setCurrentStep(2);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pumpenAnlagen.length]);

  // sync selections to URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (selectedKundeId) {
      params.set('kundeId', selectedKundeId);
    } else {
      params.delete('kundeId');
    }
    if (selectedPumpeId) {
      params.set('pumpeId', selectedPumpeId);
    } else {
      params.delete('pumpeId');
    }
    setSearchParams(params, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKundeId, selectedPumpeId]);

  // derived data
  const selectedKunde = kunden.find(k => k.record_id === selectedKundeId) ?? null;
  const selectedPumpe = pumpenAnlagen.find(p => p.record_id === selectedPumpeId) ?? null;

  const pumpenForKunde = pumpenAnlagen.filter(p =>
    p.fields.kunde_ref && p.fields.kunde_ref.includes(selectedKundeId ?? '__none__')
  );

  const handleSelectKunde = (id: string) => {
    setSelectedKundeId(id);
    setSelectedPumpeId(null);
    setShowAllPumps(false);
    setCurrentStep(2);
  };

  const handleSelectPumpe = (id: string) => {
    setSelectedPumpeId(id);
    setCurrentStep(3);
  };

  const handleReset = () => {
    setSelectedKundeId(null);
    setSelectedPumpeId(null);
    setSuccessAuftragId(null);
    setShowAllPumps(false);
    setCurrentStep(1);
    const params = new URLSearchParams();
    setSearchParams(params, { replace: true });
  };

  const getKundeName = (k: Kunden) => {
    const name = [k.fields.ansprechpartner_vorname, k.fields.ansprechpartner_nachname]
      .filter(Boolean)
      .join(' ');
    return name || k.fields.firmenname_kunde || '—';
  };

  const getKundeSubtitle = (k: Kunden) => {
    const address = [k.fields.kunden_strasse, k.fields.kunden_hausnummer, k.fields.kunden_ort]
      .filter(Boolean)
      .join(' ');
    const phone = k.fields.kunden_telefon;
    return [address, phone].filter(Boolean).join(' · ');
  };

  const getPumpeSubtitle = (p: PumpenAnlagen) => {
    return [p.fields.hersteller, p.fields.typ_modell, p.fields.baujahr ? `(${p.fields.baujahr})` : undefined]
      .filter(Boolean)
      .join(' ');
  };

  const auftragDefaultValues = selectedKundeId && selectedPumpeId
    ? {
        auftrag_kunde: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId),
        auftrag_pumpe: createRecordUrl(APP_IDS.PUMPEN_ANLAGEN, selectedPumpeId),
        auftrag_status: LOOKUP_OPTIONS['auftraege']?.auftrag_status?.find(o => o.key === 'angelegt'),
        auftragsdatum: new Date().toISOString().slice(0, 10),
      }
    : undefined;

  const pumpsToShow = showAllPumps ? pumpenAnlagen : pumpenForKunde;

  return (
    <IntentWizardShell
      title="Auftrag erfassen"
      subtitle="Wähle Kunde und Pumpe aus, dann lege den Auftrag an."
      steps={[{ label: 'Kunde' }, { label: 'Pumpe' }, { label: 'Auftrag' }]}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ── STEP 1: Kunde auswählen ── */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Kunde auswählen</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Wähle einen bestehenden Kunden oder lege einen neuen an.
            </p>
          </div>
          <EntitySelectStep
            items={kunden.map(k => ({
              id: k.record_id,
              title: getKundeName(k),
              subtitle: getKundeSubtitle(k),
              icon: <IconUser size={18} className="text-primary" />,
            }))}
            onSelect={handleSelectKunde}
            searchPlaceholder="Kunde suchen..."
            emptyIcon={<IconUser size={32} />}
            emptyText="Kein Kunde gefunden. Lege einen neuen an."
            createLabel="Neuen Kunden anlegen"
            onCreateNew={() => setKundenDialogOpen(true)}
            createDialog={
              <KundenDialog
                open={kundenDialogOpen}
                onClose={() => setKundenDialogOpen(false)}
                onSubmit={async (fields) => {
                  const result = await LivingAppsService.createKundenEntry(fields);
                  await fetchAll();
                  const newId = Object.entries(result)[0]?.[0];
                  if (newId) {
                    setKundenDialogOpen(false);
                    handleSelectKunde(newId);
                  }
                }}
                enablePhotoScan={false}
                enablePhotoLocation={false}
              />
            }
          />
        </div>
      )}

      {/* ── STEP 2: Pumpe auswählen ── */}
      {currentStep === 2 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentStep(1)}
              className="gap-1 text-muted-foreground"
            >
              <IconArrowLeft size={15} />
              Zurück
            </Button>
          </div>

          {selectedKunde && (
            <Card className="overflow-hidden border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <IconUser size={16} className="text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{getKundeName(selectedKunde)}</p>
                    {selectedKunde.fields.firmenname_kunde && (
                      <p className="text-xs text-muted-foreground truncate">{selectedKunde.fields.firmenname_kunde}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div>
            <h2 className="text-lg font-semibold">
              {showAllPumps ? 'Alle Pumpen' : 'Pumpen dieses Kunden'}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {showAllPumps
                ? 'Alle verfügbaren Pumpen & Anlagen.'
                : 'Pumpen & Anlagen, die diesem Kunden zugeordnet sind.'}
            </p>
          </div>

          <EntitySelectStep
            items={pumpsToShow.map(p => ({
              id: p.record_id,
              title: p.fields.bezeichnung ?? '—',
              subtitle: getPumpeSubtitle(p),
              icon: <IconTool size={18} className="text-primary" />,
            }))}
            onSelect={handleSelectPumpe}
            searchPlaceholder="Pumpe suchen..."
            emptyIcon={<IconTool size={32} />}
            emptyText={
              showAllPumps
                ? 'Keine Pumpen vorhanden. Lege eine neue an.'
                : 'Keine Pumpen für diesen Kunden. Neue anlegen oder alle anzeigen.'
            }
            createLabel="Neue Pumpe anlegen"
            onCreateNew={() => setPumpeDialogOpen(true)}
            createDialog={
              <PumpenAnlagenDialog
                open={pumpeDialogOpen}
                onClose={() => setPumpeDialogOpen(false)}
                onSubmit={async (fields) => {
                  const result = await LivingAppsService.createPumpenAnlagenEntry(fields);
                  await fetchAll();
                  const newId = Object.entries(result)[0]?.[0];
                  if (newId) {
                    setPumpeDialogOpen(false);
                    handleSelectPumpe(newId);
                  }
                }}
                defaultValues={
                  selectedKundeId
                    ? { kunde_ref: createRecordUrl(APP_IDS.KUNDEN, selectedKundeId) }
                    : undefined
                }
                kundenList={kunden}
                enablePhotoScan={false}
                enablePhotoLocation={false}
              />
            }
          />

          {!showAllPumps && pumpenForKunde.length === 0 && (
            <div className="text-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAllPumps(true)}
                className="gap-1.5"
              >
                <IconTool size={14} />
                Alle Pumpen anzeigen
              </Button>
            </div>
          )}

          {!showAllPumps && pumpenForKunde.length > 0 && (
            <div className="text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllPumps(true)}
                className="text-muted-foreground gap-1.5"
              >
                Alle Pumpen anzeigen ({pumpenAnlagen.length})
              </Button>
            </div>
          )}

          {showAllPumps && (
            <div className="text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllPumps(false)}
                className="text-muted-foreground gap-1.5"
              >
                Nur Pumpen dieses Kunden ({pumpenForKunde.length})
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── STEP 3: Auftrag anlegen ── */}
      {currentStep === 3 && !successAuftragId && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentStep(2)}
              className="gap-1 text-muted-foreground"
            >
              <IconArrowLeft size={15} />
              Zurück
            </Button>
          </div>

          <div>
            <h2 className="text-lg font-semibold">Auftrag anlegen</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Prüfe die Auswahl und erstelle den Auftrag.
            </p>
          </div>

          {/* Info Panel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Kunde */}
            {selectedKunde && (
              <Card className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <IconUser size={15} className="text-primary" />
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Kunde
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-sm truncate">{getKundeName(selectedKunde)}</p>
                    {selectedKunde.fields.firmenname_kunde && (
                      <div className="flex items-center gap-1 mt-1">
                        <IconBuilding size={12} className="text-muted-foreground shrink-0" />
                        <p className="text-xs text-muted-foreground truncate">
                          {selectedKunde.fields.firmenname_kunde}
                        </p>
                      </div>
                    )}
                    {(selectedKunde.fields.kunden_strasse || selectedKunde.fields.kunden_ort) && (
                      <div className="flex items-center gap-1 mt-1">
                        <IconMapPin size={12} className="text-muted-foreground shrink-0" />
                        <p className="text-xs text-muted-foreground truncate">
                          {[
                            selectedKunde.fields.kunden_strasse,
                            selectedKunde.fields.kunden_hausnummer,
                            selectedKunde.fields.kunden_ort,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        </p>
                      </div>
                    )}
                    {selectedKunde.fields.kunden_telefon && (
                      <div className="flex items-center gap-1 mt-1">
                        <IconPhone size={12} className="text-muted-foreground shrink-0" />
                        <p className="text-xs text-muted-foreground">{selectedKunde.fields.kunden_telefon}</p>
                      </div>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs text-muted-foreground h-7 px-2 -ml-2"
                  >
                    Ändern
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Pumpe */}
            {selectedPumpe && (
              <Card className="overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <IconTool size={15} className="text-primary" />
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Pumpe / Anlage
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-sm truncate">
                      {selectedPumpe.fields.bezeichnung ?? '—'}
                    </p>
                    {selectedPumpe.fields.hersteller && (
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        {[selectedPumpe.fields.hersteller, selectedPumpe.fields.typ_modell]
                          .filter(Boolean)
                          .join(' ')}
                      </p>
                    )}
                    {selectedPumpe.fields.baujahr && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Baujahr: {selectedPumpe.fields.baujahr}
                      </p>
                    )}
                    {selectedPumpe.fields.seriennummer && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        S/N: {selectedPumpe.fields.seriennummer}
                      </p>
                    )}
                    {selectedPumpe.fields.standort && (
                      <div className="flex items-center gap-1 mt-1">
                        <IconMapPin size={12} className="text-muted-foreground shrink-0" />
                        <p className="text-xs text-muted-foreground truncate">
                          {selectedPumpe.fields.standort}
                        </p>
                      </div>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentStep(2)}
                    className="text-xs text-muted-foreground h-7 px-2 -ml-2"
                  >
                    Ändern
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Create Button */}
          <div className="pt-2">
            <Button
              className="w-full sm:w-auto gap-2"
              size="lg"
              onClick={() => setAuftragDialogOpen(true)}
              disabled={!selectedKundeId || !selectedPumpeId}
            >
              <IconPlus size={18} />
              Auftrag erstellen
              <IconArrowRight size={16} />
            </Button>
          </div>

          <AuftraegeDialog
            open={auftragDialogOpen}
            onClose={() => setAuftragDialogOpen(false)}
            onSubmit={async (fields) => {
              const result = await LivingAppsService.createAuftraegeEntry(fields);
              await fetchAll();
              const newId = Object.entries(result)[0]?.[0];
              setAuftragDialogOpen(false);
              if (newId) {
                setSuccessAuftragId(newId);
              }
            }}
            defaultValues={auftragDefaultValues}
            kundenList={kunden}
            pumpenAnlagenList={pumpenAnlagen}
            enablePhotoScan={true}
            enablePhotoLocation={false}
          />
        </div>
      )}

      {/* ── SUCCESS SCREEN ── */}
      {currentStep === 3 && successAuftragId && (
        <div className="flex flex-col items-center justify-center py-16 gap-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-green-100 flex items-center justify-center">
            <IconCheck size={32} className="text-green-600" stroke={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Auftrag angelegt!</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-xs">
              Der Auftrag wurde erfolgreich erstellt. Du kannst jetzt Leistungen erfassen oder einen weiteren Auftrag anlegen.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <a
              href={`#/intents/leistungsabrechnung?auftragId=${successAuftragId}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <IconTool size={16} />
              Leistungen abrechnen
              <IconArrowRight size={15} />
            </a>
            <Button
              variant="outline"
              onClick={handleReset}
              className="gap-2"
            >
              <IconRefresh size={16} />
              Weiteren Auftrag erfassen
            </Button>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}
