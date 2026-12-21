import { API_CONFIG } from "../../apiConfig";
import { Link, useSearchParams, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../auth/AuthContext";
import PatientSearchPopup from "./Search/PatientSearchPopup.tsx";

import "../../styles/patients_list.css";

interface Patient {
    userId: number;
    ssn: string;
    name: string;
    age: number;
}

const PATIENTS_API = API_CONFIG.patients + "/patients";

function PractitionerIndex() {

    const { token, role, logout } = useAuth();

    const [searchParams] = useSearchParams();

    const requestedPage = Number(searchParams.get("page") ?? 0);

    const pageIndex =
        Number.isSafeInteger(requestedPage) && requestedPage >= 0
            ? requestedPage
            : 0;

    const nextPage = pageIndex + 1;
    const prevPage = Math.max(0, pageIndex - 1);

    const [patients, setPatients] = useState<Patient[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const [showSearch, setShowSearch] = useState(false);

    // ==================== FETCH PATIENTS ====================

    useEffect(() => {

        if (!token || role !== "PRACTITIONER") return;

        const controller = new AbortController();

        setLoading(true);
        setError(null);
        setPatients([]);

        fetch(`${PATIENTS_API}?page=${pageIndex}`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json"
            },
            signal: controller.signal
        })
            .then(response => {

                if (response.status === 401) {
                    logout();
                    throw new Error(
                        "Session expired. Please sign in again."
                    );
                }

                if (response.status === 403) {
                    throw new Error(
                        "You do not have permission to access patients."
                    );
                }

                if (!response.ok) {
                    throw new Error(
                        `HTTP error: ${response.status}`
                    );
                }

                return response.json();
            })
            .then((data: Patient[]) => {

                if (!Array.isArray(data)) {
                    throw new Error("Invalid patient response.");
                }

                if (!controller.signal.aborted) {
                    setPatients(data);
                }
            })
            .catch(error => {

                if (!controller.signal.aborted) {
                    console.error("Failed to fetch patients:", error);
                    setError(error.message);
                }
            })
            .finally(() => {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();

    }, [pageIndex, token, role, logout]);

    // ==================== AUTHENTICATION ====================

    if (!token) {
        return <Navigate to="/signin" replace />;
    }

    if (role !== "PRACTITIONER") {
        return <Navigate to="/unauthorized" replace />;
    }

    // ==================== RENDER ====================

    return (
        <div className="content">

            {/* ==================== HEADER ==================== */}

            <div className="PractitionerHeader">

                <Link to="/signout">
                    Sign Out
                </Link>

                <button
                    type="button"
                    className="PatientSearchButton"
                    onClick={() => setShowSearch(true)}
                >
                    Search Patients
                </button>

            </div>

            {/* ==================== SEARCH POPUP ==================== */}

            {showSearch && (
                <PatientSearchPopup
                    onClose={() => setShowSearch(false)}
                />
            )}

            <h2>Patients</h2>

            {/* ==================== LOADING ==================== */}

            {loading && (
                <p>Loading patients...</p>
            )}

            {/* ==================== ERROR HANDLING ==================== */}

            {error && (
                <p role="alert">Error: {error}</p>
            )}

            {/* ==================== EMPTY LIST ==================== */}

            {!loading && !error && patients.length === 0 && (
                <p>No patients found.</p>
            )}

            {/* ==================== PATIENT LIST ==================== */}

            {!loading && !error && (

                <ul id="PatientsList">

                    {patients.map(patient => (
                        <li key={patient.userId}>

                            <div className="PatientInfo">

                                <p>{patient.ssn ?? "No SSN"}</p>

                                <p>{patient.name ?? "No Name"}</p>

                            </div>

                            <div className="PatientLinks">

                                <Link to={`/patients/${patient.userId}`}>
                                    About
                                </Link>

                                <Link to={`/patients/${patient.userId}/chat`}>
                                    Chat
                                </Link>

                            </div>

                        </li>
                    ))}

                </ul>

            )}

            {/* ==================== PAGINATION ==================== */}

            {!loading && !error && (

                <div className="PatientPagination">

                    {pageIndex > 0 && (
                        <Link to={`/patients?page=${prevPage}`}>
                            {"<<<"}
                        </Link>
                    )}

                    <span>Page {pageIndex + 1}</span>

                    {patients.length > 0 && (
                        <Link to={`/patients?page=${nextPage}`}>
                            {">>>"}
                        </Link>
                    )}

                </div>

            )}

        </div>
    );
}

export default PractitionerIndex;