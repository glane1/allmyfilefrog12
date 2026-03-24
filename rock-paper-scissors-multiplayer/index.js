// 1. DECLARE ALL VARIABLES FIRST
const loadingOverlay = document.getElementById("loadingOverlay");
const authOverlay = document.getElementById("authOverlay");
const logoutBtn = document.getElementById("logoutBtn");
const userGreeting = document.getElementById("userGreeting");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authSubmit = document.getElementById("authSubmit");
const authToggle = document.getElementById("authToggle");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const authLoader = document.getElementById("authLoader");
const authContent = document.getElementById("authContent");
const emailInput = document.getElementById("email");
let isLoginMode = true; // Moved from line 75 to the top
const matchStatus = document.getElementById("statusText");
// Add this line with your other variable declarations

// Multiplayer dashboard elements
const multiplayerBtn = document.getElementById("multiplayerBtn");
const multiplayerDashboard = document.getElementById("multiplayerDashboard");
const backToMainBtn = document.getElementById("backToMainBtn");
const mainContainer = document.querySelector("main.container");

// Multiplayer room controls
const createRoomBtn = document.getElementById("createRoomBtn");
const joinRoomBtn = document.getElementById("joinRoomBtn");
const joinRoomCodeInput = document.getElementById("joinRoomCode");

// Multiplayer state
let currentRoomCode = null;
let currentPlayerRole = null; // 'player1' or 'player2'
let roomListener = null;

// Utility: Generate a 6-character room code
function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Create Room
if (createRoomBtn) {
  createRoomBtn.addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return alert("You must be logged in!");
    const code = generateRoomCode();
    const roomRef = rtdb.ref("rooms/" + code);
    await roomRef.set({
      player1: { uid: user.uid, email: user.email },
      player2: null,
      state: "waiting",
      moves: {},
      createdAt: Date.now(),
    });
    currentRoomCode = code;
    currentPlayerRole = "player1";
    // Show the room code in the dashboard
    let codeElem = document.getElementById("mpRoomCodeDisplay");
    if (!codeElem) {
      codeElem = document.createElement("div");
      codeElem.id = "mpRoomCodeDisplay";
      codeElem.style.margin = "1em 0";
      codeElem.style.fontWeight = "bold";
      codeElem.style.fontSize = "1.2em";
      multiplayerDashboard.insertBefore(
        codeElem,
        multiplayerDashboard.children[1],
      );
    }
    codeElem.textContent =
      "Room Code: " + code + " (share this with your friend)";
    // Redirect to game portal after short delay
    setTimeout(() => {
      window.location.href = `game.html?room=${code}&role=player1`;
    }, 1200);
  });
}

// Join Room
if (joinRoomBtn) {
  joinRoomBtn.addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return alert("You must be logged in!");
    const code = (joinRoomCodeInput.value || "").toUpperCase().trim();
    if (!code) return alert("Enter a room code!");
    const roomRef = rtdb.ref("rooms/" + code);
    const snap = await roomRef.once("value");
    const room = snap.val();
    if (!room) return alert("Room not found!");
    if (room.player2 && room.player2.uid) return alert("Room is full!");
    await roomRef.update({
      player2: { uid: user.uid, email: user.email },
      state: "playing",
    });
    currentRoomCode = code;
    currentPlayerRole = "player2";
    // Redirect to game portal immediately
    window.location.href = `game.html?room=${code}&role=player2`;
  });
}

// Listen to room state and update UI
function listenToRoom(code) {
  if (roomListener) roomListener.off();
  const roomRef = rtdb.ref("rooms/" + code);
  roomListener = roomRef;
  roomRef.on("value", (snap) => {
    const room = snap.val();
    if (!room) return;
    // Show current state in multiplayer dashboard
    let status = "";
    if (room.state === "waiting") {
      status = "Waiting for opponent to join...";
    } else if (room.state === "playing") {
      status = "Opponent joined! Ready to play.";
    } else if (room.state === "finished") {
      status = "Game finished!";
    }
    // Display status in dashboard
    let statusElem = document.getElementById("mpRoomStatus");
    if (!statusElem) {
      statusElem = document.createElement("div");
      statusElem.id = "mpRoomStatus";
      multiplayerDashboard.appendChild(statusElem);
    }
    statusElem.textContent = "Room: " + code + " | " + status;
    // TODO: Add move selection and result logic here
  });
}

