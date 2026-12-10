const KEY = "fakedrive.defaultDrive";
const LEGACY_KEYS = ["fakedrive.defaultInbox", "temposhare.defaultInbox"];
const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

export function isValidId(id: string) {
  return /^[a-z0-9]{8}$/i.test(id);
}

function generateId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

export function getDefaultDriveId(): string {
  const savedId = localStorage.getItem(KEY);
  if (savedId && isValidId(savedId)) {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    return savedId.toLowerCase();
  }

  for (const key of LEGACY_KEYS) {
    const legacyId = localStorage.getItem(key);
    if (legacyId && isValidId(legacyId)) {
      const id = legacyId.toLowerCase();
      localStorage.setItem(KEY, id);
      LEGACY_KEYS.forEach((legacyKey) => localStorage.removeItem(legacyKey));
      return id;
    }
  }

  const id = generateId();
  localStorage.setItem(KEY, id);
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  return id;
}
