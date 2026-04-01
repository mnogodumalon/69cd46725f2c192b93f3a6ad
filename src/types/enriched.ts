import type { Auftraege, Leistungen, PumpenAnlagen, Rechnungen, Rechnungspositionen } from './app';

export type EnrichedPumpenAnlagen = PumpenAnlagen & {
  kunde_refName: string;
};

export type EnrichedAuftraege = Auftraege & {
  auftrag_kundeName: string;
  auftrag_pumpeName: string;
};

export type EnrichedLeistungen = Leistungen & {
  leistung_auftragName: string;
};

export type EnrichedRechnungen = Rechnungen & {
  rechnung_kundeName: string;
  rechnung_auftragName: string;
};

export type EnrichedRechnungspositionen = Rechnungspositionen & {
  pos_rechnungName: string;
  ursprung_leistungName: string;
};
