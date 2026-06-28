import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection, onSnapshot, doc, deleteDoc, getDocs
} from "firebase/firestore";
import { startGame } from "../lobbyService";
import "./Lobby.css"

export default function Lobby({ lobbyCode, lobbyData, currentUser, onGameStart, onLeave }) {
  const [players, setPlayers] = useState([]);
  const isHost = lobbyData?.hostId === currentUser.uid;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "lobbies", lobbyCode, "players"),
      snap => setPlayers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return unsub;
  }, [lobbyCode]);

  function copyCode() {
    navigator.clipboard.writeText(lobbyCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000); // resets after 2 seconds
}

  async function leaveLobby() {
    if (isHost) {
      // Host leaving — delete everything
      const playersSnap = await getDocs(collection(db, "lobbies", lobbyCode, "players"));
      playersSnap.forEach(p => deleteDoc(p.ref));
      await deleteDoc(doc(db, "lobbies", lobbyCode));
    } else {
      // Regular player — just remove yourself
      await deleteDoc(doc(db, "lobbies", lobbyCode, "players", currentUser.uid));
    }
    onLeave();
  }

  return (
    <div className="lobby-div">
      <div className="left-side">
        <div className="dark-container-div">
          <h2>ROOM CODE: <strong>{lobbyCode}</strong></h2>
          <button onClick={copyCode}>
            {copied ? "done" : "copy"}
          </button>
        </div>

      {isHost ? (
        <div className="dark-container-div">
          {players.length >= 4
            ? <button onClick={() => startGame(lobbyCode, players)}>Start game</button>
            : <p>Need at least 4 players ({4 - players.length} more needed)</p>
          }
          <button onClick={leaveLobby}>Delete room</button>
        </div>
      ) : (
        <div>
          <p style={{marginBottom: 20}}>Waiting for host to start...</p>
        <div className="dark-container-div">
          <button onClick={leaveLobby}>Leave room</button>
        </div>
        </div>
      )}

      </div>
            <div className="right-side">
        <h3>Players ({players.length})</h3>
      <ul style={{ listStyle: "none" }}>
        {players.map(p => (
          <li key={p.id}>
            {p.displayName}
            {p.id === lobbyData?.hostId && "   🜲"}
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}