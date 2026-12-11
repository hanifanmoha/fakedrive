import type { ReactNode } from "react";

export default function Topbar({ driveId, right }: { driveId?: string; right?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1.5 13 7H9.5v4h-3V7H3z" />
              <rect x="2" y="12.5" width="12" height="2" rx="1" />
            </svg>
          </span>
          FakeDrive
          {driveId && (
            <>
              <span className="brand-sep" aria-hidden>/</span>
              <span className="brand-id">{driveId}</span>
            </>
          )}
        </div>
        {right}
      </div>
    </header>
  );
}
