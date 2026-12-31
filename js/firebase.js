import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, addDoc, collection, serverTimestamp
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
const auth = getAuth(app);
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
  const messages = {
    "auth/email-already-in-use": "Этот Email уже зарегистрирован.",
    "auth/invalid-email": "Проверь правильность Email.",
    "auth/weak-password": "Пароль должен содержать минимум 6 символов.",
    "auth/invalid-credential": "Неверный Email или пароль.",
    "auth/too-many-requests": "Слишком много попыток. Попробуй позже.",
    "permission-denied": "Firebase запретил операцию. Проверь правила Firestore."
  };
  return messages[error.code] || "Не удалось выполнить действие. Попробуй ещё раз.";
}

const accountForm = document.getElementById("account-login-form");
if (accountForm) {
  const passwordInput = document.getElementById("account-password");
  const loginButton = accountForm.querySelector('button[type="submit"]');
  const registerButton = document.createElement("button");
  registerButton.type = "button";
  registerButton.className = "btn form-submit";
  registerButton.textContent = "Создать аккаунт";
  loginButton.insertAdjacentElement("afterend", registerButton);

  accountForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("account-email").value.trim();
    const password = passwordInput.value;
    loginButton.disabled = true;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showStatus(accountForm, "Вход выполнен успешно.");
    } catch (error) {
      showStatus(accountForm, friendlyError(error), true);
    } finally {
      loginButton.disabled = false;
    }
  });

  registerButton.addEventListener("click", async () => {
    const email = document.getElementById("account-email").value.trim();
    const password = passwordInput.value;
    if (!email || password.length < 6) {
      showStatus(accountForm, "Введи Email и пароль минимум из 6 символов.", true);
      return;
    }
    registerButton.disabled = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", credential.user.uid), {
        email: credential.user.email,
        role: "user",
        createdAt: serverTimestamp()
      });
      showStatus(accountForm, "Аккаунт создан! Ты вошёл в систему.");
    } catch (error) {
      showStatus(accountForm, friendlyError(error), true);
    } finally {
      registerButton.disabled = false;
    }
  });

  const panel = document.querySelector(".page-main section:nth-child(2) .card");
  onAuthStateChanged(auth, async (user) => {
    if (!panel) return;
    if (!user) {
      panel.querySelector("p").textContent = "Войди в аккаунт, чтобы увидеть доступные функции. Администраторские инструменты доступны только аккаунтам с подтверждёнными правами.";
      return;
    }
    const token = await user.getIdTokenResult(true);
    panel.querySelector("h2").textContent = token.claims.admin ? "Панель администратора" : "Личный кабинет";
    panel.querySelector("p").textContent = token.claims.admin
      ? "Права администратора подтверждены. Здесь будут доступны обращения поддержки и сообщения пользователей."
      : `Ты вошёл как ${user.email}. UID аккаунта: ${user.uid}. У тебя обычный доступ.`;
    const logout = document.createElement("button");
    logout.className = "btn";
    logout.textContent = "Выйти из аккаунта";
    logout.addEventListener("click", async () => {
      await signOut(auth);
      location.reload();
    });
    panel.append(logout);
  });
}

async function submitCollectionForm(formId, collectionName, fieldNames, successText) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      await addDoc(collection(db, collectionName), {
        ...Object.fromEntries(fieldNames.map((name) => [name, String(data[name] || "").trim()])),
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
submitCollectionForm("support-form", "supportRequests",
  ["name","email","nickname","platform","category","reportedPlayer","message"],
  "Заявка отправлена! Спасибо. Администрация сможет обработать её после входа в защищённую панель.");
submitCollectionForm("contact-form", "contactMessages",
  ["name","email","nickname","topic","message"],
  "Сообщение отправлено! Спасибо за обращение.");
