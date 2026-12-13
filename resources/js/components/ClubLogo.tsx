import { clubName } from '@/lib/club';
export default function ClubLogo({ className }: { className: string }) {
    return (
        <img
            src="/logo-mbd.jpg"
            alt={clubName}
            width={800}
            height={800}
            className={`club-logo shrink-0 ${className}`}
        />
    );
}
