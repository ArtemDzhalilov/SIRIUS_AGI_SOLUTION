import React from "react";


export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message ?? "Unknown frontend error",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="login-shell">
          <div className="login-card">
            <span className="eyebrow">Frontend Error</span>
            <h1>Интерфейс упал при рендере</h1>
            <p>{this.state.message}</p>
            <p>Попробуй обновить страницу. Если ошибка повторится, очисти `localStorage` для `localhost:3000`.</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
