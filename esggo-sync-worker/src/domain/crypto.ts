export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeEntityHash(
  uuid: string,
  fields: { title: string; sourceOrigin: string; deletedAt: number | null }
): Promise<string> {
  const canonical = JSON.stringify({
    uuid,
    title: fields.title,
    sourceOrigin: fields.sourceOrigin,
    deletedAt: fields.deletedAt,
  });
  return sha256Hex(canonical);
}
