import { auth } from "./firebase.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const form = document.getElementById("form-login");
form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await signInWithEmailAndPassword(auth, form.email.value, form.password.value);
    location.href = "nota.html";
  } catch (err) {
    console.error(err);
    document.getElementById("pesan-error").textContent = "Email atau password salah.";
  }
});

export function wajibLogin(callback) {
  onAuthStateChanged(auth, (user) => user ? callback(user) : location.href = "login.html");
}

export const logout = () => signOut(auth).then(() => location.href = "login.html");