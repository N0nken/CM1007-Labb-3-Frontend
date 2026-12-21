export interface PatientSearchResult {
    id: number;
    name: string;
    ssn: string;
    age: number;
}

export interface PractitionerSearchResult {
    id: number;
    name: string;
    role: string;
}

export interface EncounterSearchResult {
    encounterId: number;
    patientId: number;
    patientName: string;
    practitionerId: number;
    practitionerName: string;
    date: string;
    reasonOfEncounter: string;
}

export interface SearchQuery {
    path: string;
    params?: Record<string, string>;
    page?: number;
    single?: boolean;
}
