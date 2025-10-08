import React, { useEffect, useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { loadProgress, markAttempt, advance } from "../store/progress";
import CameraLesson from "../components/CameraLesson.jsx";

export default function Learn() {
  const { isAuthenticated, user, loginWithRedirect } = useAuth0();
  const [p, setP] = useState(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (user?.email) setP(loadProgress(user.email));
  }, [isAuthenticated, user?.email]);

  if (!isAuthenticated) {
    return (
      <div className="card">
        <p>Please log in to learn.</p>
        <button className="btn" onClick={() => loginWithRedirect()}>
          Login
        </button>
      </div>
    );
  }

  if (!p) return <div className="card">Loading…</div>;

  const onStable = async ({ guess /*, sim */ }) => {
    const correct = guess === p.current;

    // record attempt
    const np = markAttempt(user.email, correct);
    setP(np);

    if (correct) {
      alert("✅ Correct!");
      const np2 = await advance(user.email);
      setP(np2);
      setAttempts(0);
    } else {
      const a = attempts + 1;
      setAttempts(a);
      if (a >= 2) {
        alert(`Answer: ${p.current}`);
        const np2 = await advance(user.email);
        setP(np2);
        setAttempts(0);
      }
    }
  };

  return (
    <div className="grid">
      <div
        className="card"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
      >
        <div>
          <div style={{ opacity: 0.7 }}>Learning</div>
          <div style={{ fontSize: 32, fontWeight: 900 }}>{p.current}</div>
        </div>
        <div>
          Attempts: <b>{attempts}</b>/2
        </div>
      </div>
      <CameraLesson target={p.current} onStable={onStable} />
    </div>
  );
}
