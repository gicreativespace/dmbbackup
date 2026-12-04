const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();
const auth = admin.auth();
const REGION = "asia-south1";
const ACCOUNT_COLLECTION = "loginAccounts";
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function cleanId(value) {
  return String(value || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 40);
}
function accountKey(role, loginId) {
  return role + "_" + cleanId(loginId);
}
function makeHash(pin, salt) {
  return crypto.scryptSync(String(pin), salt, 64).toString("hex");
}
function matches(pin, salt, hash) {
  const actual = Buffer.from(makeHash(pin, salt), "hex");
  const expected = Buffer.from(String(hash || ""), "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
function validPin(pin) {
  return /^[0-9]{4}$/.test(String(pin || ""));
}
function pinPair(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { salt, hash: makeHash(pin, salt) };
}
function limiterKey(request, role, loginId) {
  const ip = request.rawRequest?.ip || "unknown";
  return crypto.createHash("sha256").update(role + "|" + loginId + "|" + ip).digest("hex");
}
async function consumeAttempt(request, role, loginId) {
  const ref = db.collection("loginRateLimits").doc(limiterKey(request, role, loginId));
  const now = Date.now();
  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() : {};
    const started = Number(data.startedAt || 0);
    const attempts = started && now - started < WINDOW_MS ? Number(data.attempts || 0) : 0;
    if (attempts >= MAX_ATTEMPTS) throw new HttpsError("resource-exhausted", "Too many attempts.");
    tx.set(ref, { startedAt: attempts ? started : now, attempts: attempts + 1, expiresAt: admin.firestore.Timestamp.fromMillis(now + WINDOW_MS) });
  });
  return ref;
}
async function clearAttempts(ref) { await ref.delete().catch(() => {}); }
async function activeHeadMaster(uid) {
  const snap = await db.collection("platformAdmins").doc(uid).get();
  return snap.exists && snap.data().role === "HEAD_MASTER" && snap.data().status === "active";
}
function assertPinRole(role) {
  if (!["headmaster", "teacher", "parent"].includes(role)) throw new HttpsError("invalid-argument", "Unsupported login role.");
}
function tokenFor(account, role, loginId) {
  return auth.createCustomToken(account.uid, {
    role: role === "headmaster" ? "HEAD_MASTER" : role === "teacher" ? "TEACHER" : "PARENT",
    loginRole: role,
    loginId
  });
}

exports.loginWithPin = onCall({ region: REGION, maxInstances: 10 }, async request => {
  const role = String(request.data?.role || "").toLowerCase();
  assertPinRole(role);
  const loginId = cleanId(request.data?.loginId);
  const pin = String(request.data?.pin || "");
  if (!loginId || !(validPin(pin) || validMasterPin(pin))) throw new HttpsError("invalid-argument", "Enter your ID and PIN.");
  const rateRef = await consumeAttempt(request, role, loginId);
  const ref = db.collection(ACCOUNT_COLLECTION).doc(accountKey(role, loginId));
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError("unauthenticated", "Invalid login details.");
  const account = snap.data();
  if (account.role !== role || account.loginId !== loginId || account.status !== "active") {
    throw new HttpsError("failed-precondition", "Account is not active.");
  }
  if ((account.mustChangePin === true && !validMasterPin(pin)) || (account.mustChangePin !== true && !validPin(pin)) || !matches(pin, account.pinSalt, account.pinHash)) throw new HttpsError("unauthenticated", "Invalid login details.");
  if (role === "headmaster" && !(await activeHeadMaster(account.uid))) throw new HttpsError("permission-denied", "Head Master account is not active.");
  await clearAttempts(rateRef);
  if (account.mustChangePin === true) return { requiresPinSetup: true };
  return { requiresPinSetup: false, customToken: await tokenFor(account, role, loginId) };
});

exports.completePinSetup = onCall({ region: REGION, maxInstances: 10 }, async request => {
  const role = String(request.data?.role || "").toLowerCase();
  assertPinRole(role);
  const loginId = cleanId(request.data?.loginId);
  const temporaryPin = String(request.data?.temporaryPin || "");
  const newPin = String(request.data?.newPin || "");
  if (!loginId || !(validPin(temporaryPin) || validMasterPin(temporaryPin)) || !validPin(newPin) || temporaryPin === newPin) {
    throw new HttpsError("invalid-argument", "Enter valid temporary and new PINs. They must be different.");
  }
  const rateRef = await consumeAttempt(request, role, loginId);
  const ref = db.collection(ACCOUNT_COLLECTION).doc(accountKey(role, loginId));
  const result = await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError("unauthenticated", "Invalid login details.");
    const account = snap.data();
    if (account.role !== role || account.loginId !== loginId || account.status !== "active" || account.mustChangePin !== true) {
      throw new HttpsError("failed-precondition", "PIN setup is not available for this account.");
    }
    if ((account.initialPinLength === 6 && !validMasterPin(temporaryPin)) || (account.initialPinLength !== 6 && !validPin(temporaryPin)) || !matches(temporaryPin, account.pinSalt, account.pinHash)) throw new HttpsError("unauthenticated", "Invalid temporary PIN.");
    if (role === "headmaster" && !(await activeHeadMaster(account.uid))) throw new HttpsError("permission-denied", "Head Master account is not active.");
    const next = pinPair(newPin);
    tx.update(ref, {
      pinSalt: next.salt,
      pinHash: next.hash,
      mustChangePin: false,
      pinUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
      temporaryPinChangedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return { uid: account.uid };
  });
  await clearAttempts(rateRef);
  return { customToken: await auth.createCustomToken(result.uid, {
    role: role === "headmaster" ? "HEAD_MASTER" : role === "teacher" ? "TEACHER" : "PARENT",
    loginRole: role,
    loginId
  }) };
});


