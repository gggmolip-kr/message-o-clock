import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** deploymentId 등 Toss 프레임워크 에러 시 대체 렌더링 (Toss Provider 없이 App만) */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const msg = this.state.error.message ?? "";
      const isDeploymentIdError = msg.includes("deploymentId") && msg.includes("constant handler");
      if (isDeploymentIdError && this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          style={{
            minHeight: "100vh",
            padding: 24,
            backgroundColor: "#17171C",
            color: "#FFFFFF",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <h2 style={{ color: "#F04452", marginBottom: 12 }}>오류가 발생했어요</h2>
          <pre
            style={{
              fontSize: 12,
              color: "#9E9EA7",
              overflow: "auto",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {this.state.error.message}
          </pre>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            style={{
              marginTop: 16,
              padding: "12px 20px",
              backgroundColor: "#F04452",
              color: "#FFF",
              border: "none",
              borderRadius: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            다시 시도
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
