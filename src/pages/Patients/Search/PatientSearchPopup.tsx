import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../../auth/AuthContext.tsx";
import PatientSearch from "./PatientSearch";
import DoctorSearch from "./DoctorSearch";
import "../../../styles/Patient_search.css";

interface PatientSearchPopupProps {
    onClose: () => void;
}

export default function PatientSearchPopup({ onClose }: PatientSearchPopupProps) {
    const { token } = useAuth();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [category, setCategory] = useState<"patients" | "doctors">("patients");

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
        return () => { if (dialog?.open) dialog.close(); };
    }, []);

    return (
        <dialog ref={dialogRef} className="SearchPopup" aria-labelledby="PatientSearchTitle"
                onCancel={event => { event.preventDefault(); onClose(); }}
                onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
            <div className="SearchPopupContent">
                <div className="SearchPopupHeader">
                    <h2 id="PatientSearchTitle">Search</h2>
                    <button type="button" className="SearchCloseButton" aria-label="Close search" onClick={onClose}>
                        &times;
                    </button>
                </div>
                <div className="SearchCategoryTabs" role="group" aria-label="Search category">
                    <button type="button" aria-pressed={category === "patients"}
                            onClick={() => setCategory("patients")}>Patients</button>
                    <button type="button" aria-pressed={category === "doctors"}
                            onClick={() => setCategory("doctors")}>Doctors</button>
                </div>
                {category === "patients" ? (
                    <PatientSearch token={token} onClose={onClose} />
                ) : (
                    <DoctorSearch token={token} onClose={onClose} />
                )}
            </div>
        </dialog>
    );
}
