export function generateUniqueReferenceId(
  existingIds: Iterable<string>,
  createdAt: Date,
  random: () => number = Math.random
): string {
  const existing = new Set(existingIds);
  const datePart = createdAt.toISOString().slice(0, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    let suffix = "";
    for (let index = 0; index < 5; index += 1) {
      const value = Math.min(0.999999999, Math.max(0, random()));
      suffix += alphabet[Math.floor(value * alphabet.length)];
    }
    const referenceId = `NMF-${datePart}-${suffix}`;
    if (!existing.has(referenceId)) return referenceId;
  }
  throw new Error("Unable to generate a unique complaint reference.");
}
