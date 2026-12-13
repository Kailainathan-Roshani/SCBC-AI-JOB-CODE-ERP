import {initializeApp} from 'firebase/app';import {getFirestore} from 'firebase/firestore';
import {getAuth,signInAnonymously} from 'firebase/auth';
const e=import.meta.env;
const cfg={apiKey:e.VITE_FIREBASE_API_KEY,authDomain:e.VITE_FIREBASE_AUTH_DOMAIN,projectId:e.VITE_FIREBASE_PROJECT_ID,
messagingSenderId:e.VITE_FIREBASE_MESSAGING_SENDER_ID,appId:e.VITE_FIREBASE_APP_ID};
export const configured=!!(cfg.apiKey&&cfg.projectId);
let db=null,ready=Promise.resolve();
if(configured){const app=initializeApp(cfg);db=getFirestore(app);
 // silent anonymous session (no login page) so Security Rules can still require request.auth
 ready=signInAnonymously(getAuth(app)).catch(err=>console.warn('Anonymous auth failed',err));}
export {db,ready};