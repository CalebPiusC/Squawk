import { useEffect, useState } from "react";
import { useInstallPrompt } from "../hooks/useInstallPrompt";

const SHOW_AFTER_MS = 20_000;

/**
 * Small dismissible install chip after 20s of use (spec Section 6.12).
 * On iOS there is no prompt event: show the 'Share > Add to Home Screen' hint.
 */
export default function InstallPrompt() {
  const { canInstall, ios, install, dismiss } = useInstallPrompt();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(id);
  }, []);

  if (!canInstall || !visible) return null;

  return (
    <div className="install-chip" role="status">
      <button
        type="button"
        className="install-chip__main"
        onClick={() => {
          if (ios) {
            dismiss(); // the hint has been seen; iOS installs via the Share menu
          } else {
            void install();
          }
        }}
      >
        {ios ? "Install: Share > Add to Home Screen" : "Install app"}
      </button>
      <button
        type="button"
        className="install-chip__close"
        aria-label="Dismiss install prompt"
        onClick={dismiss}
      >
        ✕
      </button>
    </div>
  );
}
