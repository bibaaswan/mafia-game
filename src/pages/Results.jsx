import { deleteLobby } from "../lobbyService";
import "./Results.css"

export default function Results({ lobbyCode, lobbyData, players, onReturnHome }) {
  const winner = lobbyData?.winner;
  const isMafia = winner === "mafia";

  async function handleReturnHome() {
    if (lobbyData?.hostId) {
      await deleteLobby(lobbyCode);
    }
    onReturnHome();
  }

  return (
    <div className="results-div">
      <div className="left">
        <h1>{isMafia ? "🔪 MAFIA WINS." : "🏘️ TOWN WINS!"}</h1>
      <p>
        {isMafia
          ? "The mafia successfully took over the town."
          : "The town rooted out all the mafia."}
      </p>

      <div className="dark-container-div">
      <button
        onClick={handleReturnHome}
      >
        GO TO HOME
      </button>
      </div>
      </div>

      {/* Reveal all roles */}
      <div className="right">
        <h3>Roles revealed</h3>
      <ul>
        {players.map(p => (
          <li key={p.id}>
            <span style={{color: "white"}}>{p.displayName}: </span>
            <span style={{
              color: ["mafia"].includes(p.role) ? "#cd1e47" : "#27ae60",
            }}>
              {p.role}
            </span>
            {!p.isAlive && <span>💀</span>}
          </li>
        ))}
      </ul>
      </div>


    </div>
  );
}