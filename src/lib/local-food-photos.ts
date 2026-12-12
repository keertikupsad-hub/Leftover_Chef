const DATABASE_NAME = "freshfirst-food-photos";
const STORE_NAME = "photos";

export const foodPhotoKey = (userId: string, foodId: string) => `${userId}:${foodId}`;
export const foodNamePhotoKey = (name: string) => {
  const normalizedName = name.trim().toLowerCase().replace(/\s+/g, " ");
  const version = ["fish", "fresh fish", "raw fish"].includes(normalizedName)
    ? "curated-v3"
    : "curated-v2";
  return `food-name:${version}:${normalizedName}`;
};

function openPhotoDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser does not support local food photo storage."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local food photo storage."));
  });
}

export async function getLocalFoodPhoto(key: string): Promise<string | null> {
  const database = await openPhotoDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve(typeof request.result === "string" ? request.result : null);
    request.onerror = () => reject(request.error ?? new Error("Could not read the saved food photo."));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Could not read the saved food photo."));
    };
  });
}

export async function saveLocalFoodPhoto(key: string, image: string): Promise<void> {
  const database = await openPhotoDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(image, key);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Could not save the scanned food photo."));
    };
  });
}

export async function deleteLocalFoodPhoto(key: string): Promise<void> {
  const database = await openPhotoDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(key);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Could not delete the saved food photo."));
    };
  });
}