// Add event listeners for multiplayer navigation
if (multiplayerBtn && multiplayerDashboard && mainContainer) {
  multiplayerBtn.addEventListener("click", () => {
    // Hide main game UI except header, show multiplayer dashboard
    multiplayerDashboard.style.display = "block";
    // Hide choices, score, etc. (all siblings after multiplayerDashboard)
    document
      .querySelectorAll(
        ".mode-selector, .choices, #playerDisplay, #computerDisplay, #resultDisplay, #statusText, .score-board, #streakDisplay, #resetBtn",
      )
      .forEach((el) => {
        if (el) el.style.display = "none";
      });
  });
}

if (backToMainBtn && multiplayerDashboard && mainContainer) {
  backToMainBtn.addEventListener("click", () => {
    multiplayerDashboard.style.display = "none";
    document
      .querySelectorAll(
        ".mode-selector, .choices, #playerDisplay, #computerDisplay, #resultDisplay, #statusText, .score-board, #streakDisplay, #resetBtn",
      )
      .forEach((el) => {
        if (el) el.style.display = "";
      });
  });
}
// 1. Password Visibility Toggle
togglePassword.addEventListener("click", () => {
  const type =
    passwordInput.getAttribute("type") === "password" ? "text" : "password";
  passwordInput.setAttribute("type", type);
  togglePassword.textContent = type === "password" ? "👁️" : "🙈";
});

// 2. Clear Inputs on Toggle (Modified existing authToggle listener)
authToggle.addEventListener("click", () => {
  isLoginMode = !isLoginMode;

  // Clear the fields
  emailInput.value = "";
  passwordInput.value = "";
  passwordInput.setAttribute("type", "password"); // Reset eye icon state
  togglePassword.textContent = "👁️";

  authTitle.textContent = isLoginMode ? "Login to Play" : "Create Account";
  authSubmit.textContent = isLoginMode ? "Login" : "Register";
  authToggle.innerHTML = isLoginMode
    ? "Don't have an account? <span>Register</span>"
    : "Already have an account? <span>Login</span>";
});

// 3. Loading Spinner Logic
function showLoader(show) {
  authLoader.style.display = show ? "block" : "none";
  authContent.style.display = show ? "none" : "block";
}

// Update your existing Form Submit to use the loader
authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = emailInput.value;
  const password = passwordInput.value;

  // 1. Show loading
  if (loadingOverlay) loadingOverlay.style.display = "flex";

  if (isLoginMode) {
    auth.signInWithEmailAndPassword(email, password).catch((error) => {
      // 2. HIDE LOADING IF LOGIN FAILS (The Fix)
      if (loadingOverlay) loadingOverlay.style.display = "none";
      alert("Login Error: " + error.message);
    });
  } else {
    auth.createUserWithEmailAndPassword(email, password).catch((error) => {
      // 3. HIDE LOADING IF REGISTRATION FAILS (The Fix)
      if (loadingOverlay) loadingOverlay.style.display = "none";
      alert("Registration Error: " + error.message);
    });
  }
});

