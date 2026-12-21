import { API_CONFIG } from "../../apiConfig";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useParams, Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import "../../styles/patient_about.css";

type JournalEntry = {
    id: number | string;
    patientId: number;
};

type PractitionerEntry = JournalEntry & {
    practitionerId: number | null;
};

interface PatientDetails {
    userId: number;
    ssn: string | null;
    name: string | null;
    age: number;
    conditions: (PractitionerEntry & {
        dateDiagnosed?: string;
        date?: string;
        conditionName?: string;
        comment?: string;
    })[] | null;
    notes: (PractitionerEntry & { note?: string })[] | null;
    encounters: (PractitionerEntry & {
        reasonOfEncounter?: string;
        date?: string;
    })[] | null;
    observations: (JournalEntry & {
        observationType?: string;
        observationValue?: string | number;
    })[] | null;
    practitionersIds: number[];
    practitionerNames?: Record<string, string | null>;
}

function practitionerLabel(
    practitionerId: number | null | undefined,
    practitionerNames?: Record<string, string | null>
): string {

    if (practitionerId == null || practitionerId <= 0) {
        return "Practitioner not recorded";
    }

    return practitionerNames?.[String(practitionerId)]?.trim()
        || `Unknown practitioner (ID: ${practitionerId})`;
}

function Patient() {
    const { id } = useParams();
    const { token, role, userId } = useAuth();
    const isPractitioner = role === "PRACTITIONER";
    const canAccessPatient = isPractitioner ||
        (role === "PATIENT" && String(userId) === id);

    if (!token) {
        return <Navigate to="/signin" replace />;
    }

    if (!id || userId == null || !canAccessPatient) {
        return <Navigate to="/unauthorized" replace />;
    }

    return (
        <PatientJournal
            key={JSON.stringify([id, userId, role])}
            id={id}
            token={token}
            userId={String(userId)}
            isPractitioner={isPractitioner}
        />
    );
}

interface PatientJournalProps {
    id: string;
    token: string;
    userId: string;
    isPractitioner: boolean;
}

function responseError(response: Response): Error {
    if (response.status === 401) {
        return new Error("Session expired or invalid. Please sign out and sign in again.");
    }
    if (response.status === 403) {
        return new Error("You do not have permission to perform this action.");
    }
    return new Error(`HTTP error: ${response.status}`);
}

