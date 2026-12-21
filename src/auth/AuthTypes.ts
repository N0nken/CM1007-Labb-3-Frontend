export type Role = "PATIENT" | "EMPLOYEE" | "PRACTITIONER";

export interface AuthRequest {
    ssn: string;
    password: string;
    role: Role;
}

export interface AuthResponse {
    token: string;
}

export interface JwtPayload {
    sub: string;
    role: Role;
    iat: number;
    exp: number;
}

export interface AuthenticatedUser {
    id: number;
    role: Role;
}