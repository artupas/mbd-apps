export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'coach';
    coach_id: number | null;
}

export interface SharedProps {
    [key: string]: unknown;
    auth: {
        user: AuthUser | null;
    };
    flash: {
        success?: string | null;
        error?: string | null;
    };
}

export interface AgeGroupOption {
    id: number;
    name: string;
    min_age?: number;
    max_age?: number;
}
