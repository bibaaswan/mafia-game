import { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, onSnapshot } from "firebase/firestore";
import NightAction from "../components/NightAction";
import DayVote from "../components/DayVote";
import { resolveNight, resolveDay } from "../lobbyService";
import Chat from "../components/Chat";
import "./Game.css"

export default function Game({ lobbyCode, lobbyData, currentUser, onGameEnd }) {
  const [players, setPlayers] = useState([]);

  const me = players.find(p => p.id === currentUser.uid);
  const phase = lobbyData?.phase;
  const alivePlayers = players.filter(p => p.isAlive);
  const deadPlayers = players.filter(p => !p.isAlive);
  const isHost = lobbyData?.hostId === currentUser.uid;
  const allActionsIn = players
    .filter(p => p.isAlive && p.role !== "villager")
    .every(p => p.nightAction);

  const allVotesIn = players
    .filter(p => p.isAlive)
    .every(p => p.voteTarget);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "lobbies", lobbyCode, "players"),
      snap => setPlayers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return unsub;
  }, [lobbyCode]);

  // Role styling
  const roleColors = {
    mafia: "#cd1e47",
    godfather: "#cd1e47",
    janitor: "#cd1e47",
    doctor: "#27ae60",
    watcher: "#27ae60",
    villager: "#27ae60",
    detective: "#27ae60",
    mayor: "#27ae60",
  };

  const roleDescriptions = {
    mafia:    "Kill one person each night. Stay hidden.",
    doctor:   "Protect one person each night from being killed.",
    watcher:  "Watch one person each night and see who visits them.",
    villager: "Find and vote out the mafia during the day."
  };

  if (players.length === 0) return <p>Loading...</p>;

  return (
    <div className="game-div">
      <div className="left-1">
        <h2 className="day-night-h2"style={{ margin: 0, color: phase === "night" ? "white" : "white" }}>
          {phase === "night" ? "🌙 NIGHT" : "☀️ DAY"} — ROUND <strong>{lobbyData?.round}</strong>
        </h2>

      {/* Your role card */}
      {me && (
        <div className="role-div" style={{"--role-color": roleColors[me.role]}}>
          <p style={{ margin: 0, fontSize: 20, color: "#c9c9c9" }}>Your role</p>
          <h2 style={{ color: roleColors[me.role], margin: "8px 0", textTransform: "capitalize" }}>
            {me.role}
          </h2>
          <p style={{ margin: 0, fontSize: 20, color: "#c9c9c9" }}>
            {roleDescriptions[me.role]}
          </p>
          {!me.isAlive && (
            <p style={{ marginTop: 8, color: "#e74c3c", fontWeight: "bold" }}>
              You are dead. Spectate silently.
            </p>
          )}
        </div>
      )}

      {/* Alive players */}
      <h3 className="list-heading">Alive ({alivePlayers.length})</h3>
      <ul className="dead-alive-list">
        {alivePlayers.map(p => (
          <li key={p.id} >
            <span>{p.displayName}</span>
            {p.id === lobbyData?.hostId && <span title="Host"> 🜲</span>}
            {p.id === currentUser.uid && (
              <span style={{ fontSize: 16, color: "#d95f7c" }}>             (you)</span>
            )}
          </li>
        ))}
      </ul>

      {/* Dead players */}
      {deadPlayers.length > 0 && (
        <>
          <h3 className="list-heading">Dead ({deadPlayers.length})</h3>
          <ul className="dead-alive-list">
            {deadPlayers.map(p => (
              <li key={p.id} style={{
                textDecoration: "line-through"
              }}>
                <span>💀 {p.displayName}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      </div>
      <div className="left-2">
      {phase === "night" && me && (
        <NightAction
            me={me}
            players={players}
            lobbyCode={lobbyCode}
        />
    )}
    {/* Night results from last night */}
    {lobbyData?.lastNightResults && phase === "day" && (
    <div style={{
        background: "#00000070",
        color: "white",
        padding: 16,
        borderRadius: 8,
        marginBottom: 24,
        textAlign: "center"
    }}>
        <h3 style={{ margin: "0 0 8px" }}>Last night...</h3>
        {lobbyData.lastNightResults.killed ? (
        <p>💀 {players.find(p => p.id === lobbyData.lastNightResults.killed)?.displayName} was killed.</p>
        ) : lobbyData.lastNightResults.savedByDoctor ? (
        <p style={{fontSize: 20}}>💉 Someone was attacked but the doctor saved them!</p>
        ) : (
        <p style={{fontSize: 20}}>😴 Nobody died last night.</p>
        )}
        {/* Only the watcher sees their result */}
        {me?.role === "watcher" && lobbyData.lastNightResults.watcherSaw && (
        <p style={{ color: "#ffffff", fontSize: 20}}>
            👁 You watched {players.find(p => p.id === lobbyData.lastNightResults.watchedPlayer)?.displayName} — visited by: {lobbyData.lastNightResults.watcherSaw}
        </p>
        )}
    </div>
    )}

    {/* Day results from last vote */}
{lobbyData?.lastDayResults && phase === "night" && (
  <div style={{
    display: "flex",
    flexDirection: "row",
    background: "#00000086",
    color: "white",
    padding: 16,
    marginBottom: 24,
    textAlign: "center",
    marginLeft: 20,
    marginRight: 20,
    justifyContent: "center",
  }}>
    <h3 style={{ margin: "0 0 8px" }}>Last vote...</h3>
    {lobbyData.lastDayResults.tied ? (
      <p style={{fontSize: 20}}>🤝 The vote was tied — nobody was eliminated.</p>
    ) : lobbyData.lastDayResults.eliminated ? (
      <p style={{fontSize: 20}}>{players.find(p => p.id === lobbyData.lastDayResults.eliminated)?.displayName} was voted out.</p>
    ) : (
      <p style={{fontSize: 20}}>Nobody was eliminated.</p>
    )}
  </div>
)}

{/* Day vote panel */}
{phase === "day" && me && (
  <DayVote
    me={me}
    players={players}
    lobbyCode={lobbyCode}
  />
)}

{/* Host resolve button for day */}
{isHost && phase === "day" && (
  <div className="dark-container-div">
    <p style={{ fontSize: 30, color: "#ffffff" }}>
      {allVotesIn
        ? "All votes in — ready to resolve."
        : "Waiting for votes..."}
    </p>
    <button
      onClick={() => resolveDay(lobbyCode, lobbyData, players, onGameEnd)}
      disabled={!allVotesIn}
    >
      RESOLVE VOTE
    </button>
  </div>
)}

    {/* Host resolve button — only at night when all actions are in */}
    {isHost && phase === "night" && (
    <div style={{ textAlign: "center", marginTop: 24 }}>
        <div className="dark-container-div">
        <p style={{ fontSize: 30, color: "#fff" }}>
        {allActionsIn
            ? "All actions in — ready to resolve."
            : "Waiting for night actions..."}
        </p>
        <button
            onClick={() => resolveNight(lobbyCode, players, onGameEnd)}
            disabled={!allActionsIn}
            className="end-night-button"
          >
            END NIGHT
          </button>
          </div>
    </div>
    )}

</div>
<div className="left-3">
<Chat
  lobbyCode={lobbyCode}
  me={me}
  phase={phase}
/>
</div>
        </div>
    );


}