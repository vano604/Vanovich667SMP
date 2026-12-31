const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();

const adminSetupCode = defineSecret("ADMIN_SETUP_CODE");

exports.activateFirstAdmin = onCall(
  { region: "us-central1", secrets: [adminSetupCode] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in first.");
    }

    const suppliedCode = String(request.data?.code || "");
    if (!suppliedCode || suppliedCode !== adminSetupCode.value()) {
      throw new HttpsError("permission-denied", "Invalid activation code.");
    }

    const db = getFirestore();
    const markerRef = db.doc("adminSetup/firstAdmin");
    await db.runTransaction(async (transaction) => {
      const marker = await transaction.get(markerRef);
      if (marker.exists) {
        throw new HttpsError("permission-denied", "Admin activation is already closed.");
      }
      transaction.create(markerRef, {
        uid: request.auth.uid,
        activatedAt: FieldValue.serverTimestamp()
      });
    });

    await getAuth().setCustomUserClaims(request.auth.uid, { admin: true });
    return { success: true };
  }
);
