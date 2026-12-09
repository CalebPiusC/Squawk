import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { AircraftInfo, PhotoInfo, RouteInfo } from "../types";
import { useAppStore } from "../store";
import { getAircraftInfo, getPhoto, getRoute } from "../lib/lookups";
import {
  formatAge,
  formatAltitude,
  formatDistance,
  formatHeading,
  formatSpeed,
  formatVerticalRate,
  squawkMeaning,
} from "../lib/format";
import { haversineNm, routeProgress } from "../lib/geo";
import Silhouettes from "./Silhouettes";
import { silhouetteKind } from "../lib/silhouette";

type Snap = "peek" | "half" | "full";

interface DetailsState {
  info: AircraftInfo | null | undefined; // undefined = still loading
  route: RouteInfo | null | undefined;
  photo: PhotoInfo | null | undefined;
}

const LOADING: DetailsState = { info: undefined, route: undefined, photo: undefined };

/** Progressive lookups: live stats show instantly, these fill in (spec 6.6).
 *  State only changes in async callbacks, never synchronously in the effect. */
function usePlaneDetails(
  hex: string | null,
  callsign: string,
  reg: string | undefined
): DetailsState {
  const setSelectedRoute = useAppStore((s) => s.setSelectedRoute);
  const [state, setState] = useState<DetailsState>(LOADING);

  useEffect(() => {
    if (!hex) return;
    let cancelled = false;
    const put = (patch: Partial<DetailsState>): void => {
      if (!cancelled) setState((s) => ({ ...s, ...patch }));
    };
    void getAircraftInfo(hex)
      .then((info) => put({ info }))
      .catch(() => put({ info: null }));
    if (callsign !== "") {
      void getRoute(callsign)
        .then((route) => {
          put({ route });
          setSelectedRoute(route);
        })
        .catch(() => put({ route: null }));
    }
    void getPhoto(hex, reg)
      .then((photo) => put({ photo }))
      .catch(() => put({ photo: null }));
    return () => {
      cancelled = true;
      setSelectedRoute(null);
    };
  }, [hex, callsign, reg, setSelectedRoute]);

  // A plane without callsign has no route (spec Section 11).
  return callsign === "" ? { ...state, route: null } : state;
}

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="stat">
      <span className="label">{label}</span>
      <span className="stat__value mono">{value}</span>
      {sub !== undefined && <span className="stat__sub">{sub}</span>}
    </div>
  );
}