// --- 2. The Auth Listener (The "Brain" of your login/logout) ---
auth.onAuthStateChanged((user) => {
  // ALWAYS hide loading as soon as Firebase gives us an answer
  if (loadingOverlay) loadingOverlay.style.display = "none";

  if (user) {
    console.log("User active:", user.email);

    // UI logic for Login
    if (authOverlay) authOverlay.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "block";

    const username = user.email.split("@")[0];
    if (userGreeting) userGreeting.textContent = `Hello, ${username}! 👋`;

    // Database & Extra Features
    rtdb.ref(`users/${user.uid}`).update({
      email: user.email,
      lastLogin: new Date().toISOString(),
    });

    checkAdminStatus(user.uid);
    if (typeof loadMatchHistory === "function") {
      loadMatchHistory(user.uid);
    }
  } else {
    console.log("User signed out.");

    // 1. CLEAR THE INPUT FIELDS (The Fix)
    if (emailInput) emailInput.value = "";
    if (passwordInput) passwordInput.value = "";

    // UI logic for Logout
    if (authOverlay) authOverlay.style.display = "flex";
    if (logoutBtn) logoutBtn.style.display = "none";
    if (userGreeting) userGreeting.textContent = "";

    // Hide Admin Button if it exists
    const adminBtn = document.getElementById("adminBtn");
    if (adminBtn) adminBtn.style.display = "none";
  }
});

/*
// Add this inside your auth state listener
auth.onAuthStateChanged((user) => {
  if (user) {
    checkAdminStatus(user.uid);
    // ... your existing login logic
    authOverlay.style.display = "none";
    logoutBtn.style.display = "block";

    // Extract name from email (e.g., "john.doe" from john.doe@email.com)
    const username = user.email.split("@")[0];
    userGreeting.textContent = `Hello, ${username}! 👋`;

    console.log("Welcome:", user.email);
  } else {
    authOverlay.style.display = "flex";
    logoutBtn.style.display = "none";
    userGreeting.textContent = ""; // Clear greeting on logout
  }
});

async function checkAdminStatus(uid) {
  // Realtime Database uses .ref() and .once('value')
  rtdb.ref("admins/" + uid).once("value", (snapshot) => {
    if (snapshot.exists() && snapshot.val().isAdmin) {
      document.getElementById("adminBtn").style.display = "flex";
    }
  });
}
*/

function openAdminPortal() {
  document.getElementById("adminModal").style.display = "block";
  loadUserManagement();
}
/*
async function loadUserManagement() {
  const userListDiv = document.getElementById("userList");
  const totalPlayersSpan = document.getElementById("totalPlayers");
  userListDiv.innerHTML = "Loading players...";

  // 1. Get all match history to find active UIDs
  rtdb.ref("matchHistory").once("value", async (snapshot) => {
    userListDiv.innerHTML = "";
    if (!snapshot.exists()) {
      userListDiv.innerHTML = "No player data found.";
      return;
    }

    const allHistory = snapshot.val();
    const uids = Object.keys(allHistory);
    totalPlayersSpan.textContent = uids.length;

    // 2. Loop through each UID to get their email
    for (const uid of uids) {
      const userSnap = await rtdb.ref(`users/${uid}`).once("value");
      const userData = userSnap.val();
      const email = userData ? userData.email : "Unknown User";

      const userCard = document.createElement("div");
      userCard.className = "admin-user-card";
      userCard.style =
        "display: flex; justify-content: space-between; margin-bottom: 10px; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 8px;";

      userCard.innerHTML = `
        <span>${email}</span>
        <div>
          <button onclick="viewPlayerHistory('${uid}', '${email}')" style="background: #4caf50; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">View History</button>
        </div>
      `;
      userListDiv.appendChild(userCard);
    }
  });
}
*/

// Function for Admin to view a specific player's history
function viewPlayerHistory(uid, email) {
  rtdb.ref(`matchHistory/${uid}`).once("value", (snapshot) => {
    if (!snapshot.exists()) {
      alert(`No history found for ${email}`);
      return;
    }

    const history = snapshot.val();
    let historyText = `Match History for ${email}:\n\n`;

    // Map mode keys to user-friendly names
    const modeMap = {
      normal: "Normal",
      intermediate: "Intermediate",
      hard: "Hard",
    };

    Object.values(history)
      .reverse()
      .forEach((match) => {
        const result = match.result || "Unknown";
        const modeKey = match.mode;
        const mode = modeMap[modeKey] || (modeKey ? modeKey : "Unknown");
        const date = match.timestamp
          ? new Date(match.timestamp).toLocaleDateString()
          : "N/A";
        historyText += `Result: ${result} | Mode: ${mode} | Date: ${date}\n`;
      });

    alert(historyText); // You can replace this with a prettier modal later!
  });
}

