import { firebaseConfigured } from "../firebase.js";

export function isFirebaseConfigured() {
  return firebaseConfigured;
}

export function withTimeout(promise, ms = 2500, label = "Request timed out") {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
