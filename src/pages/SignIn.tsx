import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import type { FormEvent } from "react";
import { authenticate } from "../auth/AuthService";
import "../styles/sign_in.css";
import "../index.css";
import { useAuth } from "../auth/AuthContext";
import { decodeToken } from "../auth/JwtUtil";
import { API_CONFIG } from "../apiConfig";


function SignIn() {

    const [error, setError] = useState("");
    const { login } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");

        const formData = new FormData(event.currentTarget);

        const ssn = String(formData.get("ssn") ?? "");
        const password = String(formData.get("password") ?? "");
        const role = formData.get("role");

        if (!ssn || !password) {
            setError("Please fill in all fields");
            return;
        }

        if (
            role !== "PATIENT" &&
            role !== "EMPLOYEE" &&
            role !== "PRACTITIONER"
        ) {
            setError("Please select a valid role");
            return;
        }

        try {
            const response = await authenticate({
                ssn,
                password,
                role
            });

            login(response.token);

            const payload = decodeToken(response.token);


            switch (payload.role) {
                case "PATIENT":
                    navigate(`/patients/${payload.sub}`, { replace: true });
                    break;

                case "PRACTITIONER":
                    navigate("/patients", { replace: true });
                    break;

                case "EMPLOYEE":
                    navigate("/unauthorized", { replace: true });
                    break;

                default:
                    navigate("/unauthorized", { replace: true });
            }

        } catch (error) {
            console.log("API CONFIG:", API_CONFIG);
            console.log("USER SERVICE:", import.meta.env.VITE_USER_SERVICE_URL);
            setError("Authentication failed");
            console.error(error);
        }
    }

    return (
        <div className="content">
            <form onSubmit={handleSubmit} id="sign_in_form">
                <h2>Sign In</h2>

                {error && <p className="error">{error}</p>}

                <label htmlFor="ssnInput">SSN</label>
                <input
                    type="text"
                    name="ssn"
                    id="ssnInput"
                />

                <label htmlFor="passwordInput">Password</label>
                <input
                    type="password"
                    name="password"
                    id="passwordInput"
                />

                <div>
                    <label htmlFor="Role1">Patient</label>
                    <input
                        type="radio"
                        name="role"
                        id="Role1"
                        value="PATIENT"
                    />

                    <label htmlFor="Role2">Practitioner</label>
                    <input
                        type="radio"
                        name="role"
                        id="Role2"
                        value="PRACTITIONER"
                    />

                    <label htmlFor="Role3">Other Employee</label>
                    <input
                        type="radio"
                        name="role"
                        id="Role3"
                        value="EMPLOYEE"
                    />
                </div>

                <input type="submit" value="Sign In" />
            </form>

            <Link to="/signup">Sign up instead?</Link>
        </div>
    );
}

export default SignIn;