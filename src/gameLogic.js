export function assignRoles(players) {
  const count = players.length;
  const roles = [];

  // 1 mafia per 4 players, minimum 1
  const mafiaCount = Math.max(1, Math.floor(count / 4));
  for (let i = 0; i < mafiaCount; i++) roles.push("mafia");

  roles.push("doctor");
  roles.push("watcher");

  // Fill the rest as villagers
  while (roles.length < count) roles.push("villager");

  // Shuffle
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }

  // Return players with roles attached
  return players.map((p, i) => ({ ...p, role: roles[i] }));
}

export function checkWinCondition(players) {
  const alive = players.filter(p => p.isAlive);
  const aliveMafia = alive.filter(p => p.role === "mafia");
  const aliveTown = alive.filter(p => p.role !== "mafia");

  if (aliveMafia.length === 0) return "town";
  if (aliveMafia.length >= aliveTown.length) return "mafia";
  return null;
}