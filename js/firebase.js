import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore, addDoc, collection, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2PFm_9-r-K22Nd_KT-n_uOazERqKoKBg",
  authDomain: "vanovich667smp.firebaseapp.com",
  projectId: "vanovich667smp",
  storageBucket: "vanovich667smp.firebasestorage.app",
  messagingSenderId: "302411862277",
  appId: "1:302411862277:web:c5bc59b5324714aae1a76c"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function showStatus(form, message, error = false) {
  let status = form.querySelector(".firebase-status");
  if (!status) {
    status = document.createElement("p");
    status.className = "form-note firebase-status";
    status.setAttribute("role", "status");
    form.append(status);
  }
  status.textContent = message;
  status.style.color = error ? "#ff8b83" : "#9ee6ad";
}

function friendlyError(error) {
  if (error.code === "permission-denied") {
    return "Firebase отклонил отправку. Проверь правила Firestore.";
  }
  if (error.code === "unavailable") {
    return "Firebase временно недоступен. Попробуй отправить позже.";
  }
  console.error("Firestore form error:", error);
  return "Не удалось отправить сообщение. Попробуй ещё раз.";
}

async function submitCollectionForm(formId, collectionName, fieldNames, successText) {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const fields = Object.fromEntries(
        fieldNames.map((name) => [name, String(data[name] || "").trim()])
      );

      await addDoc(collection(db, collectionName), {
        ...fields,
        status: "new",
        createdAt: serverTimestamp()
      });

      form.reset();
      showStatus(form, successText);
    } catch (error) {
      showStatus(form, friendlyError(error), true);
    } finally {
      button.disabled = false;
    }
  });
}

submitCollectionForm(
  "support-form",
  "supportRequests",
  ["name", "email", "nickname", "platform", "category", "reportedPlayer", "message"],
  "Заявка успешно сохранена в Firebase. Администрация сможет просмотреть её в Firestore."
);

submitCollectionForm(
  "contact-form",
  "contactMessages",
  ["name", "email", "nickname", "topic", "message"],
  "Сообщение успешно сохранено в Firebase. Администрация сможет просмотреть его в Firestore."
);
