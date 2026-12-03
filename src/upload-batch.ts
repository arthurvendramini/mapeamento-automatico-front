export type UploadItem = {
  name: string;
  status: 'waiting' | 'uploading' | 'sent' | 'failed';
  error: string | null;
};

export async function uploadBatch(
  files: readonly File[],
  send: (file: File) => Promise<void>,
  onUpdate: (items: UploadItem[]) => void,
  concurrency = 3,
): Promise<UploadItem[]> {
  const items: UploadItem[] = files.map(file => ({ name: file.name, status: 'waiting', error: null }));
  onUpdate(items.map(item => ({ ...item })));
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const index = next++, item = items[index];
      item.status = 'uploading';
      onUpdate(items.map(current => ({ ...current })));
      try {
        await send(files[index]);
        item.status = 'sent';
      } catch (error) {
        item.status = 'failed';
        item.error = error instanceof Error ? error.message : String(error);
      }
      onUpdate(items.map(current => ({ ...current })));
    }
  };
  await Promise.all(Array.from({ length: Math.min(files.length, Math.max(1, concurrency)) }, () => worker()));
  return items;
}