function PatientJournal({ id, token, userId, isPractitioner }: PatientJournalProps) {
    const [patient, setPatient] = useState<PatientDetails | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setPatient(null);
        setError(null);

        async function loadPatient() {
            try {
                const response = await fetch(`${API_CONFIG.patients}/patients/${id}`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json"
                    },
                    signal: controller.signal
                });

                if (!response.ok) throw responseError(response);

                const data: PatientDetails = await response.json();
                if (!controller.signal.aborted) setPatient(data);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error instanceof Error ? error.message : "Unable to load patient.");
                }
            }
        }

        void loadPatient();
        return () => controller.abort();
    }, [id, token, revision]);

    async function submitForm(endpoint: string, data: Record<string, unknown>) {
        if (!isPractitioner || submitting) return;

        setSubmitting(true);
        setFormError(null);

        try {
            const response = await fetch(`${API_CONFIG.images}/patients/${id}${endpoint}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) throw responseError(response);

            setRevision(previous => previous + 1);
        } catch (error) {
            setFormError(error instanceof Error ? error.message : "Unable to submit form.");
        } finally {
            setSubmitting(false);
        }
    }

    function conditionsHandleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        void submitForm("/conditions", {
            id: userId,
            conditionName: formData.get("ConditionsFormName"),
            comment: formData.get("ConditionsFormComment"),
            dateDiagnosed: formData.get("ConditionsFormDateDiagnosed")
        });
    }

    function notesHandleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        void submitForm("/notes", {
            id: userId,
            note: formData.get("NotesFormNote")
        });
    }

    function encountersHandleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        void submitForm("/encounters", {
            id: userId,
            // Keep the existing POST request field; GET uses reasonOfEncounter.
            note: formData.get("EncountersFormReason"),
            date: formData.get("EncountersFormDate")
        });
    }

    function observationsHandleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        void submitForm("/observations", {
            id: userId,
            type: formData.get("ObservationsFormType"),
            value: formData.get("ObservationsFormValue")
        });
    }

    if (error) {
        return (
            <div className="content">
                <p role="alert">Error: {error}</p>
                <Link to="/signout">Sign Out</Link>
            </div>
        );
    }
    if (patient === null) return <p>Loading patient...</p>;

    return (<>
        <div className="content">
            <div id="Header">
                {isPractitioner &&
                    <Link to="/patients">Back to List</Link>
                }
                <Link to="/signout">Sign Out</Link>
                <Link to={"/patients/" + id + "/chat"}>Open Chat</Link>
                <Link to={"/patients/" + id + "/images"}>Images</Link>
            </div>
            <h1>Patient</h1>
            {formError && <p role="alert">{formError}</p>}
            <div>
                <h4>Namn: {patient.name ?? "Not available"}</h4>
                <h4>Ålder: {patient.age}</h4>
                <h4>Personnummer: {patient.ssn ?? "Not available"}</h4>
            </div>
            <div>
                <h2>Conditions</h2>
                {
                    isPractitioner &&
                    <form onSubmit={conditionsHandleSubmit} id="ConditionsForm" className="form-grid">
                        <label htmlFor="ConditionsFormName">Condition</label>
                        <input type="text" name="ConditionsFormName" id="ConditionsFormName"/>
                        <label htmlFor="ConditionsFormComment">Comment</label>
                        <input type="text" name="ConditionsFormComment" id="ConditionsFormComment"/>
                        <label htmlFor="ConditionsFormDateDiagnosed">Date Diagnosed</label>
                        <input type="date" name="ConditionsFormDateDiagnosed" id="ConditionsFormDateDiagnosed"/>
                        <input type="submit" disabled={submitting} value="Submit" className="form-grid-submit"/>
                    </form>
                }
                <ul id="ConditionsList" className="NoteList">
                    {(patient.conditions ?? []).map((condition) => (
                        <li key={condition.id}>
                            <div>
                                <h5>Diagnosed {condition.dateDiagnosed?.substring(0, 10) ?? "Unknown date"}</h5>
                                <h5>Submitted {condition.date?.substring(0, 10) ?? "Unknown date"}</h5>
                            </div>
                            <h3>{condition.conditionName ?? "No name"}</h3>
                            <p>{condition.comment ?? "No comment provided"}</p>
                            <h4>{practitionerLabel(condition.practitionerId, patient.practitionerNames)}</h4>
                        </li>
                    ))}
                </ul>
            </div>
            <div>
                <h2>Notes</h2>
                {
                    isPractitioner &&
                    <form onSubmit={notesHandleSubmit} id="NotesForm" className="form-grid">
                        <label htmlFor="NotesFormNote">Note</label>
                        <input type="text" name="NotesFormNote" id="NotesFormNote"/>
                        <input type="submit" disabled={submitting} value="Submit" className="form-grid-submit"/>
                    </form>
                }
                <ul id="NotesList" className="NoteList">
                    {(patient.notes ?? []).map((note) => (
                        <li key={note.id}>
                            <p>{note.note ?? "No note provided"}</p>
                            <h4>{practitionerLabel(note.practitionerId, patient.practitionerNames)}</h4>
                        </li>
                    ))}
                </ul>
            </div>
            <div>
                <h2>Encounters</h2>
                {
                    isPractitioner &&
                    <form onSubmit={encountersHandleSubmit} id="EncountersForm" className="form-grid">
                        <label htmlFor="EncountersFormReason">Reason for encounter</label>
                        <input type="text" name="EncountersFormReason" id="EncountersFormReason"/>
                        <label htmlFor="EncountersFormDate">Date</label>
                        <input type="date" name="EncountersFormDate" id="EncountersFormDate"/>
                        <input type="submit" disabled={submitting} value="Submit" className="form-grid-submit"/>
                    </form>
                }
                <ul id="EncountersList" className="NoteList">
                    {(patient.encounters ?? []).map((encounter) => (
                        <li key={encounter.id}>
                            <div>
                                <h4>{practitionerLabel(encounter.practitionerId, patient.practitionerNames)}</h4>
                                <h4>{encounter.date?.substring(0, 10) ?? "Unknown date"}</h4>
                            </div>
                            <p>{encounter.reasonOfEncounter ?? "No reason provided"}</p>
                        </li>
                    ))}
                </ul>
            </div>
            <div>
                <h2>Observations</h2>
                {
                    isPractitioner &&
                    <form onSubmit={observationsHandleSubmit} id="ObservationsForm" className="form-grid">
                        <label htmlFor="ObservationsFormType">Observation Type</label>
                        <input type="text" name="ObservationsFormType" id="ObservationsFormType"/>
                        <label htmlFor="ObservationsFormValue">Observation Value</label>
                        <input type="text" name="ObservationsFormValue" id="ObservationsFormValue"/>
                        <input type="submit" disabled={submitting} value="Submit" className="form-grid-submit"/>
                    </form>
                }
                <ul id="ObservationsList" className="NoteList">
                    {(patient.observations ?? []).map((observation) => (
                        <li key={observation.id}>
                            <div>
                                <h4>{observation.observationType ?? "Unknown type"}</h4>
                                <h4>{observation.observationValue ?? "No value"}</h4>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    </>);
}

export default Patient;
