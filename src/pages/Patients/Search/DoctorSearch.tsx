import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { PatientResults, SearchPagination } from "./PatientSearch";
import type { SearchProps } from "./PatientSearch";
import type { EncounterSearchResult, PatientSearchResult, PractitionerSearchResult, SearchQuery } from "./SearchTypes";
import { useSearch } from "./useSearch";

type DoctorDetail = { doctor: PractitionerSearchResult; mode: "patients" | "encounters" };

function DoctorPatients({ doctorId, token, onClose }: SearchProps & { doctorId: number }) {
    const [query, setQuery] = useState<SearchQuery>({ path: `/practitioners/${doctorId}/patients`, page: 0 });
    const { results, loading, error } = useSearch<PatientSearchResult>(query, token);

    return (
        <section className="DoctorDetails">
            <h4>Assigned patients</h4>
            {loading && <p role="status">Loading patients...</p>}
            {error && <p className="SearchError" role="alert">{error}</p>}
            {!loading && !error && (
                <>
                    {results.length ? <PatientResults results={results} onClose={onClose} /> : <p>No patients found on this page.</p>}
                    <SearchPagination page={query.page ?? 0} hasResults={results.length > 0}
                                      onPageChange={page => setQuery({ ...query, page })} />
                </>
            )}
        </section>
    );
}

function DoctorEncounters({ doctorId, token, onClose }: SearchProps & { doctorId: number }) {
    const [date, setDate] = useState("");
    const [query, setQuery] = useState<SearchQuery | null>(null);
    const { results, loading, error } = useSearch<EncounterSearchResult>(query, token);

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!date) return;
        setQuery({ path: `/practitioners/${doctorId}/encounters`, params: { date } });
    }

    return (
        <section className="DoctorDetails">
            <h4>Encounters by date</h4>
            <form className="SearchForm" onSubmit={handleSearch}>
                <label htmlFor="encounterDate">Select a date</label>
                <input id="encounterDate" className="SearchInput" type="date" required
                       value={date} onChange={event => { setDate(event.target.value); setQuery(null); }} />
                <button className="SearchSubmitButton" type="submit" disabled={loading}>
                    {loading ? "Searching..." : "Find Encounters"}
                </button>
            </form>
            {error && <p className="SearchError" role="alert">{error}</p>}
            {query && !loading && !error && (
                <div className="SearchResults">
                    <p>{results.length} encounter(s) on {query.params?.date}</p>
                    {results.length === 0 && <p>No encounters found.</p>}
                    {results.map(encounter => (
                        <div className="SearchResultItem" key={encounter.encounterId}>
                            <div className="SearchResultInfo">
                                <h4>{encounter.patientName}</h4>
                                <p>Practitioner: {encounter.practitionerName}</p>
                                <p>Date: {encounter.date.replace("T", " ")}</p>
                                <p>Reason: {encounter.reasonOfEncounter ?? "Not specified"}</p>
                            </div>
                            <div className="SearchResultLinks">
                                <Link to={`/patients/${encounter.patientId}`} onClick={onClose}>Patient About</Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default function DoctorSearch({ token, onClose }: SearchProps) {
    const [criteria, setCriteria] = useState<"name" | "all">("name");
    const [name, setName] = useState("");
    const [query, setQuery] = useState<SearchQuery | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [detail, setDetail] = useState<DoctorDetail | null>(null);
    const { results, loading, error } = useSearch<PractitionerSearchResult>(query, token);

    // The name endpoint may return non-doctors. Keep raw results for pagination.
    const doctors = results.filter(practitioner => practitioner.role === "DOCTOR");

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);
        setQuery(null);
        setDetail(null);

        if (criteria === "name" && !name.trim()) {
            setFormError("Please enter a doctor name.");
            return;
        }
        setQuery(criteria === "all"
            ? { path: "/practitioners/doctors", page: 0 }
            : { path: "/practitioners/name", params: { name: name.trim() }, page: 0 });
    }

    function toggleDetail(doctor: PractitionerSearchResult, mode: DoctorDetail["mode"]) {
        setDetail(current => current?.doctor.id === doctor.id && current.mode === mode
            ? null : { doctor, mode });
    }

    return (
        <>
            <form className="SearchForm" onSubmit={handleSearch}>
                <label htmlFor="doctorSearchCriteria">Search by</label>
                <select id="doctorSearchCriteria" className="SearchCriteria" value={criteria}
                        onChange={event => {
                            setCriteria(event.target.value as "name" | "all");
                            setName(""); setQuery(null); setDetail(null); setFormError(null);
                        }}>
                    <option value="name">Doctor name</option>
                    <option value="all">All doctors</option>
                </select>
                {criteria === "name" && (
                    <input className="SearchInput" type="text" placeholder="Enter doctor name..."
                           aria-label="Doctor name" required value={name}
                           onChange={event => setName(event.target.value)} />
                )}
                <button className="SearchSubmitButton" type="submit" disabled={loading}>
                    {loading ? "Searching..." : "Search"}
                </button>
            </form>
            {(formError || error) && <p className="SearchError" role="alert">{formError || error}</p>}
            {loading && <p role="status">Loading doctors...</p>}
            {query && !loading && !error && !formError && (
                <>
                    <div className="SearchResults">
                        <h3>Search Results</h3>
                        {doctors.length === 0 && <p>No doctors found on this page.{results.length > 0 && " Try the next page."}</p>}
                        {doctors.map(doctor => (
                            <div className="SearchResultItem" key={doctor.id}>
                                <div className="SearchResultInfo">
                                    <h4>{doctor.name}</h4>
                                    <p>Practitioner ID: {doctor.id}</p>
                                    <p>Role: {doctor.role}</p>
                                </div>
                                <div className="DoctorActions">
                                    <button type="button" className="SearchSubmitButton"
                                            aria-expanded={detail?.doctor.id === doctor.id && detail.mode === "patients"}
                                            onClick={() => toggleDetail(doctor, "patients")}>
                                        View Patients
                                    </button>
                                    <button type="button" className="SearchSubmitButton"
                                            aria-expanded={detail?.doctor.id === doctor.id && detail.mode === "encounters"}
                                            onClick={() => toggleDetail(doctor, "encounters")}>
                                        Encounters
                                    </button>
                                </div>
                                {detail?.doctor.id === doctor.id && (detail.mode === "patients" ? (
                                    <DoctorPatients key={`patients-${doctor.id}`} doctorId={doctor.id} token={token} onClose={onClose} />
                                ) : (
                                    <DoctorEncounters key={`encounters-${doctor.id}`} doctorId={doctor.id} token={token} onClose={onClose} />
                                ))}
                            </div>
                        ))}
                    </div>
                    <SearchPagination page={query.page ?? 0} hasResults={results.length > 0}
                                      onPageChange={page => { setDetail(null); setQuery({ ...query, page }); }} />
                </>
            )}
        </>
    );
}
