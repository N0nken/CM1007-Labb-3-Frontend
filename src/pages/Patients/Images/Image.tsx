import { useEffect, useState, useRef } from "react";
import { Navigate, useNavigate, useParams, Link } from "react-router-dom";
import { Canvas, PencilBrush, FabricImage, IText } from "fabric";
import { API_CONFIG } from "../../../apiConfig";

async function loadImage(canvas: Canvas, imageUrl: string) {
    const image = await FabricImage.fromURL(imageUrl, {
        crossOrigin: "anonymous"
    });
    canvas.setDimensions({
        width: image.width,
        height: image.height,
    })
    canvas.backgroundImage = image;
    // Keep image at original dimensions
    image.set({
      left: 0,
      top: 0,
      scaleX: 1,
      scaleY: 1,
      originX: "left",
      originY: "top",
      selectable: false,
      evented: false,
    });
    //fitCanvasImage(canvas);
    canvas.requestRenderAll();
}

function PatientImage() {
    const { id, image_id } = useParams();
    const [ imageUrl, setImageUrl ] = useState<string | null>(null);
    const [ error, setError ] = useState<string | null>(null);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const editorRef = useRef<Canvas | null>(null);

    const [drawing, setDrawing] = useState<boolean>(true);
    const [color, setColor] = useState<string>("#ff0000");
    const [brushSize, setBrushSize] = useState<number>(4);
    const [fontSize, setFontSize] = useState<number>(28);

    // Initialize canvas
    useEffect(() => {
        if (!canvasRef.current) return;

        const canvas = new Canvas(canvasRef.current, {
            width: 500,
            height: 500,
            backgroundColor: "#ffffff"
        });

        canvas.freeDrawingBrush = new PencilBrush(canvas);
        canvas.freeDrawingBrush.color = color;
        canvas.freeDrawingBrush.width = brushSize;
        canvas.isDrawingMode = true;

        editorRef.current = canvas;
    }, [])

    // Get image
    useEffect(() => {
        const token = sessionStorage.getItem("token");
        fetch(API_CONFIG.images + "/images?imageId=" + image_id, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Accept": "application/json"
            }
        })
        .then(response => {
                if (response.status === 401) {
                    throw new Error("Session expired. Please sign in again.");
                }

                if (response.status === 403) {
                    throw new Error("You do not have permission to view this image.");
                }

                if (!response.ok) {
                    throw new Error(`HTTP error: ${response.status}`);
                }

                return response.json();
        })
        .then(data => {
            setImageUrl(API_CONFIG.images + "/uploads/" + data.images.filepath);
        })
        .catch(error => {
            console.error("Failed to get image:", error);
            setError(error.message);
        })
    }, [image_id]);
    
    // Load image
    useEffect(() => {
        if (!imageUrl) return;
        if (!editorRef.current) return;

        loadImage(editorRef.current, imageUrl);
    }, [imageUrl])

    if (error) {
        return <p>Error: {error}</p>
    }

    function ResetCanvas() {
        if (!imageUrl) return;
        if (!editorRef.current) return;

        const canvas = editorRef.current;

        canvas.remove(...canvas.getObjects());
        canvas.requestRenderAll();
    }

    function AddText() {
        if (!editorRef.current) return;

        const canvas = editorRef.current;

        setDrawing(false);
        canvas.isDrawingMode = false;

        const text = new IText("Edit this text", {
            left: 100,
            top: 100,
            fontSize,
            fill: color,
            fontFamily: "Arial",
        });
        
        canvas.add(text);
        canvas.setActiveObject(text);
        canvas.requestRenderAll();
    }

    function Draw() {
        if (!editorRef.current) return;

        const canvas = editorRef.current;

        setDrawing(true);
        canvas.isDrawingMode = true;
    }

    async function SaveImage() {
        console.log("Attempting to save image");

        if (!imageUrl) return;
        if (!editorRef.current) return;

        console.log("imageUrl and editorRef exists");

        const canvas = editorRef.current;

        const imageBlob = await new Promise<Blob | null>((resolve, reject) => {
            canvas.getElement().toBlob((blob) => {
                if (!blob) {
                    reject(new Error("Failed to export canvas"));
                    return;
                }

                resolve(blob);
            }, "image/png", 1);
        });


        console.log("Created blob");

        if (!imageBlob) {
            console.error("Failed to export canvas");
            return;
        }

        console.log("blob exists");

        // Create multipart form data
        const formData = new FormData();
        formData.append("image", imageBlob, imageUrl);
        formData.append("patientId", "" + id);

        // Get authentication token
        const token = sessionStorage.getItem("token");

        console.log("Created formdata and got token\n" + token);

        fetch(API_CONFIG.images + "/images", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
            body: formData,
        })
        .then((response) => {
            if (!response.ok) {
                throw new Error("Upload failed:" + response.status);
            }
            return response.json();
        })
        .then((data) => {
            console.log("Image saved\n" + data);
        })
        .catch((error) => {
            console.log(error);
        })
    }

    return (
    <div>
        <div className="content">
            <div id="Header">
                <Link to={"/patients/" + id + "/images"}>Back</Link>
                <Link to="/signout">Sign Out</Link>
            </div>
            <div id="tool-bar">
                <div>
                    <button onClick={ResetCanvas}>Reset</button>
                    <button onClick={SaveImage}>Save</button>
                    
                </div>
                <div>
                    <button onClick={AddText}>Text</button>
                    <button onClick={Draw}>Brush</button>
                </div>
            </div>
        </div>
        <div className="canvas-container">
            <canvas id="canvas" width="1000px" height="1000px" ref={canvasRef}/>
        </div>
    </div>)
}

export default PatientImage;