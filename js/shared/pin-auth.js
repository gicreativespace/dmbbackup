import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { FIREBASE_CONFIG } from "../../config/school-config.js";
import { auth } from "../firebase-client.js";
import { signInWithCustomToken } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const app = initializeApp(FIREBASE_CONFIG, "dmb-pin-auth");
const functions = getFunctions(app, "asia-south1");
const loginCall = httpsCallable(functions, "loginWithPin");
const setupCall = httpsCallable(functions, "completePinSetup");

export async function signInWithRolePin(role, loginId, pin) {
  const response = await loginCall({ role, loginId, pin });
  return response.data;
}

export async function finishFirstPinSetup(role, loginId, temporaryPin, newPin) {
  const response = await setupCall({ role, loginId, temporaryPin, newPin });
  return response.data;
}

export async function activatePinSession(customToken) {
  if (!customToken) throw new Error("AUTH_TOKEN_MISSING");
  return signInWithCustomToken(auth, customToken);
}
