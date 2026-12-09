import { useEffect, useState } from "react";
import { ADSBDB_BASE, LIVE_PROVIDERS, MAP_STYLE_URL } from "../config";
import { probeReachable } from "../lib/net";

type Status = "checking" | "reachable" | "unreachable";

interface Row {
  label: string;
  status: Status;
}

const TARGETS: Array<{ label: string; url: string }> = [
  { label: "Map style + tiles (CARTO)", url: MAP_STYLE_URL },
  { label: `Live feed (${LIVE_PROVIDERS[0].base.split("//")[1].split("/")[0]})`, url: `${LIVE_PROVIDERS[0].base}/point/51.47/-0.45/50` },
  { label: `Live feed (${LIVE_PROVIDERS[1].base.split("//")[1].split("/")[0]})`, url: `${LIVE_PROVIDERS[1].base}/point/51.47/-0.45/50` },
  { label: `Details (${ADSBDB_BASE.split("//")[1].split("/")[0]})`, url: `${ADSBDB_BASE}/callsign/BAW123` },
];

/**
 * On-screen network check for the style-error state: tells the user (and
 * support) whether the data hosts are reachable and whether a
 * Content-Security-Policy is blocking the requests.
 */
export default function NetworkDiagnostics() {
  const [rows, setRows] = useState<Row[]>(
    TARGETS.map((t) => ({ label: t.label, status: "checking" }))
  );
  const [cspBlocked, setCspBlocked] = useState<string | null>(null);

  useEffect(() => {
    const onViolation = (e: Event): void => {
      const v = e as SecurityPolicyViolationEvent;
      setCspBlocked(v.violatedDirective || "connect-src");
    };
    document.addEventListener("securitypolicyviolation", onViolation);

    TARGETS.forEach((target, i) => {
      void probeReachable(target.url).then((ok) => {
        setRows((prev) =>
          prev.map((row, j) =>
            j === i ? { ...row, status: ok ? "reachable" : "unreachable" } : row
          )
        );
      });
    });

    return () => document.removeEventListener("securitypolicyviolation", onViolation);
  }, []);

  return (
    <div className="netcheck">
      <p className="label">Network check</p>
      <ul className="netcheck__list">
        {rows.map((row) => (
          <li key={row.label}>
            <span
              className={
                row.status === "reachable"
                  ? "netcheck__dot netcheck__dot--ok"
                  : row.status === "unreachable"
                    ? "netcheck__dot netcheck__dot--bad"
                    : "netcheck__dot"
              }
              aria-hidden="true"
            />
            <span>{row.label}</span>
            <span className="mono netcheck__status">{row.status}</span>
          </li>
        ))}
      </ul>
      <p className="netcheck__hint">
        {cspBlocked !== null ? (
          <>
            Blocked by the page&apos;s Content-Security-Policy ({cspBlocked}) —
            the preview environment is refusing external requests.
          </>
        ) : (
          <>
            If hosts are unreachable: the network, DNS, a firewall or a
            browser extension is blocking them. Try another connection (phone
            hotspot) or DevTools → Network for the exact error.
          </>
        )}
      </p>
    </div>
  );
}
