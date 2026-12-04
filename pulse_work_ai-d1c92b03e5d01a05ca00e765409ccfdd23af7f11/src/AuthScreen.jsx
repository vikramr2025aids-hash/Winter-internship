import { useState } from "react";
import { Activity } from "lucide-react";
import { authRequest } from "./auth.js";

export default function AuthScreen({ onAuthenticated, initialError = "" }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [submitting, setSubmitting] = useState(false);
  const registering = mode === "register";

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await authRequest(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(registering ? { name, email, password } : { email, password }),
      });
      onAuthenticated(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const changeMode = () => {
    setMode(registering ? "login" : "register");
    setError("");
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="brand auth-brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark"><Activity size={20} strokeWidth={2.5} /></span>
          <span>pulseworks<span className="brand-ai"> AI</span></span>
        </a>
        <div className="auth-heading">
          <h1 id="auth-title">{registering ? "Create your account" : "Welcome back"}</h1>
          <p>{registering ? "Start collaborating with your team." : "Sign in to continue to your workspace."}</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {registering && (
            <label className="form-field">
              <span>Name</span>
              <input autoComplete="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
          )}
          <label className="form-field">
            <span>Email</span>
            <input autoComplete="email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input autoComplete={registering ? "new-password" : "current-password"} type="password" required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? "Please wait..." : registering ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          {registering ? "Already have an account?" : "New to PulseWorks?"}
          <button type="button" onClick={changeMode}>{registering ? "Sign in" : "Create account"}</button>
        </p>
        {registering && <p className="auth-role-note">New accounts are created with the Member role.</p>}
      </section>
    </main>
  );
}
