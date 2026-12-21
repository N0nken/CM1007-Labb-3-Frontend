import { useEffect, useState } from "react";
import { Navigate, useParams, Link } from "react-router-dom";
import "../../../styles/patient_images.css";
import "../../../index.css";
import { useAuth } from "../../../auth/AuthContext";

interface PatientImage {
    id: number;
    filepath: string;
}

const IMAGE_SERVICE_URL = "http://localhost:8004";

function PatientImages() {
    const { id } = useParams();

    const [images, setImages] = useState<PatientImage[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const { token, role, userId } = useAuth();

    const isPractitioner = role === "PRACTITIONER";
    const isPatient = role === "PATIENT";

    const isUnauthorized = isPatient && String(userId) !== id;

    useEffect(() => {
        if (!token || !id || isUnauthorized) return;

        setLoading(true);
        setError(null);
        setImages([]);

        fetch(`${IMAGE_SERVICE_URL}/images?patientId=${id}`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            return response.json();
        })
        .then(data => {
            console.log("Received images:", data.images);

            if (!Array.isArray(data.images)) {
                throw new Error("Invalid image response");
            }

            setImages(data.images);
        })
        .catch(error => {
            console.error("Fetch failed:", error);
            setError("Could not retrieve patient images.");
        })
        .finally(() => {
            setLoading(false);
        });

    }, [id, token, isUnauthorized]);

    if (isUnauthorized) {
        return <Navigate to="/unauthorized" replace />;
    }

    async function sendImage(event: any) {
        event.preventDefault();

        const form = event.target;
        const file = form.elements.ImageUpload.files[0];

        if (!file) {
            return;
        }

        const formData = new FormData();
        formData.append("image", file);
        
        fetch(IMAGE_SERVICE_URL + "/images", {
            method: "POST",
            body: formData
        })
        .then((response) => {
            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }
        })
        .then(() => {
            console.log("Image uploaded");
        })
        .catch((error) => {
            console.error("Upload error:", error);
            alert(error.message);
        });
    }

    return (
        <div className="content">
            <div id="Header">

                {isPractitioner && (
                    <Link to="/patients">Back to List</Link>
                )}

                <Link to="/signout">Sign Out</Link>

                <Link to={`/patients/${id}`}>
                    Patient About
                </Link>

                <Link to={`/patients/${id}/chat`}>
                    Open Chat
                </Link>

            </div>

            <div>
                <form onSubmit={sendImage}>
                    <label htmlFor="ImageUpload">Upload Image</label>
                    <input type="file" name="ImageUpload" id="ImageUpload" accept="image/*" />
                    <input type="submit" value="Submit" />
                </form>
            </div>

            <h1>Patient Images</h1>

            {loading && <p>Loading images...</p>}

            {error && <p role="alert">{error}</p>}

            {!loading && !error && images.length === 0 && (
                <p>No images available for this patient.</p>
            )}

            <ul className="patient-image-list">
                {images.map(image => (
                    <li
                        key={image.id}
                        className="patient-image-item"
                    >
                        <Link to={`/patients/${id}/images/${image.id}`}>

                            <img
                                src={`${IMAGE_SERVICE_URL}/uploads/${encodeURIComponent(image.filepath)}`}
                                alt={`Patient image ${image.id}`}
                                loading="lazy"
                                onError={() => {
                                    console.error(
                                        "Failed to load image:",
                                        image.filepath
                                    );
                                }}
                            />

                            <p>{image.filepath}</p>

                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default PatientImages;