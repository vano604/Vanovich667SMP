import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2PFm_9-r-K22Nd_KT-n_uOazERqKoKBg",
  authDomain: "vanovich667smp.firebaseapp.com",
  projectId: "vanovich667smp",
  storageBucket: "vanovich667smp.firebasestorage.app",
  messagingSenderId: "302411862277",
  appId: "1:302411862277:web:c5bc59b5324714aae1a76c"
};
const db = getFirestore(initializeApp(firebaseConfig));
const form = document.querySelector("#moderation-form");
const status = document.querySelector("#application-status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  status.textContent = "Отправляем анкету...";
  status.style.color = "";
  const values = Object.fromEntries(new FormData(form).entries());
  try {
    await addDoc(collection(db, "moderationApplications"), {
      name: String(values.name || "").trim(),
      age: Number(values.age),
      nickname: String(values.nickname || "").trim(),
      platform: String(values.platform || ""),
      discord: String(values.discord || "").trim(),
      experience: String(values.experience || "").trim(),
      reason: String(values.reason || "").trim(),
      availability: String(values.availability || "").trim(),
      rulesAccepted: values.rulesAccepted === "yes",
      moderatorConductAccepted: values.moderatorConductAccepted === "yes",
      status: "new",
      createdAt: serverTimestamp()
    });
    form.reset();
    status.textContent = "Анкета успешно отправлена! Спасибо. Администрация свяжется с тобой в Discord.";
    status.style.color = "#9ee6ad";
  } catch (error) {
    console.error("Moderation application error:", error);
    status.textContent = error.code === "permission-denied"
      ? "Firebase запретил отправку. Нужно опубликовать обновлённые Firestore Rules."
      : "Не удалось отправить анкету. Проверь интернет-соединение и попробуй ещё раз.";
    status.style.color = "#ff8b83";
  } finally {
    button.disabled = false;
  }
});