/*
async function loadUserManagement() {
  const userListDiv = document.getElementById("userList");
  userListDiv.innerHTML = "Loading players...";

  // Fetch users from your 'users' collection
  const snapshot = await db.collection("users").get();
  userListDiv.innerHTML = "";

  snapshot.forEach((doc) => {
    const userData = doc.data();
    userListDiv.innerHTML += `
      <div class="admin-user-card">
        <span>${userData.username || "Anonymous"}</span>
        <span>Score: ${userData.highScore || 0}</span>
        <button onclick="resetUserScore('${doc.id}')">Reset</button>
      </div>
    `;
  });
}
*/
/*
auth.onAuthStateChanged((user) => {
  showLoader(false);
  if (user) {
    authOverlay.style.display = "none";
    logoutBtn.style.display = "block";

    // Extract name from email (e.g., "john.doe" from john.doe@email.com)
    const username = user.email.split("@")[0];
    userGreeting.textContent = `Hello, ${username}! 👋`;

    console.log("Welcome:", user.email);
  } else {
    authOverlay.style.display = "flex";
    logoutBtn.style.display = "none";
    userGreeting.textContent = ""; // Clear greeting on logout
  }
});
*/

// --- 3. The Logout Button with Confirmation ---
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to log out?")) {
      // Show loading immediately so user knows it's working
      if (loadingOverlay) loadingOverlay.style.display = "flex";

      auth.signOut().catch((error) => {
        // If logout fails, hide loading so they aren't stuck
        if (loadingOverlay) loadingOverlay.style.display = "none";
        alert("Logout failed: " + error.message);
      });
    }
  });
}

/*
// Optimized Logout Logic
logoutBtn.addEventListener("click", () => {
  loadingOverlay.style.display = "flex"; // Show loading while signing out
  auth
    .signOut()
    .then(() => {
      console.log("Logged out successfully");
    })
    .catch((error) => {
      loadingOverlay.style.display = "none";
      alert("Error logging out: " + error.message);
    });
});
*/

const choices = ["rock", "paper", "scissors"];

const playerDisplay = document.getElementById("playerDisplay");
const computerDisplay = document.getElementById("computerDisplay");
const resultDisplay = document.getElementById("resultDisplay");
const playerScoreDisplay = document.getElementById("playerScoreDisplay");
const computerScoreDisplay = document.getElementById("computerScoreDisplay");
const streakDisplay = document.getElementById("streakDisplay");
const resetBtn = document.getElementById("resetBtn");
const helpModal = document.getElementById("helpModal");

const modeButtons = document.querySelectorAll(".mode-btn");
const modeProbLabel = document.getElementById("modeProbLabel");

const scores = {
  normal: {
    player: 0,
    computer: 0,
    result: "",
    status: "",
    rematch: "none",
    streak: 0,
    pChoice: "PLAYER: —",
    cChoice: "COMPUTER: —",
  },
  intermediate: {
    player: 0,
    computer: 0,
    result: "",
    status: "",
    rematch: "none",
    streak: 0,
    pChoice: "PLAYER: —",
    cChoice: "COMPUTER: —",
  },
  hard: {
    player: 0,
    computer: 0,
    result: "",
    status: "",
    rematch: "none",
    streak: 0,
    pChoice: "PLAYER: —",
    cChoice: "COMPUTER: —",
  },
};

let currentMode = "normal";

let aiWinProb = 0.4;

let playerScore = 0;
let computerScore = 0;

let winStreak = 0;

let isGameOver = false;

