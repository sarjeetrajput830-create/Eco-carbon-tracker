/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBxgErsrFt4OVYoQqSCQ8BX1OjabZwsnL0",
  authDomain: "eco--track-carbon-footprint.firebaseapp.com",
  projectId: "eco--track-carbon-footprint",
  storageBucket: "eco--track-carbon-footprint.firebasestorage.app",
  messagingSenderId: "422098272271",
  appId: "1:422098272271:web:2a5af6c37b29781c0aa37a",
  measurementId: "G-Y5X8BZ0269"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
