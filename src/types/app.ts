// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Firmenstammdaten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    firmenname?: string;
    rechtsform?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    land?: string;
    telefon?: string;
    email?: string;
    steuernummer?: string;
    ust_idnr?: string;
    kleinunternehmer?: boolean;
    bankname?: string;
    iban?: string;
    bic?: string;
    standard_steuersatz?: number;
    standard_zahlungsziel?: number;
    standard_rechnungstext?: string;
  };
}

export interface Kunden {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    ansprechpartner_vorname?: string;
    ansprechpartner_nachname?: string;
    kunden_strasse?: string;
    kunden_hausnummer?: string;
    kunden_plz?: string;
    kunden_ort?: string;
    kunden_land?: string;
    kunden_email?: string;
    kunden_telefon?: string;
    zahlungsziel_tage?: number;
    kunden_bemerkungen?: string;
    firmenname_kunde?: string;
  };
}

export interface PumpenAnlagen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kunde_ref?: string; // applookup -> URL zu 'Kunden' Record
    bezeichnung?: string;
    hersteller?: string;
    typ_modell?: string;
    seriennummer?: string;
    baujahr?: string;
    standort?: string;
    pumpen_bemerkungen?: string;
  };
}

export interface Auftraege {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    auftrag_kunde?: string; // applookup -> URL zu 'Kunden' Record
    auftrag_pumpe?: string; // applookup -> URL zu 'PumpenAnlagen' Record
    auftragsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    auftrag_status?: LookupValue;
    fehlerbeschreibung?: string;
    diagnose?: string;
    notiz_intern?: string;
    dokumente_fotos?: string;
  };
}

export interface Leistungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    leistung_auftrag?: string; // applookup -> URL zu 'Auftraege' Record
    leistungsart?: LookupValue;
    leistung_beschreibung?: string;
    leistung_datum?: string; // Format: YYYY-MM-DD oder ISO String
    monteur?: string;
    menge?: number;
    einheit?: LookupValue;
    einzelpreis_netto?: number;
    steuersatz?: LookupValue;
    zeilensumme_netto?: number;
  };
}

export interface Rechnungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    rechnungsnummer?: string;
    rechnung_kunde?: string; // applookup -> URL zu 'Kunden' Record
    rechnung_auftrag?: string; // applookup -> URL zu 'Auftraege' Record
    rechnungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    leistungsdatum_text?: string;
    zahlungsziel_datum?: string; // Format: YYYY-MM-DD oder ISO String
    rechnung_status?: LookupValue;
    mahnstatus?: LookupValue;
    summe_netto?: number;
    summe_ust?: number;
    summe_brutto?: number;
    zahlungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    zahlungsart?: LookupValue;
    rechnung_bemerkungen?: string;
  };
}

export interface Rechnungspositionen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    pos_rechnung?: string; // applookup -> URL zu 'Rechnungen' Record
    ursprung_leistung?: string; // applookup -> URL zu 'Leistungen' Record
    positionsnummer?: number;
    pos_beschreibung?: string;
    pos_menge?: number;
    pos_einheit?: LookupValue;
    pos_einzelpreis_netto?: number;
    pos_steuersatz?: LookupValue;
    pos_zeilensumme_netto?: number;
    pos_zeilensumme_ust?: number;
    pos_zeilensumme_brutto?: number;
  };
}