function openHelp() {
  helpModal.style.display = "flex";
}

function closeHelp() {
  helpModal.style.display = "none";
}

window.onclick = function (event) {
  if (event.target == helpModal) closeHelp();
};

function moveThatBeats(move) {
  if (move === "rock") return "paper";
  if (move === "paper") return "scissors";
  return "rock";
}

function updateMode() {}

function setMode(mode) {
  if (!mode || mode === currentMode) return;

  scores[currentMode] = {
    player: playerScore,
    computer: computerScore,
    result: resultDisplay.textContent,
    status: matchStatus.textContent,
    rematch: resetBtn.style.display,
    streak: winStreak,
    pChoice: playerDisplay.textContent,
    cChoice: computerDisplay.textContent,
  };

  modeButtons.forEach((btn) => {
    const m = btn.dataset.mode;
    const active = m === mode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });

  currentMode = mode;
  const state = scores[currentMode];

  playerScore = state.player;
  computerScore = state.computer;
  winStreak = state.streak;

  playerScoreDisplay.textContent = playerScore;
  computerScoreDisplay.textContent = computerScore;
  resultDisplay.textContent = state.result;
  matchStatus.textContent = state.status;
  resetBtn.style.display = state.rematch;
  playerDisplay.textContent = state.pChoice;
  computerDisplay.textContent = state.cChoice;

  isGameOver = playerScore === 5 || computerScore === 5;
  toggleButtons(isGameOver);

  if (currentMode === "intermediate") aiWinProb = 0.55;
  else if (currentMode === "hard") aiWinProb = 0.7;
  else aiWinProb = 0.4;

  if (modeProbLabel)
    modeProbLabel.textContent = `~${Math.round(aiWinProb * 100)}%`;

  updateStreakUI();
}

if (modeButtons && modeButtons.length) {
  modeButtons.forEach((btn) =>
    btn.addEventListener("click", () => setMode(btn.dataset.mode)),
  );
  setMode(currentMode);
}

function playGame(playerChoice) {
  if (isGameOver) return;

  resultDisplay.textContent = "THINKING...";
  resultDisplay.classList.remove("greenText", "redText");
  resultDisplay.classList.add("shaking");
  toggleButtons(true);

  setTimeout(() => {
    resultDisplay.classList.remove("shaking");

    let computerChoice;
    const winningMove = moveThatBeats(playerChoice);

    if (Math.random() < aiWinProb) {
      computerChoice = winningMove;
    } else {
      const other = choices.filter((c) => c !== winningMove);
      computerChoice = other[Math.floor(Math.random() * other.length)];
    }

    let result;
    if (playerChoice === computerChoice) {
      result = "IT'S A TIE!";
      winStreak = 0;
    } else {
      switch (playerChoice) {
        case "rock":
          result = computerChoice === "scissors" ? "YOU WIN!" : "YOU LOSE!";
          break;
        case "paper":
          result = computerChoice === "rock" ? "YOU WIN!" : "YOU LOSE!";
          break;
        case "scissors":
          result = computerChoice === "paper" ? "YOU WIN!" : "YOU LOSE!";
          break;
      }
    }

    playerDisplay.textContent = `PLAYER: ${playerChoice.toUpperCase()}`;
    computerDisplay.textContent = `COMPUTER: ${computerChoice.toUpperCase()}`;
    resultDisplay.textContent = result;

    if (result === "YOU WIN!") {
      resultDisplay.classList.add("greenText");
      playerScore++;
      winStreak++;
      playerScoreDisplay.textContent = playerScore;
    } else if (result === "YOU LOSE!") {
      resultDisplay.classList.add("redText");
      computerScore++;
      winStreak = 0;
      computerScoreDisplay.textContent = computerScore;
    } else {
      winStreak = 0;
    }

    scores[currentMode].player = playerScore;
    scores[currentMode].computer = computerScore;

    updateStreakUI();
    checkMatchWinner();

    if (!isGameOver) toggleButtons(false);
  }, 700);
}

