import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js";
import { getApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { auth } from "../firebase-client.js";
import { signInWithCustomToken } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const functions = getFunctions(getApp(), "asia-south1");
const loginCall = httpsCallable(functions, "loginWithPin");
const setupCall = httpsCallable(functions, "completePinSetup");
const createCall = httpsCallable(functions, "createPinAccount");
const enrollHeadMasterCall = httpsCallable(functions, "enrollHeadMasterPin");

export async function signInWithRolePin(role, loginId, pin) {
  const response = await loginCall({ role, loginId, pin });
  return response.data;
}

export async function finishFirstPinSetup(role, loginId, temporaryPin, newPin) {
  const response = await setupCall({ role, loginId, temporaryPin, newPin });
  return response.data;
}

export async function enrollHeadMasterPin(mobile) {
  const response = await enrollHeadMasterCall({ mobile });
  return response.data;
}

export async function createPinAccount(details) {
  const response = await createCall(details);
  return response.data;
}

export async function activatePinSession(customToken) {
  if (!customToken) throw new Error("AUTH_TOKEN_MISSING");
  return signInWithCustomToken(auth, customToken);
}
