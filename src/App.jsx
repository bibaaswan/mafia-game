import { useState, useEffect } from "react";
import { auth, db } from "./firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { doc, setDoc, getDoc, collection, onSnapshot, deleteDoc, updateDoc } from "firebase/firestore";
import Lobby from "./pages/Lobby";
import Game from "./pages/Game";
import Results from "./pages/Results";
import "./App.css"


export default function App() {
  const [user, setUser] = useState(null);
  const [nickname, setNickname] = useState("");
  const [nicknameInput, setNicknameInput] = useState("");
  const [screen, setScreen] = useState("loading");
  const [code, setCode] = useState("");
  const [lobbyCode, setLobbyCode] = useState(null);
  const [lobbyData, setLobbyData] = useState(null);
  const [error, setError] = useState("");
  const [players, setPlayers] = useState([]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setScreen(u ? "home" : "login");
    });
    return unsub;
  }, []);

  // Lobby listener — fires whenever lobbyCode is set
  useEffect(() => {
    if (!lobbyCode) return;
    const unsub = onSnapshot(doc(db, "lobbies", lobbyCode), snap => {
      setLobbyData({ id: snap.id, ...snap.data() });
    });
    return unsub;
  }, [lobbyCode]);

  
  useEffect(() => {
    if (lobbyData?.status === "playing" && screen === "lobby") {
      setScreen("game");
    }
  }, [lobbyData?.status]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser(u);
        setNickname("");           // ← clear previous nickname
        setNicknameInput("");      // ← clear the input too
        setScreen("nickname");     // ← always show nickname screen
      } else {
        setUser(null);
        setScreen("login");
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    // runs when the component unmounts (refresh, tab close, navigate away)
    return () => {
      if (!user || !lobbyCode) return;
      deleteDoc(doc(db, "lobbies", lobbyCode, "players", user.uid));
    };
  }, [user, lobbyCode]);

  useEffect(() => {
  if (!lobbyCode) return;
  
  const unsubLobby = onSnapshot(doc(db, "lobbies", lobbyCode), snap => {
    if (!snap.exists()) {
      // Lobby was deleted (host left) — go home
      setLobbyCode(null);
      setScreen("home");
      return;
    }
    setLobbyData({ id: snap.id, ...snap.data() });
  });

  const unsubPlayers = onSnapshot(
    collection(db, "lobbies", lobbyCode, "players"),
    snap => setPlayers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  );

  return () => {
    unsubLobby();
    unsubPlayers();
  };
}, [lobbyCode]);

useEffect(() => {
  if (lobbyData?.status === "ended" && screen === "game") {
    setScreen("results");
  }
}, [lobbyData?.status]);



  async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }

  function logout() {
    signOut(auth);
    setLobbyCode(null);
    setLobbyData(null);
    setNickname("")
    setNicknameInput("")
    setScreen("login")
  }

  async function handleCreate() {
    setError("");
    const newCode = Math.random().toString(36).substring(2, 7).toUpperCase();
    await setDoc(doc(db, "lobbies", newCode), {
      hostId: user.uid,
      status: "waiting",
      createdAt: new Date()
    });
    await setDoc(doc(db, "lobbies", newCode, "players", user.uid), {
      displayName: nickname,
      isAlive: true,
      isReady: false,
      role: null
    });
    setLobbyCode(newCode);
    setScreen("lobby"); // ← this is what was missing
  }

  async function handleJoin() {
    setError("");
    if (code.length < 5) return setError("Enter a valid code");
    const lobbySnap = await getDoc(doc(db, "lobbies", code));
    if (!lobbySnap.exists()) return setError("Room not found");
    if (lobbySnap.data().status !== "waiting") return setError("Game already started");

    await setDoc(doc(db, "lobbies", code, "players", user.uid), {
      displayName: nickname,
      photoURL: user.photoURL,
      isAlive: true,
      isReady: false,
      role: null
    });
    setLobbyCode(code);
    setScreen("lobby"); // ← and this
  }

  function saveNickname() {
    const name = nicknameInput.trim();
    if (name.length < 2) return;
    setNickname(name);
    setScreen("home");
}



  // --- Screens ---

  if (screen === "loading") return <p>Loading...</p>;

  if (screen === "login") return (
    <div className="login-div">
      <h1>M A F I A</h1>
      <button onClick={loginWithGoogle}>SIGN IN WITH GOOGLE</button>
    </div>
  );

  if (screen === "nickname") return (
  <div className="nickname-div">
    <h2>CHOOSE A NICKNAME</h2>
    <p style={{ color: "white" }}>This is how others will see you.</p>
    <div className="dark-container-div">
          <input
      placeholder="ENTER NICKNAME..."
      value={nicknameInput}
      onChange={e => setNicknameInput(e.target.value)}
      onKeyDown={e => e.key === "Enter" && saveNickname()}
    />
    <button
      onClick={saveNickname}
      disabled={nicknameInput.trim().length < 2}
    >
      ➤
    </button>
    </div>

  </div>
);

  if (screen === "home") return (
    <div className="home-div">
      <h2>Hi, {nickname}.</h2>
      <div className="dark-container-div"><button onClick={handleCreate}>CREATE ROOM</button>
      <p>  or  </p>
        <input
        placeholder="ROOM CODE"
        value={code}
        onChange={e => setCode(e.target.value.toUpperCase())}
      />
      <button onClick={handleJoin}>JOIN ROOM</button>
      </div>
      
      {error && <p style={{ color: "#cd1e47" }}>{error}</p>}
      <p>—— or ——</p>
      <div className="dark-container-div"><button onClick={logout}>LOG OUT</button></div>
    </div>
  );

  if (screen === "lobby") return (
    <Lobby
      lobbyCode={lobbyCode}
      lobbyData={lobbyData}
      currentUser={user}
      onGameStart={() => setScreen("game")}
      onLeave={() => {         // ← add this
        setLobbyCode(null);
        setScreen("home");
      }}
    />
  );

  if (screen === "game") return (
    <Game
    lobbyCode={lobbyCode}
    lobbyData={lobbyData}
    currentUser={user}
    onGameEnd={async (winner) => {
      // Write winner to Firestore — status listener handles navigation
      await updateDoc(doc(db, "lobbies", lobbyCode), {
        status: "ended",
        winner
      });
    }}
  />
  );

  if (screen === "results") return (
  <Results
    lobbyCode={lobbyCode}
    lobbyData={lobbyData}
    players={players}
    onReturnHome={() => {
      setLobbyCode(null);
      setLobbyData(null);
      setPlayers([]);
      setScreen("home");
    }}
  />
);

}