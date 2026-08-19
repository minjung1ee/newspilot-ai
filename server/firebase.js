import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const COLLECTION_NAME = "news_articles";

function getFirebaseApp() {
  if (getApps().length) return getApps()[0];

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY",
    );
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

function getDatabase() {
  return getFirestore(getFirebaseApp());
}

export async function upsertArticles(articles) {
  if (!articles.length) return [];
  if (articles.length > 500) {
    throw new Error("A Firestore batch can contain at most 500 article writes");
  }

  const database = getDatabase();
  const batch = database.batch();

  for (const article of articles) {
    const reference = database.collection(COLLECTION_NAME).doc(article.id);
    batch.set(reference, article, { merge: true });
  }

  await batch.commit();
  return articles;
}

export async function listArticles(limit = 500) {
  const safeLimit = Math.min(Math.max(Number(limit) || 500, 1), 500);
  const snapshot = await getDatabase()
    .collection(COLLECTION_NAME)
    .orderBy("publishedAt", "desc")
    .limit(safeLimit)
    .get();

  return snapshot.docs.map((document) => document.data());
}
