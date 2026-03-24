// Replace these with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyA23EcrGd3pjm6Dex7A-uKLPttvilZefec",
  authDomain: "duplicate-a1de5.firebaseapp.com",
  databaseURL:
    "https://duplicate-a1de5-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "duplicate-a1de5",
  storageBucket: "duplicate-a1de5.firebasestorage.app",
  messagingSenderId: "973950587962",
  appId: "1:973950587962:web:f2d8e0bad7658d8c1ad103",
};

// firebase-config.js
const app = firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const rtdb = firebase.database();