function updateStreakUI() {
  streakDisplay.textContent =
    winStreak >= 2 ? `🔥 ${winStreak} WIN STREAK` : "";
}

function checkMatchWinner() {
  // Use 'matchStatus' (the variable you declared at the top)
  if (!matchStatus) {
    console.error("Error: Could not find the statusText element in HTML.");
    return;
  }

  if (playerScore === 5 || computerScore === 5) {
    const finalResult = playerScore === 5 ? "WIN" : "LOSS";
    isGameOver = true;

    matchStatus.textContent =
      playerScore === 5
        ? "🏆 YOU WON THE MATCH!"
        : "💀 COMPUTER WON THE MATCH!";

    saveMatch(finalResult);

    // Safely show rematch button only when someone reaches 5 points
    const resetBtn = document.getElementById("resetBtn");
    if (resetBtn && (playerScore === 5 || computerScore === 5)) {
      resetBtn.style.display = "block";
      resetBtn.removeAttribute("style");
      resetBtn.style.display = "block";
    }

    toggleButtons(true);
  }
}

/*
function checkMatchWinner() {
  // Check if statusText exists to avoid the error you just saw
  if (!statusText) {
    console.error("Error: Could not find the statusText element in HTML.");
    return;
  }

  if (playerScore === 5 || computerScore === 5) {
    const finalResult = playerScore === 5 ? "WIN" : "LOSS";
    isGameOver = true;

    // Update the UI
    statusText.textContent =
      playerScore === 5
        ? "🏆 YOU WON THE MATCH!"
        : "💀 COMPUTER WON THE MATCH!";

    // Save the match to Realtime Database
    saveMatch(finalResult);

    // Show the REMATCH button
    const resetBtn = document.getElementById("resetBtn");
    if (resetBtn) resetBtn.style.display = "block";

    toggleButtons(true);
  }
}
*/
/*
// UPDATE EXISTING checkMatchWinner()
function checkMatchWinner() {
  if (playerScore === 5 || computerScore === 5) {
    isGameOver = true;
    const winner = playerScore === 5 ? "player" : "computer";

    matchStatus.textContent =
      winner === "player" ? "🏆 CHAMPION!" : "💀 DEFEATED!";
    resetBtn.style.display = "block";
    toggleButtons(true);

    // Trigger the save to Firestore
    saveMatchToFirestore(winner);
  }
}
*/

function toggleButtons(disabled) {
  document
    .querySelectorAll(".choice-btn")
    .forEach((btn) => (btn.disabled = disabled));
}

function resetGame() {
  playerScore = 0;
  computerScore = 0;
  winStreak = 0;
  isGameOver = false;

  scores[currentMode].player = 0;
  scores[currentMode].computer = 0;

  playerScoreDisplay.textContent = 0;
  computerScoreDisplay.textContent = 0;
  resultDisplay.textContent = "";

  // Use the correct variable name here
  matchStatus.textContent = "Choose your weapon!";

  streakDisplay.textContent = "";
  playerDisplay.textContent = "PLAYER: —";
  computerDisplay.textContent = "COMPUTER: —";

  // Make sure rematch button is hidden - use both style attribute and variable
  resetBtn.style.display = "none";
  resetBtn.setAttribute("style", "display: none !important;");

  isGameOver = false;
  toggleButtons(false);
}

/*
function resetGame() {
  playerScore = 0;
  computerScore = 0;
  winStreak = 0;
  isGameOver = false;

  scores[currentMode].player = 0;
  scores[currentMode].computer = 0;

  playerScoreDisplay.textContent = 0;
  computerScoreDisplay.textContent = 0;
  resultDisplay.textContent = "";
  matchStatus.textContent = "";
  streakDisplay.textContent = "";
  playerDisplay.textContent = "PLAYER: —";
  computerDisplay.textContent = "COMPUTER: —";

  resetBtn.style.display = "none";
  toggleButtons(false);
}
*/

