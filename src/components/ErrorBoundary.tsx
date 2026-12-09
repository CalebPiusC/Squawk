import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Last-resort UI for unexpected crashes: never leave a blank screen
 * (spec Section 11). Shows the message and a Reload action.
 */
export default class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override render(): ReactNode {
    const { error } = this.state;
    if (error) {
      return (
        <div className="error-screen" role="alert">
          <p className="error-screen__title">Something went wrong.</p>
          <p className="error-screen__msg mono">
            {String(error.message ?? error)}
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
