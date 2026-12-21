import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useSearch } from "./useSearch";
import type { PatientSearchResult, SearchQuery } from "./SearchTypes";

export interface SearchProps {
    token: string | null | undefined;
    onClose: () => void;
}

type Criteria = "name" | "condition" | "age" | "ssn" | "id";

const placeholders: Record<Criteria, string> = {
    name: "Enter patient name...",
    condition: "Enter medical condition...",
    age: "",
    ssn: "Enter social security number...",
    id: "Enter patient ID..."
};

// Also reused for the list of patients assigned to a doctor.
export function PatientResults({ results, onClose }: {
    results: PatientSearchResult[];
    onClose: () => void;
}) {
    return (
        <div className="SearchResults">
            {results.map(patient => (
                <div className="SearchResultItem" key={patient.id}>
                    <div className="SearchResultInfo">
                        <h4>{patient.name ?? "No Name"}</h4>
                        <p>SSN: {patient.ssn ?? "No SSN"}</p>
                        <p>Age: {patient.age}</p>
                        <p>Patient ID: {patient.id}</p>
                    </div>
                    <div className="SearchResultLinks">
                        <Link to={`/patients/${patient.id}`} onClick={onClose}>About</Link>
                        <Link to={`/patients/${patient.id}/chat`} onClick={onClose}>Chat</Link>
                        <Link to={`/patients/${patient.id}/images`} onClick={onClose}>Images</Link>
                    </div>
                </div>
            ))}
        </div>
    );
}

export function SearchPagination({ page, hasResults, onPageChange }: {
    page: number;
    hasResults: boolean;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="SearchPagination">
            <button type="button" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
                Previous
            </button>
            <span>Page {page + 1}</span>
            <button type="button" disabled={!hasResults} onClick={() => onPageChange(page + 1)}>
                Next
            </button>
        </div>
    );
}

export default function PatientSearch({ token, onClose }: SearchProps) {
    const [criteria, setCriteria] = useState<Criteria>("name");
    const [value, setValue] = useState("");
    const [minAge, setMinAge] = useState("");
    const [maxAge, setMaxAge] = useState("");
    const [query, setQuery] = useState<SearchQuery | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const { results, loading, error } = useSearch<PatientSearchResult>(query, token);

    function changeCriteria(next: Criteria) {
        setCriteria(next);
        setValue("");
        setMinAge("");
        setMaxAge("");
        setQuery(null);
        setFormError(null);
    }

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);
        setQuery(null);
        const text = value.trim();

        if (criteria !== "age" && !text) {
            setFormError("Please enter a search value.");
            return;
        }

        switch (criteria) {
            case "name":
            case "condition":
                setQuery({ path: `/patients/${criteria}`, params: { [criteria]: text }, page: 0 });
                break;
            case "age": {
                const min = Number(minAge);
                const max = Number(maxAge);
                if (!minAge || !maxAge || !Number.isInteger(min) || !Number.isInteger(max) ||
                    min < 0 || max < min || max > 2147483647) {
                    setFormError("Please enter a valid age interval.");
                    return;
                }
                setQuery({ path: "/patients/age", params: { minAge: String(min), maxAge: String(max) }, page: 0 });
                break;
            }
            case "ssn":
                setQuery({ path: "/patients/ssn", params: { ssn: text }, single: true });
                break;
            case "id": {
                const id = Number(text);
                if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
                    setFormError("Please enter a valid patient ID.");
                    return;
                }
                setQuery({ path: `/patients/${id}`, single: true });
                break;
            }
        }
    }

    return (
        <>
            <form className="SearchForm" onSubmit={handleSearch}>
                <label htmlFor="patientSearchCriteria">Search by</label>
                <select id="patientSearchCriteria" className="SearchCriteria" value={criteria}
                        onChange={event => changeCriteria(event.target.value as Criteria)}>
                    <option value="name">Name</option>
                    <option value="condition">Medical condition</option>
                    <option value="age">Age interval</option>
                    <option value="ssn">SSN</option>
                    <option value="id">Patient ID</option>
                </select>
                {criteria === "age" ? (
                    <div className="SearchAgeInputs">
                        <div>
                            <label htmlFor="minAge">Minimum age</label>
                            <input id="minAge" className="SearchInput" type="number" min="0" step="1" required
                                   value={minAge} onChange={event => setMinAge(event.target.value)} />
                        </div>
                        <div>
                            <label htmlFor="maxAge">Maximum age</label>
                            <input id="maxAge" className="SearchInput" type="number" min="0" step="1" required
                                   value={maxAge} onChange={event => setMaxAge(event.target.value)} />
                        </div>
                    </div>
                ) : (
                    <input className="SearchInput" type={criteria === "id" ? "number" : "text"}
                           aria-label="Search value" placeholder={placeholders[criteria]}
                           value={value} onChange={event => setValue(event.target.value)} required />
                )}
                <button type="submit" className="SearchSubmitButton" disabled={loading}>
                    {loading ? "Searching..." : "Search"}
                </button>
            </form>
            {(formError || error) && <p className="SearchError" role="alert">{formError || error}</p>}
            {loading && <p role="status">Loading patients...</p>}
            {query && !loading && !error && !formError && (
                <>
                    {results.length === 0 ? <p className="SearchMessage">No patients found on this page.</p> : (
                        <>
                            <h3>Search Results</h3>
                            <PatientResults results={results} onClose={onClose} />
                        </>
                    )}
                    {query.page !== undefined && (
                        <SearchPagination page={query.page} hasResults={results.length > 0}
                                          onPageChange={page => setQuery({ ...query, page })} />
                    )}
                </>
            )}
        </>
    );
}
