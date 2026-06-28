import { db } from "./firebase";
import { doc, updateDoc, writeBatch, collection, getDocs, deleteDoc } from "firebase/firestore";
import { assignRoles } from "./gameLogic";
import { checkWinCondition } from "./gameLogic";

export async function resolveNight(lobbyCode, players, onGameEnd) {
    
    const mafiaPlayers = players.filter(p => p.role === "mafia" && p.isAlive);
    const doctor = players.find(p => p.role === "doctor" && p.isAlive);
    const watcher = players.find(p => p.role === "watcher" && p.isAlive);

      // Tally mafia votes — most voted target dies
    const voteCount = {};
    mafiaPlayers.forEach(p => {
        if (p.nightAction) {
        voteCount[p.nightAction] = (voteCount[p.nightAction] || 0) + 1;
        }
    });
    const mafiaTarget = Object.entries(voteCount)
        .sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    const doctorSave   = doctor?.nightAction ?? null;
    const watcherWatch = watcher?.nightAction ?? null;

    // Was the kill saved?
    const killed = mafiaTarget && mafiaTarget !== doctorSave ? mafiaTarget : null;

    // Watcher result — who visited the watched person?
    let watcherResult = null;
    if (watcherWatch) {
        const visitors = players.filter(p =>
        p.nightAction === watcherWatch && p.id !== watcherWatch && p.id !== watcher.id
        ).map(p => p.displayName);
        watcherResult = visitors.length > 0 ? visitors.join(", ") : "nobody";
    }

    // Apply everything in one batch
    const batch = writeBatch(db);

    // Kill the target if not saved
    if (killed) {
        batch.update(doc(db, "lobbies", lobbyCode, "players", killed), {
        isAlive: false
        });
    }

    // Clear everyone's night action
    players.forEach(p => {
        batch.update(doc(db, "lobbies", lobbyCode, "players", p.id), {
        nightAction: null
        });
    });

    // Write results and flip to day
    batch.update(doc(db, "lobbies", lobbyCode), {
        phase: "day",
        lastNightResults: {
        killed:        killed,
        savedByDoctor: killed === null && mafiaTarget !== null,
        watcherSaw:    watcherResult,
        watchedPlayer: watcherWatch
        }
    });

    await batch.commit();

    // Check win condition with updated alive status
    const updatedPlayers = players.map(p =>
        p.id === killed ? { ...p, isAlive: false } : p
    );
    const winner = checkWinCondition(updatedPlayers);
    if (winner) onGameEnd(winner);
}

export async function resolveDay(lobbyCode, lobbyData, players, onGameEnd) {
  // Tally votes
  const voteCounts = {};
  players.forEach(p => {
    if (p.isAlive && p.voteTarget) {
      voteCounts[p.voteTarget] = (voteCounts[p.voteTarget] || 0) + 1;
    }
  });

  // Most voted player is eliminated — ties go to no elimination
  const sorted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1]);
  const topVotes = sorted[0]?.[1] ?? 0;
  const topCandidates = sorted.filter(([, v]) => v === topVotes);
  const eliminated = topCandidates.length === 1 ? topCandidates[0][0] : null;

  const batch = writeBatch(db);

  // Eliminate the player if no tie
  if (eliminated) {
    batch.update(doc(db, "lobbies", lobbyCode, "players", eliminated), {
      isAlive: false
    });
  }

  // Clear all votes
  players.forEach(p => {
    batch.update(doc(db, "lobbies", lobbyCode, "players", p.id), {
      voteTarget: null
    });
  });

  // Flip to night, increment round
  batch.update(doc(db, "lobbies", lobbyCode), {
    phase: "night",
    round: (lobbyData?.round ?? 1) + 1,
    lastDayResults: {
      eliminated,
      tied: topCandidates.length > 1
    }
  });

  await batch.commit();

  // Check win condition
  const updatedPlayers = players.map(p =>
    p.id === eliminated ? { ...p, isAlive: false } : p
  );
  const winner = checkWinCondition(updatedPlayers);
  if (winner) onGameEnd(winner);
}

export async function startGame(lobbyCode, players) {
  const assigned = assignRoles(players);
  
  // writeBatch sends all writes at once atomically
  const batch = writeBatch(db);

  assigned.forEach(p => {
    batch.update(doc(db, "lobbies", lobbyCode, "players", p.id), {
      role: p.role
    });
  });

  batch.update(doc(db, "lobbies", lobbyCode), {
    status: "playing",
    phase: "night",
    round: 1,
    lastNightResults: null
  });

  await batch.commit();
  // Every client's onSnapshot listener in App.jsx will fire here
  // and lobbyData.status becomes "playing" → triggers setScreen("game")
}

export async function deleteLobby(lobbyCode) {
    const playersSnap = await getDocs(collection(db, "lobbies", lobbyCode, "players"));
    const messagesSnap = await getDocs(collection(db, "lobbies", lobbyCode, "messages"));

    playersSnap.forEach(p => deleteDoc(p.ref));
    messagesSnap.forEach(m => deleteDoc(m.ref));

    await deleteDoc(doc(db, "lobbies", lobbyCode));
}