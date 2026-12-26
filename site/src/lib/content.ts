import { getCollection, type CollectionEntry, type CollectionKey } from "astro:content";

async function inOrder<K extends CollectionKey>(name: K): Promise<CollectionEntry<K>[]> {
  const entries = await getCollection(name);
  return entries.sort((a, b) => a.data.order - b.data.order);
}

export const getProducts = () => inOrder("products");
export const getArticles = () => inOrder("articles");
export const getJobs = () => inOrder("jobs");
