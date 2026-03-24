// Multiplayer Game Portal Logic
// This script runs in game.html

// --- DOM Elements ---
const roomCodeElem = document.getElementById("mpGameRoomCode");
const statusElem = document.getElementById("mpGameStatus");
const moveArea = document.getElementById("mpGameMoveArea");
const resultElem = document.getElementById("mpGameResult");
const playersElem = document.getElementById("mpGamePlayers");
const leaveBtn = document.getElementById("mpGameLeaveBtn");
let scoreElem = document.getElementById("mpGameScore");
let rematchBtn = document.getElementById("mpGameRematchBtn");
let rematchDialog = null;
// Helper: Get player display name
function getPlayerName(player) {
  if (!player) return "Unknown";
  if (player.email) return player.email.split("@")[0];
  return player.email || "Unknown";
}

if (!scoreElem) {
  scoreElem = document.createElement("div");
  scoreElem.id = "mpGameScore";
  scoreElem.className = "mp-score-board";
  resultElem.parentNode.insertBefore(scoreElem, resultElem);
}
if (!rematchBtn) {
  rematchBtn = document.createElement("button");
  rematchBtn.id = "mpGameRematchBtn";
  rematchBtn.textContent = "Rematch";
  rematchBtn.style.display = "none";
  rematchBtn.className = "rematch-btn";
  resultElem.parentNode.appendChild(rematchBtn);
}

// --- Get room code and player role from URL ---
const urlParams = new URLSearchParams(window.location.search);
const roomCode = urlParams.get("room");
const playerRole = urlParams.get("role");

if (!roomCode || !playerRole) {
  statusElem.textContent = "Missing room info.";
  moveArea.style.display = "none";
} else {
  roomCodeElem.textContent = "Room Code: " + roomCode;
  moveArea.style.display = "block";
}

let myMove = null;
let opponentMove = null;
let myScore = 0;
let oppScore = 0;
let round = 1;
let unsubscribe = null;
let matchOver = false;
let lastPlayers = { player1: null, player2: null };
let lastRematchState = null;