// --- REPLACE YOUR OLD saveMatch WITH THIS ONE ---
function saveMatch(result) {
  const user = auth.currentUser;
  if (!user) return;

  const matchData = {
    result: result,
    timestamp: Date.now(),
    score: playerScore + "-" + computerScore,
  };

  // Saves to Realtime Database 'matchHistory' node
  rtdb.ref("matchHistory/" + user.uid).push(matchData);
}

/*
// SAVE DATA TO FIRESTORE
async function saveMatchToFirestore(winner) {
  const user = auth.currentUser;
  if (!user) return;

  try {
    await db.collection("matchHistory").add({
      uid: user.uid,
      playerScore: playerScore,
      computerScore: computerScore,
      result: winner === "player" ? "WIN" : "LOSS",
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    });
    console.log("Match saved!");
  } catch (error) {
    console.error("Error saving match:", error);
  }
}
*/

// FETCH DATA FROM REALTIME DATABASE (rtdb)
async function openHistory() {
  const modal = document.getElementById("historyModal");
  const list = document.getElementById("historyList");
  modal.style.display = "flex";
  list.innerHTML = "<p>Loading match history...</p>";

  const user = auth.currentUser;
  if (!user) {
    list.innerHTML = "<p>Please login to view history.</p>";
    return;
  }

  try {
    // Fetch last 10 matches from rtdb
    const snapshot = await rtdb
      .ref("matchHistory/" + user.uid)
      .limitToLast(10)
      .once("value");

    list.innerHTML = "";
    const data = snapshot.val();

    if (!data) {
      list.innerHTML = "<p>No matches played yet!</p>";
      return;
    }

    // RTDB returns an object, so we convert to array and reverse for "newest first"
    const matches = Object.values(data).reverse();

    matches.forEach((match) => {
      const date = new Date(match.timestamp).toLocaleDateString();
      const item = document.createElement("div");

      // Apply CSS classes based on the result
      const resultClass =
        match.result === "WIN" ? "history-win" : "history-loss";
      item.className = `history-item ${resultClass}`;

      item.innerHTML = `
        <div>
          <strong>${match.result}</strong><br>
          <span class="history-date">${date}</span>
        </div>
        <div>${match.score}</div>
      `;
      list.appendChild(item);
    });
  } catch (error) {
    console.error("History Error:", error);
    list.innerHTML = "<p>Error loading history.</p>";
  }
}

// Add this function to index.js (e.g., near the openHistory function)
function loadMatchHistory(uid) {
  rtdb
    .ref(`matchHistory/${uid}`)
    .limitToLast(10)
    .on(
      "value",
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          console.log("Match history pre-loaded for user:", uid);
          // You can use this to update a global variable or
          // a small "Recent Games" preview on the main dashboard if desired.
        }
      },
      (error) => {
        console.error("Error pre-loading history:", error);
      },
    );
}

/*
// FETCH DATA FROM FIRESTORE
async function openHistory() {
  const modal = document.getElementById("historyModal");
  const list = document.getElementById("historyList");
  modal.style.display = "flex";
  list.innerHTML = "<p>Loading...</p>";

  const user = auth.currentUser;
  if (!user) return;

  try {
    const snapshot = await db
      .collection("matchHistory")
      .where("uid", "==", user.uid)
      .orderBy("timestamp", "desc")
      .limit(10) // Show last 10 matches
      .get();

    list.innerHTML = "";
    if (snapshot.empty) {
      list.innerHTML = "<p>No matches played yet!</p>";
      return;
    }

    snapshot.forEach((doc) => {
      const data = doc.data();
      const date = data.timestamp
        ? data.timestamp.toDate().toLocaleDateString()
        : "Just now";
      const item = document.createElement("div");
      item.className = `history-item ${data.result === "WIN" ? "history-win" : "history-loss"}`;
      item.innerHTML = `
        <div>
          <strong>${data.result}</strong><br>
          <span class="history-date">${date}</span>
        </div>
        <div>${data.playerScore} - ${data.computerScore}</div>
      `;
      list.appendChild(item);
    });
  } catch (error) {
    list.innerHTML = "<p>Error loading history.</p>";
  }
}

function closeHistory() {
  document.getElementById("historyModal").style.display = "none";
}
*/ // Function to close the History Modal
function closeHistory() {
  const modal = document.getElementById("historyModal");
  if (modal) {
    modal.style.display = "none";
  }
}

