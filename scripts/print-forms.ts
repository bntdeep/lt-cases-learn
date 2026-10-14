// Печатает все строки дриллов в читаемом виде — чтобы глазами проверить выведенные формы.
// Запуск: npm run forms [падеж]
import { caseOrder, drills, table } from '../src/data';
import { buildRows } from '../src/lib/rows';

const only = process.argv[2];
for (const id of caseOrder) {
  if (only && only !== id) continue;
  const file = drills[id];
  if (!file) continue;
  console.log(`\n== ${id} ==`);
  for (const r of buildRows(table, file)) {
    const left = r.left ? r.left.stem + r.left.end : '—';
    console.log(
      `${r.category} ${r.num} ${r.typeId.padEnd(5)} ${left.padEnd(14)} → ${(r.right.stem + r.right.end).padEnd(16)} ${r.typeLabel.padEnd(18)} ${r.ru}`,
    );
  }
}
