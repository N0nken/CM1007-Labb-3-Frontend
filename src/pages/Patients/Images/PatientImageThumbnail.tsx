import { useEffect, useState } from "react";

interface PatientImageThumbnailProps {
    imageId: number;
    token: string;
}

function PatientImageThumbnail({
                                   imageId,
                                   token
                               }: PatientImageThumbnailProps) {

    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let objectUrl: string | null = null;
        const controller = new AbortController();

        setImageUrl(null);
        setError(false);

        fetch(`http://localhost:8004/images/${imageId}`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            },
            signal: controller.signal
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error: ${response.status}`);
                }

                return response.blob();
            })
            .then(blob => {
                if (controller.signal.aborted) return;

                if (!blob.type.startsWith("image/")) {
                    throw new Error("Response is not an image");
                }

                objectUrl = URL.createObjectURL(blob);
                setImageUrl(objectUrl);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                console.error("Could not load image:", error);
                setError(true);
            });

        return () => {
            controller.abort();

            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };

    }, [imageId, token]);

    if (error) {
        return <p>Could not load image.</p>;
    }

    if (!imageUrl) {
        return <p>Loading image...</p>;
    }

    return (
        <img
            src={imageUrl}
            alt={`Patient image ${imageId}`}
        />
    );
}

export default PatientImageThumbnail;