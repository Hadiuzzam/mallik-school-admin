import { initializeApp } from "firebase/app";
import { getDatabase, ref } from "firebase/database";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyAXLwJGm-5JkXFU44eGUi28Fm0o1ykWXzA",
  authDomain: "brighthospital-46154.firebaseapp.com",
  databaseURL:
    "https://brighthospital-46154-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "brighthospital-46154",
  storageBucket: "brighthospital-46154.firebasestorage.app",
  messagingSenderId: "71552807441",
  appId: "1:71552807441:web:f2beb455c5b443d0a8b7b0",
  measurementId: "G-B3VCX029FT",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getDatabase(firebaseApp);
export const storage = getStorage(firebaseApp);

// School data is isolated from all Hospital Realtime Database paths.
export const siteContentRef = ref(db, "mallikSchool/siteContent");
