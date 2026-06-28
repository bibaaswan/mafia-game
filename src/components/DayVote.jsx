import { useState } from "react";
import { db } from "../firebase";
import { doc, updateDoc } from "firebase/firestore";

export default function DayVote({ me, players, lobbyCode }) {
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const validTargets = players.filter(p => p.isAlive && p.id !== me.id);

  // Tally current votes to show live vote counts
  const voteCounts = {};
  players.forEach(p => {
    if (p.voteTarget) {
      voteCounts[p.voteTarget] = (voteCounts[p.voteTarget] || 0) + 1;
    }
  });

  async function submitVote() {
    if (!selected) return;
    await updateDoc(doc(db, "lobbies", lobbyCode, "players", me.id), {
      voteTarget: selected
    });
    setSubmitted(true);
  }

  if (!me.isAlive) return (
    <div style={{ textAlign: "center", color: "#888", marginTop: 24 }}>
      <p>You are dead. You cannot vote.</p>
    </div>
  );

  return (
    <div style={{ marginTop: 24 }}>
      <h3>Vote to eliminate</h3>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {validTargets.map(p => (
          <li
            key={p.id}
            onClick={() => !submitted && setSelected(p.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 12px",
              marginBottom: 8, 
              marginLeft: 20,
              marginRight: 40,
              border: `2px solid ${selected === p.id ? "#cd1e47" : "#dddddd00"}`,
              background: "black",
              cursor: submitted ? "default" : "pointer",
              fontSize: 25,
              color: "white"
            }}
          >
            <span>{p.displayName}</span>

            {/* Live vote count */}
            {voteCounts[p.id] > 0 && (
              <span style={{
                marginLeft: "auto",
                background: "#cd1e47",
                color: "white",
                borderRadius: 12,
                padding: "2px 8px",
                fontSize: 12
              }}>
                {voteCounts[p.id]} vote{voteCounts[p.id] > 1 ? "s" : ""}
              </span>
            )}

            {selected === p.id && !voteCounts[p.id] && (
              <span style={{ marginLeft: "auto" }}>✓</span>
            )}
          </li>
        ))}
      </ul>

      {!submitted ? (
        <div className="dark-container-div">
        <button
          onClick={submitVote}
          disabled={!selected}>
          Confirm vote
        </button>
        </div>
      ) : (
        <div style={{
          textAlign: "center",
          padding: 12,
          background: "#000000dd",
          marginLeft: 20,
          marginRight: 40,
          marginTop: 20,
          color: "#cd1e47",
          fontSize: 20
        }}>
           Vote submitted. Waiting for others...
        </div>
      )}
    </div>
  );
}