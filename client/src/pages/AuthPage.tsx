import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);

    try {
      if (mode === "login") {
        await login(String(form.get("email")), String(form.get("password")));
      } else {
        await register(String(form.get("name")), String(form.get("email")), String(form.get("password")));
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/" className="brand">
          <span className="brand-mark">CC</span>
          <span>
            <strong>CampusConnect AI</strong>
            <small>AI-Powered Campus & Career Growth Platform</small>
          </span>
        </Link>
        <h1>{mode === "login" ? "Welcome back" : "Create your student account"}</h1>
        <p>Use the demo account `student@campusconnect.ai` / `password123` or create a new student profile.</p>

        <form onSubmit={submit} className="form-stack">
          {mode === "register" && <input name="name" placeholder="Full name" required />}
          <input name="email" type="email" placeholder="Email address" defaultValue={mode === "login" ? "student@campusconnect.ai" : ""} required />
          <input name="password" type="password" placeholder="Password" defaultValue={mode === "login" ? "password123" : ""} required />
          {error && <div className="error-box">{error}</div>}
          <button className="primary-button full-width" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Login" : "Register"}
          </button>
        </form>

        <button className="text-button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "New here? Register instead" : "Already have an account? Login"}
        </button>
      </section>
    </main>
  );
}