// Listen to room state
function listenToRoom() {
  const roomRef = rtdb.ref("rooms/" + roomCode);
  roomRef.on("value", (snap) => {
    const room = snap.val();
    if (!room) {
      statusElem.textContent = "Room not found or closed.";
      moveArea.style.display = "none";
      return;
    }
    // --- Player leave detection ---
    if (lastPlayers.player1 && lastPlayers.player2) {
      // If opponent was present and now missing
      const oppRole = playerRole === "player1" ? "player2" : "player1";
      if (lastPlayers[oppRole] && !room[oppRole]) {
        const oppName = getPlayerName(lastPlayers[oppRole]);
        statusElem.textContent = `${oppName} has left the room.`;
        moveArea.style.display = "none";
        rematchBtn.style.display = "none";
        showNotification(
          `${oppName} has left the room. You are alone in this room.`,
        );
      }
    }
    lastPlayers.player1 = room.player1;
    lastPlayers.player2 = room.player2;

    // Show player info
    let p1 = room.player1 ? room.player1.email : "—";
    let p2 = room.player2 ? room.player2.email : "—";
    playersElem.textContent = `Player 1: ${p1} | Player 2: ${p2}`;
    // Score state
    myScore =
      room.scores && room.scores[playerRole] ? room.scores[playerRole] : 0;
    oppScore =
      room.scores &&
      room.scores[playerRole === "player1" ? "player2" : "player1"]
        ? room.scores[playerRole === "player1" ? "player2" : "player1"]
        : 0;
    round = room.round || 1;
    matchOver = room.state === "finished";
    scoreElem.textContent = `Score: You ${myScore} - ${oppScore} Opponent | Round: ${round}`;

    // --- Rematch request/response logic ---
    if (room.rematch) {
      // If opponent requested rematch and I haven't responded
      const oppRole = playerRole === "player1" ? "player2" : "player1";
      if (
        room.rematch.requestedBy === oppRole &&
        room.rematch.status === "pending" &&
        lastRematchState !== "pending"
      ) {
        showNotification(
          `${getPlayerName(room[oppRole])} requested a rematch!`,
        );
        showRematchDialog(room, oppRole);
      }
      // If I requested and opponent rejected
      if (
        room.rematch.requestedBy === playerRole &&
        room.rematch.status === "rejected" &&
        lastRematchState !== "rejected"
      ) {
        showNotification("Opponent rejected your rematch request.");
      }
      // If I requested and opponent accepted
      if (
        room.rematch.requestedBy === playerRole &&
        room.rematch.status === "accepted" &&
        lastRematchState !== "accepted"
      ) {
        showNotification(
          "Opponent accepted your rematch! Starting new match...",
        );
      }
      lastRematchState = room.rematch.status;
    } else {
      lastRematchState = null;
    }

    // Game state
    if (room.state === "waiting") {
      statusElem.textContent = "Waiting for opponent to join...";
      moveArea.style.display = "none";
      rematchBtn.style.display = "none";
    } else if (room.state === "playing") {
      statusElem.textContent = `Round ${round}: Choose your move!`;
      moveArea.style.display = "block";
      rematchBtn.style.display = "none";
      // Show moves if available
      const moves = room.moves || {};
      myMove = moves[playerRole] || null;
      opponentMove =
        moves[playerRole === "player1" ? "player2" : "player1"] || null;
      if (myMove) {
        statusElem.textContent = "Waiting for opponent move...";
        document
          .querySelectorAll(".mp-move-btn")
          .forEach((btn) => (btn.disabled = true));
      } else {
        document
          .querySelectorAll(".mp-move-btn")
          .forEach((btn) => (btn.disabled = false));
      }
      // If both moves are in, resolve round
      if (myMove && opponentMove) {
        const result = getResult(myMove, opponentMove);
        resultElem.textContent = result;
        // Update scores
        let newScores = { ...room.scores } || { player1: 0, player2: 0 };
        if (result === "You win!")
          newScores[playerRole] = (newScores[playerRole] || 0) + 1;
        if (result === "You lose!")
          newScores[playerRole === "player1" ? "player2" : "player1"] =
            (newScores[playerRole === "player1" ? "player2" : "player1"] || 0) +
            1;
        // Next round or finish
        let nextState = "playing";
        let nextRound = (room.round || 1) + 1;
        let winner = null;
        if (newScores[playerRole] === 5) {
          nextState = "finished";
          winner = playerRole;
        } else if (
          newScores[playerRole === "player1" ? "player2" : "player1"] === 5
        ) {
          nextState = "finished";
          winner = playerRole === "player1" ? "player2" : "player1";
        }
        setTimeout(() => {
          if (nextState === "finished") {
            roomRef.update({
              state: "finished",
              scores: newScores,
              winner: winner,
              moves: {},
              round: nextRound,
              rematch: null,
            });
          } else {
            roomRef.update({
              moves: {},
              scores: newScores,
              round: nextRound,
              rematch: null,
            });
          }
        }, 1200);
      }
    } else if (room.state === "finished") {
      let winnerText =
        room.winner === playerRole
          ? "You won the match!"
          : room.winner
            ? "Opponent won the match!"
            : "Game finished!";
      statusElem.textContent = winnerText;
      moveArea.style.display = "none";
      rematchBtn.style.display = "block";
    }
  });
  unsubscribe = () => roomRef.off();
}

// Move button logic
if (moveArea) {
  moveArea.addEventListener("click", async (e) => {
    if (!e.target.classList.contains("mp-move-btn")) return;
    if (matchOver) return;
    const move = e.target.getAttribute("data-move");
    if (!move) return;
    // Write move to room
    const movesRef = rtdb.ref(`rooms/${roomCode}/moves/${playerRole}`);
    await movesRef.set(move);
  });
}

