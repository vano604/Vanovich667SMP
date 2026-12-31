import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, addDoc, collection, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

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
const functions = getFunctions(app, "us-central1");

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
  const accountSection = accountForm.closest("section");
  const panel = document.getElementById("account-panel");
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
    } catch (error) {
      showStatus(accountForm, friendlyError(error), true);
    } finally {
      registerButton.disabled = false;
    }
  });

  onAuthStateChanged(auth, async (user) => {
    if (!panel) return;
    panel.querySelectorAll(".account-session-control").forEach((element) => element.remove());

    if (!user) {
      if (accountSection) accountSection.hidden = false;
      panel.querySelector(".card-icon").textContent = "♛";
      panel.querySelector("h2").textContent = "Проверка аккаунта";
      panel.querySelector("p").textContent = "После входа здесь появится информация о твоём аккаунте и доступных функциях.";
      return;
    }

    // После успешного входа полностью скрываем форму Email/пароля.
    if (accountSection) accountSection.hidden = true;
    const token = await user.getIdTokenResult(true);
    panel.querySelector(".card-icon").textContent = token.claims.admin ? "♛" : "👤";
    panel.querySelector("h2").textContent = token.claims.admin ? "Панель администратора" : "Личный кабинет";
    panel.querySelector("p").textContent = token.claims.admin
      ? `Ты вошёл как ${user.email}. Права администратора подтверждены.`
      : `Ты вошёл как ${user.email}. У тебя обычный доступ.`;

    const uid = document.createElement("p");
    uid.className = "form-note account-session-control";
    uid.textContent = `UID: ${user.uid}`;
    panel.append(uid);

    if (!token.claims.admin) {
      const adminSetup = document.createElement("div");
      adminSetup.className = "account-session-control";
      adminSetup.style.marginTop = "20px";
      adminSetup.innerHTML = `
        <h3>Временная активация администратора</h3>
        <p class="form-note">Введи одноразовый код, который будет настроен владельцем проекта Firebase.</p>
        <label for="admin-setup-code">Код активации</label>
        <input id="admin-setup-code" type="password" autocomplete="off" maxlength="128" placeholder="Введи код">
        <button type="button" class="btn btn-primary" id="admin-setup-button" style="margin-top:12px">Сделать меня администратором</button>
        <p class="form-note" id="admin-setup-status" role="status"></p>
      `;
      panel.append(adminSetup);
      const activateButton = adminSetup.querySelector("#admin-setup-button");
      activateButton.addEventListener("click", async () => {
        const code = adminSetup.querySelector("#admin-setup-code").value;
        const status = adminSetup.querySelector("#admin-setup-status");
        if (!code) {
          status.textContent = "Введи код активации.";
          return;
        }
        activateButton.disabled = true;
        status.textContent = "Проверяем код...";
        try {
          const activateAdmin = httpsCallable(functions, "activateFirstAdmin");
          await activateAdmin({ code });
          await user.getIdToken(true);
          status.textContent = "Права администратора выданы. Обнови страницу.";
          setTimeout(() => location.reload(), 1200);
        } catch (error) {
          console.error("Admin activation error:", error);
          const code = error.code || "unknown";
          status.textContent = code === "functions/unauthenticated"
            ? "Сначала войди в аккаунт."
            : code === "functions/permission-denied"
              ? "Код неверный, активация уже использована или этот аккаунт не разрешён."
              : code === "functions/not-found"
                ? "Функция не опубликована. Нужно развернуть activateFirstAdmin в Firebase."
                : code === "functions/internal"
                  ? "Ошибка внутри функции Firebase. Откройте журналы Cloud Functions."
                  : `Ошибка активации: ${code}. Проверь публикацию функции и секрет ADMIN_SETUP_CODE.`;
          activateButton.disabled = false;
        }
      });
    }

    const logout = document.createElement("button");
    logout.type = "button";
    logout.className = "btn account-session-control";
    logout.style.marginTop = "18px";
    logout.textContent = "Выйти из аккаунта";
    logout.addEventListener("click", async () => {
      try {
        await signOut(auth);
      } catch (error) {
        logout.insertAdjacentText("afterend", " Не удалось выйти. Попробуй ещё раз.");
      }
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
