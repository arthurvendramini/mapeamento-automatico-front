import { expect, test } from 'bun:test';
import { deleteBatch } from '../src/utils/delete-batch';

test('continua a exclusão após falha individual e informa os PDFs não excluídos', async () => {
  const documents = ['a', 'b', 'c'].map(id => ({ id, original_name: `${id}.pdf` }));
  const attempted: string[] = [];
  const result = await deleteBatch(documents, async document => {
    attempted.push(document.id);
    if (document.id === 'b') throw new Error('Remova o PDF da suíte de validação antes de excluí-lo');
  });
  expect(attempted).toEqual(['a', 'b', 'c']);
  expect(result.removed).toBe(2);
  expect(result.failures).toEqual([{ id: 'b', name: 'b.pdf', reason: 'Error: Remova o PDF da suíte de validação antes de excluí-lo' }]);
});