// Rematch button logic
if (rematchBtn) {
  rematchBtn.addEventListener("click", async () => {
    // Request rematch
    const roomRef = rtdb.ref("rooms/" + roomCode);
    await roomRef.update({
      rematch: { requestedBy: playerRole, status: "pending" },
    });
    rematchBtn.style.display = "none";
    showNotification("Rematch request sent. Waiting for opponent...");
  });
}

// Show rematch dialog to accept/reject
function showRematchDialog(room, oppRole) {
  if (rematchDialog) rematchDialog.remove();
  rematchDialog = document.createElement("div");
  rematchDialog.style.position = "fixed";
  rematchDialog.style.top = "0";
  rematchDialog.style.left = "0";
  rematchDialog.style.width = "100vw";
  rematchDialog.style.height = "100vh";
  rematchDialog.style.background = "rgba(0,0,0,0.45)";
  rematchDialog.style.display = "flex";
  rematchDialog.style.alignItems = "center";
  rematchDialog.style.justifyContent = "center";
  rematchDialog.style.zIndex = "9999";
  rematchDialog.innerHTML = `<div style='background:#fff;padding:2em 2.5em;border-radius:18px;box-shadow:0 4px 24px #0003;text-align:center;max-width:90vw;'>
    <h2 style='margin-bottom:1em;'>Rematch Requested</h2>
    <p style='margin-bottom:1.5em;'>${getPlayerName(room[oppRole])} wants a rematch. Accept?</p>
    <button id='acceptRematchBtn' style='margin-right:1.5em;padding:0.6em 2em;border-radius:12px;background:#22c55e;color:#fff;font-weight:700;border:none;font-size:1.1em;cursor:pointer;'>Accept</button>
    <button id='rejectRematchBtn' style='padding:0.6em 2em;border-radius:12px;background:#ef4444;color:#fff;font-weight:700;border:none;font-size:1.1em;cursor:pointer;'>Cancel</button>
  </div>`;
  document.body.appendChild(rematchDialog);
  document.getElementById("acceptRematchBtn").onclick = async () => {
    const roomRef = rtdb.ref("rooms/" + roomCode);
    await roomRef.update({
      rematch: { requestedBy: oppRole, status: "accepted" },
      state: "playing",
      moves: {},
      scores: { player1: 0, player2: 0 },
      round: 1,
      winner: null,
    });
    rematchDialog.remove();
    showNotification("Rematch accepted! Starting new match...");
  };
  document.getElementById("rejectRematchBtn").onclick = async () => {
    const roomRef = rtdb.ref("rooms/" + roomCode);
    await roomRef.update({
      rematch: { requestedBy: oppRole, status: "rejected" },
    });
    rematchDialog.remove();
    showNotification("You rejected the rematch.");
  };
}

// Show notification
function showNotification(msg) {
  let notif = document.createElement("div");
  notif.className = "mp-notification";
  notif.textContent = msg;
  document.body.appendChild(notif);
  setTimeout(() => notif.remove(), 3500);
}

// Result logic
function getResult(my, opp) {
  if (my === opp) return "It's a tie!";
  if (
    (my === "rock" && opp === "scissors") ||
    (my === "paper" && opp === "rock") ||
    (my === "scissors" && opp === "paper")
  ) {
    return "You win!";
  }
  return "You lose!";
}

// Leave room logic
if (leaveBtn) {
  leaveBtn.addEventListener("click", async () => {
    // Remove this player from the room in the database
    const roomRef = rtdb.ref("rooms/" + roomCode);
    const snap = await roomRef.once("value");
    const room = snap.val();
    if (room) {
      // Remove player1 or player2
      const updates = {};
      updates[playerRole] = null;
      // Set a flag to notify the other player
      updates["lastLeft"] = playerRole;
      await roomRef.update(updates);
    }
    if (unsubscribe) unsubscribe();
    window.location.href = "index.html";
  });
}

// Start listening
if (roomCode && playerRole) listenToRoom();