exports.enrollHeadMasterPin = onCall({ region: REGION, maxInstances: 5 }, async request => {
  const uid = request.auth?.uid;
  if (!uid || !(await activeHeadMaster(uid))) {
    throw new HttpsError("permission-denied", "Only an active Head Master can activate PIN login.");
  }
  const mobile = String(request.data?.mobile || "").replace(/\D/g, "").slice(-10);
  if (!/^[0-9]{10}$/.test(mobile)) throw new HttpsError("invalid-argument", "Enter a valid 10-digit mobile number.");
  const ref = db.collection(ACCOUNT_COLLECTION).doc(accountKey("headmaster", mobile));
  if ((await ref.get()).exists) throw new HttpsError("already-exists", "PIN login is already activated.");
  const temporaryPin = String(crypto.randomInt(1000, 10000));
  const hashed = pinPair(temporaryPin);
  await ref.create({
    uid, role: "headmaster", loginId: mobile, mobile,
    pinSalt: hashed.salt, pinHash: hashed.hash,
    mustChangePin: true, status: "active",
    createdBy: uid, createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
  return { loginId: mobile, temporaryPin };
});

exports.createPinAccount = onCall({ region: REGION, maxInstances: 5 }, async request => {
  if (!request.auth?.uid || !(await activeHeadMaster(request.auth.uid))) {
    throw new HttpsError("permission-denied", "Only an active Head Master can create login accounts.");
  }
  const role = String(request.data?.role || "").toLowerCase();
  if (!["teacher", "parent"].includes(role)) throw new HttpsError("invalid-argument", "Unsupported account role.");
  const displayName = String(request.data?.displayName || "").trim().slice(0, 100);
  const mobile = String(request.data?.mobile || "").replace(/\D/g, "").slice(-10);
  const studentId = String(request.data?.studentId || "").trim().slice(0, 80);
  if (!displayName || mobile.length !== 10) throw new HttpsError("invalid-argument", "Name and 10-digit mobile number are required.");\n  if (role === "teacher" && (!assignments.length || assignments.some(a => ![1,2,3,4,5].includes(Number(a.classLevel)) || !Array.isArray(a.subjects) || !a.subjects.length))) throw new HttpsError("invalid-argument", "Assign classes and subjects.");
  if (role === "parent" && !studentId) throw new HttpsError("invalid-argument", "A student must be linked to the parent account.");
  if (role === "parent") {
    const student = await db.collection("students").doc(studentId).get();
    if (!student.exists) throw new HttpsError("failed-precondition", "Student record was not found.");
  }
  const counterRef = db.collection("loginCounters").doc(role);
  const sequence = await db.runTransaction(async tx => {
    const snap = await tx.get(counterRef);
    const next = Number(snap.data()?.value || 0) + 1;
    tx.set(counterRef, { value: next, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    return next;
  });
  const loginId = (role === "teacher" ? "TCH-" : "PAR-") + String(sequence).padStart(4, "0");
  const temporaryPin = String(crypto.randomInt(1000, 10000));
  const hashed = pinPair(temporaryPin);
  let user;
  try {
    user = await auth.createUser({ displayName, disabled: false });
    const account = {
      uid: user.uid, role, loginId, displayName, mobile, ...(role === "teacher" ? { dob, initialPinLength: 6 } : {}),
      pinSalt: hashed.salt, pinHash: hashed.hash,
      mustChangePin: true, status: "active",
      createdBy: request.auth.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };
    if (role === "parent") account.studentId = studentId;
    const accountRef = db.collection(ACCOUNT_COLLECTION).doc(accountKey(role, loginId));\n    const teacherRef = role === "teacher" ? db.collection("teachers").doc(accountKey(role, loginId)) : null;
    const studentLinkRef = role === "parent" ? db.collection("parentStudentLinks").doc(studentId) : null;
    await db.runTransaction(async tx => {
      if (studentLinkRef) {
        const link = await tx.get(studentLinkRef);
        if (link.exists) throw new HttpsError("already-exists", "A parent account is already linked to this student.");
      }
      tx.create(accountRef, account);\n      if (teacherRef) tx.create(teacherRef, { uid: user.uid, name: displayName, gender: String(request.data?.gender || "unspecified"), mobile, dob, assignments, role: "teacher", status: "active", createdBy: request.auth.uid, createdAt: admin.firestore.FieldValue.serverTimestamp() });
      if (studentLinkRef) {
        tx.create(studentLinkRef, {
          uid: user.uid, loginId, status: "active",
          createdBy: request.auth.uid,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    });
  } catch (error) {
    if (user?.uid) await auth.deleteUser(user.uid).catch(() => {});
    if (error instanceof HttpsError) throw error;
    throw new HttpsError("internal", "Could not create the login account.");
  }
  return { role, loginId, temporaryPin, displayName };
});
