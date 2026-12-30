import { LIA_ORIGIN } from "@/lib/referral";

type WalletLinkProps = {
  className?: string;
  onClick?: () => void;
  newTab?: boolean;
};

// Kontosidan hos LIA hanterar inloggningen själv. Skicka aldrig med tipskod eller bokningsuppgifter.
export function WalletLink({ className, onClick, newTab = false }: WalletLinkProps) {
  return (
    <a
      href={`${LIA_ORIGIN}/min-planbok`}
      referrerPolicy="no-referrer"
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      className={className}
      onClick={onClick}
    >
      Min plånbok{newTab ? " (öppnas i ny flik)" : null}
    </a>
  );
}