/** Bottom sheet (< 768px) / right panel (>= 768px) with live plane details. */
export default function DetailsPanel() {
  const selectedHex = useAppStore((s) => s.selectedHex);
  const plane = useAppStore((s) =>
    s.selectedHex ? (s.planes.find((p) => p.hex === s.selectedHex) ?? null) : null
  );
  // Last known state: keeps the panel populated (with a 'Signal lost' tag)
  // for 60s after the plane leaves receiver coverage (Section 11).
  const snapshot = useAppStore((s) => s.selectedSnapshot);
  const units = useAppStore((s) => s.settings.units);
  const userLocation = useAppStore((s) => s.userLocation);
  const followMode = useAppStore((s) => s.followMode);
  const setFollowMode = useAppStore((s) => s.setFollowMode);
  const select = useAppStore((s) => s.select);
  const pushToast = useAppStore((s) => s.pushToast);

  const shown = plane ?? snapshot;
  const signalLost = selectedHex !== null && plane === null && snapshot !== null;

  const details = usePlaneDetails(
    selectedHex,
    shown?.callsign ?? "",
    shown?.reg
  );

  const [snap, setSnap] = useState<Snap>("half");
  const [drag, setDrag] = useState<number | null>(null);
  const dragStartRef = useRef<number | null>(null);
  const [photoBroken, setPhotoBroken] = useState(false);
  const [ageSec, setAgeSec] = useState(0);

  // Tick the 'Last update' readout every second (values live in state).
  useEffect(() => {
    if (!shown) return;
    const id = window.setInterval(() => {
      setAgeSec((Date.now() - shown.fetchedAt) / 1000 + shown.seenPosSec);
    }, 1000);
    return () => window.clearInterval(id);
  }, [shown]);

  // ----- photo with fallback chain (planespotters -> adsbdb -> silhouette) -----
  const photoCandidates: string[] = [];
  if (details.photo && !photoBroken) {
    photoCandidates.push(details.photo.url);
    if (details.photo.source !== "adsbdb" && details.info?.photoUrl) {
      photoCandidates.push(details.info.photoUrl);
    }
  }
  const photoUrl = photoCandidates[0];

  // ----- share -----
  const share = (): void => {
    if (!selectedHex) return;
    const url = `${window.location.origin}${window.location.pathname}?hex=${selectedHex}`;
    void navigator.clipboard
      ?.writeText(url)
      .then(() => pushToast("Link copied to clipboard"))
      .catch(() => pushToast("Could not copy the link"));
  };

  // ----- sheet dragging (mobile only) -----
  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (window.matchMedia("(min-width: 768px)").matches) return;
    dragStartRef.current = e.clientY;
    setDrag(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const start = dragStartRef.current;
    if (start === null) return;
    setDrag(e.clientY - start);
  };
  const onHandleUp = (): void => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    const delta = start === null ? 0 : (drag ?? 0);
    setDrag(null);
    // Settle to the nearest snap: drag up = taller, drag down = shorter.
    if (delta < -60) setSnap((s) => (s === "peek" ? "half" : "full"));
    else if (delta > 60) setSnap((s) => (s === "full" ? "half" : "peek"));
  };

  if (selectedHex === null || shown === null) {
    return <div className="details" aria-hidden="true" />;
  }

  const title =
    shown.callsign !== "" ? shown.callsign : (shown.reg ?? shown.hex);
  const heading = formatHeading(shown.track);
  const vs = formatVerticalRate(shown.vsFpm, units);
  const squawkInfo = squawkMeaning(shown.squawk);
  const distNm = userLocation
    ? haversineNm(userLocation.lat, userLocation.lon, shown.lat, shown.lon)
    : null;
  const o = details.route?.origin;
  const d = details.route?.destination;
  const progress =
    o && d ? routeProgress(o.lat, o.lon, d.lat, d.lon, shown.lat, shown.lon) : 0;
  const iata = (a: { iata?: string; icao?: string; name: string }): string =>
    a.iata ?? a.icao ?? a.name.slice(0, 3).toUpperCase();

  return (
    <aside
      className={`details details--open details--${snap}`}
      role="dialog"
      aria-label="Aircraft details"
      style={
        drag !== null
          ? {
              transition: "none",
              transform: `translateY(calc(var(--snap-y) + ${drag}px))`,
            }
          : undefined
      }
    >
      <div
        className="details__handle"
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        onPointerCancel={onHandleUp}
      >
        <div className="details__grabber" />
      </div>

      <div className="details__scroll">
        {/* 1. Photo */}
        <div className="photo">
          {details.photo === undefined ? (
            <div className="photo__skeleton" aria-label="Loading photo" />
          ) : photoUrl ? (
            <>
              <img
                className="photo__img"
                src={photoUrl}
                alt={`Photo of ${title}`}
                onError={() => setPhotoBroken(true)}
              />
              <p className="photo__credit">
                {details.photo?.link ? (
                  <a href={details.photo.link} target="_blank" rel="noreferrer">
                    {details.photo.credit}
                  </a>
                ) : (
                  details.photo?.credit
                )}
                {details.photo?.generic
                  ? " · Photo may show a similar aircraft"
                  : ""}
              </p>
            </>
          ) : (
            <>
              <Silhouettes kind={silhouetteKind(shown)} />
              <p className="photo__credit">No photo available</p>
            </>
          )}
        </div>

        {/* 2. Callsign */}
        <h2 className="callsign mono">{title}</h2>
        <p className="subline">
          {details.route?.airline ?? details.info?.owner ?? ""}
          {signalLost && <span className="tag tag--lost">Signal lost</span>}
          {shown.military && <span className="tag tag--mil">Military</span>}
          {shown.emergency && <span className="tag tag--danger">Emergency</span>}
        </p>

        {/* 3. Route */}
        {o && d ? (
          <div className="route">
            <div className="route__row">
              <span className="route__iata mono">{iata(o)}</span>
              <div className="route__bar" aria-hidden="true">
                <div
                  className="route__fill"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
                <div
                  className="route__plane"
                  style={{ left: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <span className="route__iata mono">{iata(d)}</span>
            </div>
            <div className="route__cities">
              <span>{o.city ?? o.name}</span>
              <span>{d.city ?? d.name}</span>
            </div>
          </div>
        ) : details.route === undefined ? (
          <p className="route__missing">Looking up route…</p>
        ) : (
          <p className="route__missing">Route unavailable</p>
        )}

        {/* 4. Chips */}
        <div className="chips">
          {details.info?.type ?? shown.type ? (
            <span className="chip mono">{details.info?.type ?? shown.type}</span>
          ) : null}
          {details.info?.registration ?? shown.reg ? (
            <span className="chip mono">
              {details.info?.registration ?? shown.reg}
            </span>
          ) : null}
          {details.info?.owner ? (
            <span className="chip">{details.info.owner}</span>
          ) : null}
          {details.info?.country ? (
            <span className="chip">{details.info.country}</span>
          ) : null}
          {shown.category ? (
            <span className="chip mono">Cat {shown.category}</span>
          ) : null}
        </div>

        {/* 5. Stats */}
        <div className="stats">
          <Stat
            label="Altitude"
            value={formatAltitude(shown.altFt, shown.onGround, units)}
          />
          <Stat label="Ground speed" value={formatSpeed(shown.gsKt, units)} />
          <Stat label="Heading" value={heading} />
          <Stat
            label="Vertical rate"
            value={vs.text}
            sub={
              vs.dir === "up" ? "Climbing" : vs.dir === "down" ? "Descending" : "Level"
            }
          />
          <Stat
            label="Squawk"
            value={shown.squawk ?? "—"}
            sub={squawkInfo ? `⚠ ${squawkInfo}` : undefined}
          />
          <Stat label="Status" value={shown.onGround ? "On ground" : "Airborne"} />
          {distNm !== null && (
            <Stat label="Distance from you" value={formatDistance(distNm, units)} />
          )}
          <Stat label="Last update" value={formatAge(ageSec)} />
        </div>

        {/* 6. Actions */}
        <div className="actions">
          <button
            type="button"
            className={followMode ? "btn btn--small btn--active" : "btn btn--small"}
            aria-pressed={followMode}
            onClick={() => setFollowMode(!followMode)}
          >
            {followMode ? "Following" : "Follow"}
          </button>
          <button type="button" className="btn btn--small btn--ghost" onClick={share}>
            Share
          </button>
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={() => select(null)}
          >
            Close
          </button>
        </div>
      </div>
    </aside>
  );
}
