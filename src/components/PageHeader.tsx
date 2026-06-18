import type { ReactNode } from "react";

interface PageHeaderProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export default function PageHeader({ icon, title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-vault-border px-5 py-4 md:px-7">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-lg border border-vault-border bg-vault-raised text-gold">
          {icon}
        </div>
        <div>
          <h1 className="font-display text-[17px] font-semibold tracking-wide text-vault-text">
            {title}
          </h1>
          {subtitle && <p className="text-[12px] text-vault-faint">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