// Close modal if user clicks outside of the white box
window.onclick = function (event) {
  const modal = document.getElementById("historyModal");
  if (event.target == modal) {
    modal.style.display = "none";
  }
};

// Function to close the Admin Dashboard
function closeAdminModal() {
  const modal = document.getElementById("adminModal");
  if (modal) {
    modal.style.display = "none";
  }
}

// Also update your window.onclick to handle the admin modal
window.onclick = function (event) {
  const helpModal = document.getElementById("helpModal");
  const historyModal = document.getElementById("historyModal");
  const adminModal = document.getElementById("adminModal");

  if (event.target == helpModal) helpModal.style.display = "none";
  if (event.target == historyModal) historyModal.style.display = "none";
  if (event.target == adminModal) adminModal.style.display = "none";
};

// Check if the current user is an admin
function checkAdminStatus(uid) {
  const adminBtn = document.getElementById("adminBtn");
  rtdb.ref(`admins/${uid}`).once("value", (snapshot) => {
    if (snapshot.exists() && snapshot.val().isAdmin === true) {
      adminBtn.style.display = "flex";
    } else {
      adminBtn.style.display = "none";
    }
  });
}

async function loadUserManagement() {
  const userListDiv = document.getElementById("userList");
  const totalPlayersSpan = document.getElementById("totalPlayers");
  userListDiv.innerHTML =
    "<div class='spinner'></div><p>Loading players...</p>";

  rtdb.ref("matchHistory").once("value", async (snapshot) => {
    userListDiv.innerHTML = "";
    if (!snapshot.exists()) {
      userListDiv.innerHTML = "<p>No player data found.</p>";
      return;
    }

    const allHistory = snapshot.val();
    const uids = Object.keys(allHistory);
    totalPlayersSpan.textContent = uids.length;

    for (const uid of uids) {
      const userSnap = await rtdb.ref(`users/${uid}`).once("value");
      const userData = userSnap.val();
      const displayEmail = userData ? userData.email : "Unknown Player";

      const userCard = document.createElement("div");
      userCard.className = "admin-user-card"; // Uses the responsive CSS classes above

      userCard.innerHTML = `
        <span>${displayEmail}</span>
        <button 
          onclick="viewPlayerHistory('${uid}', '${displayEmail}')" 
          style="background: #e67e22; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600;"
        >
          View History
        </button>
      `;
      userListDiv.appendChild(userCard);
    }
  });
}

// Function for Admin to view a specific player's history
function viewPlayerHistory(uid, email) {
  rtdb.ref(`matchHistory/${uid}`).once("value", (snapshot) => {
    if (!snapshot.exists()) {
      alert(`No history found for ${email}`);
      return;
    }

    const history = snapshot.val();
    let historyText = `Match History for ${email}:\n\n`;

    // Map mode keys to user-friendly names
    const modeMap = {
      normal: "Normal",
      intermediate: "Intermediate",
      hard: "Hard",
    };

    Object.values(history)
      .reverse()
      .forEach((match) => {
        const result = match.result || "Unknown";
        const modeKey = match.mode;
        const mode = modeMap[modeKey] || (modeKey ? modeKey : "Unknown");
        const date = match.timestamp
          ? new Date(match.timestamp).toLocaleDateString()
          : "N/A";
        historyText += `Result: ${result} | Mode: ${mode} | Date: ${date}\n`;
      });

    alert(historyText); // You can replace this with a prettier modal later!
  });
}
