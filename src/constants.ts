import type { Institution, PatientStatus } from './types';

export const INSTITUTIONS: { value: Institution; label: string }[] = [
  { value: 'dom_zdravlja', label: 'Dom Zdravlja Tuzla' },
  { value: 'ukc_gradina', label: 'UKC Gradina Tuzla' },
];

export const institutionLabel = (v: Institution) =>
  INSTITUTIONS.find((i) => i.value === v)?.label ?? v;

export const SPECIALIZATIONS = [
  'Kardiologija',
  'Ortopedija',
  'Neurologija',
  'Gastroenterologija',
  'Pulmologija',
  'Endokrinologija',
  'Oftalmologija',
  'Urologija',
  'Pedijatrija',
  'Interna medicina',
];

export const DAY_NAMES = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];

export const STATUS_LABELS: Record<PatientStatus, string> = {
  ceka: 'Na čekanju (nije još pozvan)',
  pozvan_nije_se_javio: 'Pozvan — nije se javio',
  pozvan_vise_puta: 'Pozvan više puta — nije se javio',
  zakazan: 'Pozvan — zakazan termin',
  ne_moguce: 'Nije u mogućnosti da dođe na dogovoreni termin',
  obavljen: 'Pregled obavljen',
  arhiviran: 'Arhiviran',
};

export const STATUS_SHORT: Record<PatientStatus, string> = {
  ceka: 'Na čekanju',
  pozvan_nije_se_javio: 'Nije se javio',
  pozvan_vise_puta: 'Više pokušaja',
  zakazan: 'Zakazan',
  ne_moguce: 'Ne može doći',
  obavljen: 'Obavljen',
  arhiviran: 'Arhiviran',
};

export const STATUS_COLORS: Record<PatientStatus, string> = {
  ceka: '#e3ecf7',
  pozvan_nije_se_javio: '#fff3d6',
  pozvan_vise_puta: '#ffe0b2',
  zakazan: '#d6ecd6',
  ne_moguce: '#f6d6d6',
  obavljen: '#cfe8d8',
  arhiviran: '#e8e8e8',
};

export const STATUS_ORDER: PatientStatus[] = [
  'ceka',
  'pozvan_nije_se_javio',
  'pozvan_vise_puta',
  'zakazan',
  'ne_moguce',
  'obavljen',
  'arhiviran',
];

export const BLOCK_REASONS = ['Vizita', 'Operaciona sala', 'Pauza', 'Odsustvo', 'Eksterni termin'];
