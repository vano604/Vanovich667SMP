const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();

const adminSetupCode = defineSecret("ADMIN_SETUP_CODE");
const FIRST_ADMIN_UID = "vO0sEKvXYNVekIx2psofwOj4c033";

exports.activateFirstAdmin = onCall(
  { region: "us-central1", secrets: [adminSetupCode] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in first.");
    }

    // Only the project owner's intended account can claim the first-admin slot.
    if (request.auth.uid !== FIRST_ADMIN_UID) {
      throw new HttpsError("permission-denied", "This account is not allowed to become the first admin.");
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
        status: "pending",
        createdAt: FieldValue.serverTimestamp()
      });
    });

    try {
      await getAuth().setCustomUserClaims(request.auth.uid, { admin: true });
      await markerRef.update({
        status: "active",
        activatedAt: FieldValue.serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      // Allow the same owner account to retry if setting the claim failed.
      const marker = await markerRef.get();
      if (marker.exists && marker.data().uid === request.auth.uid && marker.data().status === "pending") {
        await markerRef.delete();
      }
      console.error("First admin activation failed:", error);
      throw new HttpsError("internal", "Admin activation failed. Check the Cloud Functions logs.");
    }
  }
);
