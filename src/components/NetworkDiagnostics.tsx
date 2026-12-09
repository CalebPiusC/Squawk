import { useEffect, useState } from "react";
import { ADSBDB_BASE, LIVE_PROVIDERS, MAP_STYLE_URL } from "../config";
import { probeReachable } from "../lib/net";

type Status = "checking" | "reachable" | "unreachable";

interface Row {
  label: string;
  status: Status;
}

const TARGETS: Array<{ label: string; url: string }> = [
  { label: "Control: raw internet (Cloudflare)", url: "https://1.1.1.1/cdn-cgi/trace" },
  { label: "Control: DNS + internet (google)", url: "https://www.google.com/generate_204" },
  { label: "Map style + tiles (CARTO)", url: MAP_STYLE_URL },
  { label: `Live feed (${LIVE_PROVIDERS[0].base.split("//")[1].split("/")[0]})`, url: `${LIVE_PROVIDERS[0].base}/point/51.47/-0.45/50` },
  { label: `Live feed (${LIVE_PROVIDERS[1].base.split("//")[1].split("/")[0]})`, url: `${LIVE_PROVIDERS[1].base}/point/51.47/-0.45/50` },
  { label: `Details (${ADSBDB_BASE.split("//")[1].split("/")[0]})`, url: `${ADSBDB_BASE}/callsign/BAW123` },
];

const CONTROL_COUNT = 2;

/**
 * On-screen network check (style-error screen and Settings): probes generic
 * internet controls plus every data host, and detects Content-Security-Policy
 * blocking, so the cause of unreachable hosts is visible in one screenshot.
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

  const controlOk = rows
    .slice(0, CONTROL_COUNT)
    .some((r) => r.status === "reachable");
  const appRows = rows.slice(CONTROL_COUNT);
  const anyAppBad = appRows.some((r) => r.status === "unreachable");
  const anyAppOk = appRows.some((r) => r.status === "reachable");
  const allChecked = rows.every((r) => r.status !== "checking");

  let hint =
    "Probing hosts… results appear within a few seconds.";
  if (cspBlocked !== null) {
    hint = `Blocked by the page's Content-Security-Policy (${cspBlocked}) — the preview environment is refusing external requests. The app will work when deployed (e.g. Vercel) or opened outside this sandbox.`;
  } else if (allChecked && !controlOk) {
    hint =
      "This page cannot reach the internet at all. Either the connection is down or the preview environment sandboxes requests. The app will work when deployed (e.g. Vercel) or opened outside this sandbox.";
  } else if (allChecked && controlOk && anyAppBad) {
    hint = anyAppOk
      ? "General internet works but some data hosts are blocked — a DNS filter, firewall or browser extension. Try a phone hotspot, another browser, or disable extensions."
      : "General internet works but the data hosts are blocked — a DNS filter, firewall or browser extension is filtering them. Try a phone hotspot, another browser, or disable extensions.";
  } else if (allChecked && anyAppOk && !anyAppBad) {
    hint = "All hosts reachable — if the map is still empty, press Retry or reload the page.";
  }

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
      <p className="netcheck__hint">{hint}</p>
    </div>
  );
}
