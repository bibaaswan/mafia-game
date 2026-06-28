import { useState } from "react";
import { db } from "../firebase";
import { doc, updateDoc } from "firebase/firestore";
import "./NightAction.css"

export default function NightAction({ me, players, lobbyCode }) {
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  // Only alive players, excluding yourself as a target
  // Mafia can't kill other mafia
  const validTargets = players.filter(p => {
    if (!p.isAlive) return false;
    if (p.id === me.id) return false;
    if (me.role === "mafia" && p.role === "mafia") return false;
    return true;
  });

  // Other mafia members (only relevant for mafia role)
  const mafiaTeam = players.filter(p => p.role === "mafia" && p.id !== me.id);

  async function submitAction() {
    if (!selected) return;
    await updateDoc(doc(db, "lobbies", lobbyCode, "players", me.id), {
      nightAction: selected
    });
    setSubmitted(true);
  }

  if (!me.isAlive) return (
    <div style={{ textAlign: "center", color: "#ffffff", marginTop: 24, fontSize: 20 }}>
      <p>You are dead. Watch the night unfold.</p>
    </div>
  );

  if (me.role === "villager") return (
    <div style={{ textAlign: "center", marginTop: 24 }}>
      <p style={{color: "white", fontSize: 30}}>You have no night action.</p>
      <p style={{ color: "#cd1e47", fontSize: 20 }}>Wait for morning...</p>
    </div>
  );

  return (
    <div style={{ marginTop: 24 }}>

      {/* Show mafia their team */}
      {me.role === "mafia" && mafiaTeam.length > 0 && (
        <div style={{
          background: "#2d0000",
          color: "#ff6b6b",
          padding: 12,
          borderRadius: 8,
          marginBottom: 16,
          fontSize: 14
        }}>
          <strong>Your mafia team:</strong>{" "}
          {mafiaTeam.map(p => p.displayName).join(", ")}
        </div>
      )}

      {/* Action prompt */}
      <h3>
        {me.role === "mafia"   && "Choose someone to kill"}
        {me.role === "doctor"  && "Choose someone to protect"}
        {me.role === "watcher" && "Choose someone to watch"}
      </h3>

      {/* Target list */}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {validTargets.map(p => (
          <li
            key={p.id}
            onClick={() => !submitted && setSelected(p.id)}
            className="choice-list-element"
            // style={{
            //   display: "flex",
            //   alignItems: "center",
            //   gap: 10,
            //   padding: "10px 12px",
            //   marginBottom: 8,
            //   borderRadius: 8,
            //   border: `3px solid ${selected === p.id ? "#4c4f64" : "#16171D"}`,
            //   background: selected === p.id ? "#16171D" : "#16171D",
            //   cursor: submitted ? "default" : "pointer"
            // }}
          >
            <span>{p.displayName}</span>
            {selected === p.id && <span style={{ marginLeft: "auto" }}> ✓</span>}
          </li>
        ))}
      </ul>

      {/* Submit */}
      {!submitted ? (
        <div className="dark-container-div">
        <button
          onClick={submitAction}
          disabled={!selected}
        >
          Confirm
        </button>
        </div>
      ) : (
        <div style={{
          textAlign: "center",
          padding: 12,
          background: "#f0fff4",
          borderRadius: 8,
          color: "#27ae60"
        }}>
           Action submitted. Waiting for others...
        </div>
      )}

    </div>
  );
}