export const APP_IDS = {
  FIRMENSTAMMDATEN: '69cd463326dd238cf3681ab3',
  KUNDEN: '69cd463e8fe510d6ad98a894',
  PUMPEN_ANLAGEN: '69cd4640679c66b1a70f1577',
  AUFTRAEGE: '69cd46413dafe6b8c6296994',
  LEISTUNGEN: '69cd4642d7b5d8261b3bdd11',
  RECHNUNGEN: '69cd46433af3cc936d88c8cc',
  RECHNUNGSPOSITIONEN: '69cd4644589b999adaa3380a',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'auftraege': {
    auftrag_status: [{ key: "angelegt", label: "Angelegt" }, { key: "in_arbeit", label: "In Arbeit" }, { key: "abgeschlossen", label: "Abgeschlossen" }, { key: "abgerechnet", label: "Abgerechnet" }],
  },
  'leistungen': {
    leistungsart: [{ key: "arbeitszeit", label: "Arbeitszeit" }, { key: "material", label: "Material" }, { key: "anfahrt", label: "Anfahrt" }],
    einheit: [{ key: "stunden", label: "Stunden" }, { key: "stueck", label: "Stück" }, { key: "km", label: "km" }, { key: "pauschal", label: "Pauschal" }, { key: "liter", label: "Liter" }, { key: "kg", label: "kg" }, { key: "m", label: "m" }],
    steuersatz: [{ key: "steuersatz_19", label: "19 %" }, { key: "steuersatz_7", label: "7 %" }, { key: "steuersatz_0", label: "0 %" }],
  },
  'rechnungen': {
    rechnung_status: [{ key: "entwurf", label: "Entwurf" }, { key: "versendet", label: "Versendet" }, { key: "bezahlt", label: "Bezahlt" }, { key: "storniert", label: "Storniert" }],
    mahnstatus: [{ key: "kein_mahnstatus", label: "Kein Mahnstatus" }, { key: "erinnerung", label: "Erinnerung" }, { key: "mahnung_1", label: "1. Mahnung" }, { key: "mahnung_2", label: "2. Mahnung" }, { key: "inkasso", label: "Inkasso" }],
    zahlungsart: [{ key: "ueberweisung", label: "Überweisung" }, { key: "bar", label: "Bar" }, { key: "lastschrift", label: "Lastschrift" }, { key: "kartenzahlung", label: "Kartenzahlung" }],
  },
  'rechnungspositionen': {
    pos_einheit: [{ key: "stueck", label: "Stück" }, { key: "km", label: "km" }, { key: "pauschal", label: "Pauschal" }, { key: "liter", label: "Liter" }, { key: "kg", label: "kg" }, { key: "m", label: "m" }, { key: "stunden", label: "Stunden" }],
    pos_steuersatz: [{ key: "steuersatz_19", label: "19 %" }, { key: "steuersatz_7", label: "7 %" }, { key: "steuersatz_0", label: "0 %" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'firmenstammdaten': {
    'firmenname': 'string/text',
    'rechtsform': 'string/text',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'land': 'string/text',
    'telefon': 'string/tel',
    'email': 'string/email',
    'steuernummer': 'string/text',
    'ust_idnr': 'string/text',
    'kleinunternehmer': 'bool',
    'bankname': 'string/text',
    'iban': 'string/text',
    'bic': 'string/text',
    'standard_steuersatz': 'number',
    'standard_zahlungsziel': 'number',
    'standard_rechnungstext': 'string/textarea',
  },
  'kunden': {
    'ansprechpartner_vorname': 'string/text',
    'ansprechpartner_nachname': 'string/text',
    'kunden_strasse': 'string/text',
    'kunden_hausnummer': 'string/text',
    'kunden_plz': 'string/text',
    'kunden_ort': 'string/text',
    'kunden_land': 'string/text',
    'kunden_email': 'string/email',
    'kunden_telefon': 'string/tel',
    'zahlungsziel_tage': 'number',
    'kunden_bemerkungen': 'string/textarea',
    'firmenname_kunde': 'string/text',
  },
  'pumpen_&_anlagen': {
    'kunde_ref': 'applookup/select',
    'bezeichnung': 'string/text',
    'hersteller': 'string/text',
    'typ_modell': 'string/text',
    'seriennummer': 'string/text',
    'baujahr': 'string/text',
    'standort': 'string/text',
    'pumpen_bemerkungen': 'string/textarea',
  },
  'auftraege': {
    'auftrag_kunde': 'applookup/select',
    'auftrag_pumpe': 'applookup/select',
    'auftragsdatum': 'date/date',
    'auftrag_status': 'lookup/select',
    'fehlerbeschreibung': 'string/textarea',
    'diagnose': 'string/textarea',
    'notiz_intern': 'string/textarea',
    'dokumente_fotos': 'file',
  },
  'leistungen': {
    'leistung_auftrag': 'applookup/select',
    'leistungsart': 'lookup/radio',
    'leistung_beschreibung': 'string/textarea',
    'leistung_datum': 'date/date',
    'monteur': 'string/text',
    'menge': 'number',
    'einheit': 'lookup/select',
    'einzelpreis_netto': 'number',
    'steuersatz': 'lookup/select',
    'zeilensumme_netto': 'number',
  },
  'rechnungen': {
    'rechnungsnummer': 'string/text',
    'rechnung_kunde': 'applookup/select',
    'rechnung_auftrag': 'applookup/select',
    'rechnungsdatum': 'date/date',
    'leistungsdatum_text': 'string/text',
    'zahlungsziel_datum': 'date/date',
    'rechnung_status': 'lookup/select',
    'mahnstatus': 'lookup/select',
    'summe_netto': 'number',
    'summe_ust': 'number',
    'summe_brutto': 'number',
    'zahlungsdatum': 'date/date',
    'zahlungsart': 'lookup/select',
    'rechnung_bemerkungen': 'string/textarea',
  },
  'rechnungspositionen': {
    'pos_rechnung': 'applookup/select',
    'ursprung_leistung': 'applookup/select',
    'positionsnummer': 'number',
    'pos_beschreibung': 'string/textarea',
    'pos_menge': 'number',
    'pos_einheit': 'lookup/select',
    'pos_einzelpreis_netto': 'number',
    'pos_steuersatz': 'lookup/select',
    'pos_zeilensumme_netto': 'number',
    'pos_zeilensumme_ust': 'number',
    'pos_zeilensumme_brutto': 'number',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateFirmenstammdaten = StripLookup<Firmenstammdaten['fields']>;
export type CreateKunden = StripLookup<Kunden['fields']>;
export type CreatePumpenAnlagen = StripLookup<PumpenAnlagen['fields']>;
export type CreateAuftraege = StripLookup<Auftraege['fields']>;
export type CreateLeistungen = StripLookup<Leistungen['fields']>;
export type CreateRechnungen = StripLookup<Rechnungen['fields']>;
export type CreateRechnungspositionen = StripLookup<Rechnungspositionen['fields']>;