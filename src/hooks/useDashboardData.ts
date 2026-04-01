import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Firmenstammdaten, Kunden, PumpenAnlagen, Auftraege, Leistungen, Rechnungen, Rechnungspositionen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [firmenstammdaten, setFirmenstammdaten] = useState<Firmenstammdaten[]>([]);
  const [kunden, setKunden] = useState<Kunden[]>([]);
  const [pumpenAnlagen, setPumpenAnlagen] = useState<PumpenAnlagen[]>([]);
  const [auftraege, setAuftraege] = useState<Auftraege[]>([]);
  const [leistungen, setLeistungen] = useState<Leistungen[]>([]);
  const [rechnungen, setRechnungen] = useState<Rechnungen[]>([]);
  const [rechnungspositionen, setRechnungspositionen] = useState<Rechnungspositionen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [firmenstammdatenData, kundenData, pumpenAnlagenData, auftraegeData, leistungenData, rechnungenData, rechnungspositionenData] = await Promise.all([
        LivingAppsService.getFirmenstammdaten(),
        LivingAppsService.getKunden(),
        LivingAppsService.getPumpenAnlagen(),
        LivingAppsService.getAuftraege(),
        LivingAppsService.getLeistungen(),
        LivingAppsService.getRechnungen(),
        LivingAppsService.getRechnungspositionen(),
      ]);
      setFirmenstammdaten(firmenstammdatenData);
      setKunden(kundenData);
      setPumpenAnlagen(pumpenAnlagenData);
      setAuftraege(auftraegeData);
      setLeistungen(leistungenData);
      setRechnungen(rechnungenData);
      setRechnungspositionen(rechnungspositionenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [firmenstammdatenData, kundenData, pumpenAnlagenData, auftraegeData, leistungenData, rechnungenData, rechnungspositionenData] = await Promise.all([
          LivingAppsService.getFirmenstammdaten(),
          LivingAppsService.getKunden(),
          LivingAppsService.getPumpenAnlagen(),
          LivingAppsService.getAuftraege(),
          LivingAppsService.getLeistungen(),
          LivingAppsService.getRechnungen(),
          LivingAppsService.getRechnungspositionen(),
        ]);
        setFirmenstammdaten(firmenstammdatenData);
        setKunden(kundenData);
        setPumpenAnlagen(pumpenAnlagenData);
        setAuftraege(auftraegeData);
        setLeistungen(leistungenData);
        setRechnungen(rechnungenData);
        setRechnungspositionen(rechnungspositionenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kundenMap = useMemo(() => {
    const m = new Map<string, Kunden>();
    kunden.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kunden]);

  const pumpenAnlagenMap = useMemo(() => {
    const m = new Map<string, PumpenAnlagen>();
    pumpenAnlagen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [pumpenAnlagen]);

  const auftraegeMap = useMemo(() => {
    const m = new Map<string, Auftraege>();
    auftraege.forEach(r => m.set(r.record_id, r));
    return m;
  }, [auftraege]);

  const leistungenMap = useMemo(() => {
    const m = new Map<string, Leistungen>();
    leistungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [leistungen]);

  const rechnungenMap = useMemo(() => {
    const m = new Map<string, Rechnungen>();
    rechnungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [rechnungen]);

  return { firmenstammdaten, setFirmenstammdaten, kunden, setKunden, pumpenAnlagen, setPumpenAnlagen, auftraege, setAuftraege, leistungen, setLeistungen, rechnungen, setRechnungen, rechnungspositionen, setRechnungspositionen, loading, error, fetchAll, kundenMap, pumpenAnlagenMap, auftraegeMap, leistungenMap, rechnungenMap };
}