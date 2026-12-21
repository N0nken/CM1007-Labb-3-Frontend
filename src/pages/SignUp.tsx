import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_USER;

function SignUp() {

    const navigate = useNavigate();

    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError(null);
        setLoading(true);

        const formData = new FormData(event.currentTarget);

        const ssn = String(formData.get("ssn") ?? "").trim();
        const password = String(formData.get("password") ?? "");
        const role = "PATIENT";

        try {

            if (!ssn || !password) {
                throw new Error("Please fill in all fields.");
            }

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    ssn,
                    password,
                    role
                })
            });

            if (!response.ok) {

                if (response.status === 409) {
                    throw new Error("User already exists.");
                }

                throw new Error(
                    `Registration failed: ${response.status}`
                );
            }

            navigate("/signin", { replace: true });

        } catch (error) {

            setError(
                error instanceof Error
                    ? error.message
                    : "Registration failed."
            );

        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="content">

            <form onSubmit={handleSubmit} id="sign_in_form">

                <h2>Sign Up</h2>

                {error && (
                    <p className="error">{error}</p>
                )}

                <label htmlFor="ssnInput">SSN</label>

                <input
                    type="text"
                    name="ssn"
                    id="ssnInput"
                    required
                />

                <label htmlFor="passwordInput">Password</label>

                <input
                    type="password"
                    name="password"
                    id="passwordInput"
                    autoComplete="new-password"
                    required
                />

                <input
                    type="submit"
                    value={loading ? "Creating account..." : "Sign Up"}
                    disabled={loading}
                />

            </form>

            <Link to="/signin">Sign in instead?</Link>

        </div>
    );
}

export default SignUp;