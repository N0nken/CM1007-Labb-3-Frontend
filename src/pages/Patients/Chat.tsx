import { API_CONFIG } from "../../apiConfig";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

import "../../styles/chat.css";

const MESSAGES_API = API_CONFIG.messages + "/messages";
const PATIENTS_API = API_CONFIG.patients + "/patients";
const PAGE_SIZE = 25;

interface PatientContact {
    userId: number;
    name: string | null;
    ssn: string | null;
}

interface Message {
    messageId: number;
    patientId: number;
    sentBy: number;
    senderName: string | null;
    date: string;
    content: string;
}

interface ChatProps {
    id: string;
    token: string;
    userId: number;
}

// ==================== AUTHENTICATION ====================

function ChatIndex() {
    const { id } = useParams();
    const { token, role, userId } = useAuth();

    const isPractitioner = role === "PRACTITIONER";
    const canAccessChat = isPractitioner || (role === "PATIENT" && String(userId) === id);

    if (!token) {
        return <Navigate to="/signin" replace />;
    }

    if (!id || !/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) ||
        Number(id) <= 0 || userId == null || !canAccessChat) {
        return <Navigate to="/unauthorized" replace />;
    }

    return (
        <div className="content">
            <div id="Header">
                {isPractitioner && (
                    <Link to="/patients">Back to List</Link>
                )}
                <Link to="/signout">Sign Out</Link>
                <Link to={`/patients/${id}`}>About Patient</Link>
            </div>

            {isPractitioner ? (
                <PatientSelector
                    key={String(userId)}
                    token={token}
                    patientId={id}
                />
            ) : (
                <h3>Conversation with your care team</h3>
            )}

            <PatientChat
                key={JSON.stringify([id, userId, role])}
                id={id}
                token={token}
                userId={Number(userId)}
            />
        </div>
    );
}

// ==================== ERROR HANDLING ====================

function responseError(response: Response): Error {
    if (response.status === 401) {
        return new Error("Session expired or invalid.");
    }

    if (response.status === 403) {
        return new Error("You do not have permission to access this resource.");
    }

    return new Error(`HTTP error: ${response.status}`);
}

// ==================== PATIENT SELECTOR ====================

function PatientSelector({ token, patientId }: {
    token: string;
    patientId: string;
}) {
    const navigate = useNavigate();
    const [patients, setPatients] = useState<PatientContact[]>([]);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError(null);
        setPatients([]);

        async function loadPatients() {
            try {
                const response = await fetch(`${PATIENTS_API}?page=${page}`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json"
                    },
                    signal: controller.signal
                });

                if (!response.ok) throw responseError(response);

                const data: PatientContact[] = await response.json();
                if (!controller.signal.aborted) setPatients(data);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error instanceof Error
                        ? error.message : "Unable to load patients.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadPatients();
        return () => controller.abort();
    }, [token, page]);

    return (
        <div className="PatientSelector">
            <label htmlFor="patientSelect">Select patient: </label>
            <select
                id="patientSelect"
                value={patientId}
                disabled={loading || error !== null}
                onChange={event => navigate(`/patients/${event.target.value}/chat`)}
            >
                {!patients.some(patient => String(patient.userId) === patientId) && (
                    <option value={patientId}>Current patient (ID: {patientId})</option>
                )}
                {patients.map(patient => (
                    <option key={patient.userId} value={patient.userId}>
                        {patient.name ?? `Patient ${patient.userId}`}
                        {patient.ssn ? ` (${patient.ssn})` : ""}
                    </option>
                ))}
            </select>

            <button type="button" disabled={loading || page === 0}
                    onClick={() => setPage(previous => Math.max(0, previous - 1))}>
                Previous
            </button>
            <button type="button" disabled={loading || error !== null || patients.length < PAGE_SIZE}
                    onClick={() => setPage(previous => previous + 1)}>
                Next
            </button>

            {loading && <p>Loading patients...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !error && patients.length === 0 && <p>No patients on this page.</p>}
        </div>
    );
}

// ==================== CHAT ====================

function PatientChat({ id, token, userId }: ChatProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [revision, setRevision] = useState(0);

    // ==================== GET MESSAGES ====================

    useEffect(() => {
        const controller = new AbortController();
        setError(null);

        async function loadMessages() {
            try {
                const response = await fetch(`${MESSAGES_API}/${id}`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json"
                    },
                    signal: controller.signal
                });

                if (!response.ok) throw responseError(response);

                const data: Message[] = await response.json();
                if (!controller.signal.aborted) setMessages(data);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error instanceof Error
                        ? error.message : "Unable to load messages.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadMessages();
        return () => controller.abort();
    }, [id, token, revision]);

    // ==================== SEND MESSAGE ====================

    async function sendMessage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (sending) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const message = String(formData.get("message") ?? "").trim();
        if (!message) return;

        setSending(true);
        setFormError(null);

        try {
            const response = await fetch(`${MESSAGES_API}/${id}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ message })
            });

            if (!response.ok) throw responseError(response);

            form.reset();
            setRevision(previous => previous + 1);
        } catch (error) {
            setFormError(error instanceof Error
                ? error.message : "Unable to send message.");
        } finally {
            setSending(false);
        }
    }

    // ==================== RENDER ====================

    if (error) {
        return (
            <div>
                <p role="alert">Error: {error}</p>
                <button type="button" onClick={() => {
                    setLoading(true);
                    setRevision(previous => previous + 1);
                }}>Retry</button>
            </div>
        );
    }

    if (loading) return <p>Loading messages...</p>;

    return (
        <>
            {formError && <p role="alert">{formError}</p>}

            <div>
                <form onSubmit={sendMessage} id="SendMessageForm">
                    <label htmlFor="message">Message</label>
                    <input type="text" name="message" id="message"
                           required disabled={sending} />
                    <input type="submit" value={sending ? "Sending..." : "Send"}
                           disabled={sending} />
                </form>
            </div>

            {messages.length === 0 && <p>No messages yet.</p>}
            <ul>
                {messages.slice().reverse().map(message => (
                    <li
                        key={message.messageId}
                        className={Number(message.sentBy) === userId
                            ? "myMessage"
                            : "yourMessage"}
                    >
                        <p>{message.content}</p>

                        <div>
                            <h4>{message.date}</h4>
                            <h4>
                                {message.senderName ?? `User ${message.sentBy}`}
                            </h4>
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
}

export default ChatIndex;
