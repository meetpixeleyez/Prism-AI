import { createStore, entries, set, del } from "idb-keyval";
import type { Conversation } from "./types";

const stores = new Map<string, ReturnType<typeof createStore>>();

function getStoreForUser(userEmail?: string) {
  const safeEmail = userEmail
    ? userEmail.toLowerCase().trim().replace(/[^a-z0-9]/g, "_")
    : "guest";
  const dbName = `prism_user_${safeEmail}`;

  if (!stores.has(dbName)) {
    stores.set(dbName, createStore(dbName, "conversations"));
  }
  return stores.get(dbName)!;
}

export async function loadConversations(userEmail?: string): Promise<Conversation[]> {
  try {
    const store = getStoreForUser(userEmail);
    const all = await entries<string, Conversation>(store);
    return all.map(([, v]) => v).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function saveConversation(c: Conversation, userEmail?: string) {
  try {
    const store = getStoreForUser(userEmail);
    await set(c.id, c, store);
  } catch (e) {
    console.error("Could not save conversation", e);
  }
}

export async function removeConversation(id: string, userEmail?: string) {
  try {
    const store = getStoreForUser(userEmail);
    await del(id, store);
  } catch (e) {
    console.error("Could not delete conversation", e);
  }
}
