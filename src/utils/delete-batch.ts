export type DeleteFailure = { id: string; name: string; reason: string };

export async function deleteBatch<T extends { id: string; original_name: string }>(
  documents: T[], remove: (document: T) => Promise<void>,
): Promise<{ removed: number; failures: DeleteFailure[] }> {
  const failures: DeleteFailure[] = [];
  let removed = 0;
  for (const document of documents) {
    try { await remove(document); removed++; }
    catch (error) { failures.push({ id: document.id, name: document.original_name, reason: String(error) }); }
  }
  return { removed, failures };
}
