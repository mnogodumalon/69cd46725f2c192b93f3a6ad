import type { EnrichedAuftraege, EnrichedLeistungen, EnrichedPumpenAnlagen, EnrichedRechnungen, EnrichedRechnungspositionen } from '@/types/enriched';
import type { Auftraege, Kunden, Leistungen, PumpenAnlagen, Rechnungen, Rechnungspositionen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface PumpenAnlagenMaps {
  kundenMap: Map<string, Kunden>;
}

export function enrichPumpenAnlagen(
  pumpenAnlagen: PumpenAnlagen[],
  maps: PumpenAnlagenMaps
): EnrichedPumpenAnlagen[] {
  return pumpenAnlagen.map(r => ({
    ...r,
    kunde_refName: resolveDisplay(r.fields.kunde_ref, maps.kundenMap, 'ansprechpartner_vorname'),
  }));
}

interface AuftraegeMaps {
  kundenMap: Map<string, Kunden>;
  pumpenAnlagenMap: Map<string, PumpenAnlagen>;
}

export function enrichAuftraege(
  auftraege: Auftraege[],
  maps: AuftraegeMaps
): EnrichedAuftraege[] {
  return auftraege.map(r => ({
    ...r,
    auftrag_kundeName: resolveDisplay(r.fields.auftrag_kunde, maps.kundenMap, 'ansprechpartner_vorname'),
    auftrag_pumpeName: resolveDisplay(r.fields.auftrag_pumpe, maps.pumpenAnlagenMap, 'bezeichnung'),
  }));
}

interface LeistungenMaps {
  auftraegeMap: Map<string, Auftraege>;
}

export function enrichLeistungen(
  leistungen: Leistungen[],
  maps: LeistungenMaps
): EnrichedLeistungen[] {
  return leistungen.map(r => ({
    ...r,
    leistung_auftragName: resolveDisplay(r.fields.leistung_auftrag, maps.auftraegeMap, 'fehlerbeschreibung'),
  }));
}

interface RechnungenMaps {
  kundenMap: Map<string, Kunden>;
  auftraegeMap: Map<string, Auftraege>;
}

export function enrichRechnungen(
  rechnungen: Rechnungen[],
  maps: RechnungenMaps
): EnrichedRechnungen[] {
  return rechnungen.map(r => ({
    ...r,
    rechnung_kundeName: resolveDisplay(r.fields.rechnung_kunde, maps.kundenMap, 'ansprechpartner_vorname'),
    rechnung_auftragName: resolveDisplay(r.fields.rechnung_auftrag, maps.auftraegeMap, 'fehlerbeschreibung'),
  }));
}

interface RechnungspositionenMaps {
  rechnungenMap: Map<string, Rechnungen>;
  leistungenMap: Map<string, Leistungen>;
}

export function enrichRechnungspositionen(
  rechnungspositionen: Rechnungspositionen[],
  maps: RechnungspositionenMaps
): EnrichedRechnungspositionen[] {
  return rechnungspositionen.map(r => ({
    ...r,
    pos_rechnungName: resolveDisplay(r.fields.pos_rechnung, maps.rechnungenMap, 'rechnungsnummer'),
    ursprung_leistungName: resolveDisplay(r.fields.ursprung_leistung, maps.leistungenMap, 'monteur'),
  }));
}
