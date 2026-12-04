import { expect, test } from 'bun:test';
import { uploadBatch } from '../src/utils/upload-batch';

test('envia vários PDFs com concorrência limitada e isola falhas por arquivo', async () => {
  const files = ['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf'].map(name => new File(['%PDF-1.7'], name, { type: 'application/pdf' }));
  let running = 0, maximum = 0;
  const states: string[][] = [];
  const result = await uploadBatch(files, async file => {
    running++;
    maximum = Math.max(maximum, running);
    await new Promise(resolve => setTimeout(resolve, 5));
    running--;
    if (file.name === 'b.pdf') throw new Error('PDF inválido');
  }, items => states.push(items.map(item => item.status)), 2);

  expect(maximum).toBe(2);
  expect(result.map(item => item.status)).toEqual(['sent', 'failed', 'sent', 'sent']);
  expect(result[1].error).toBe('PDF inválido');
  expect(states.at(-1)).toEqual(['sent', 'failed', 'sent', 'sent']);
});
