import { readFileSync } from 'node:fs';

const [, , basePath, currPath] = process.argv;
if (!basePath || !currPath) {
  console.error('用法：node scripts/check-schema-compat.mjs <baseline.json> <current.json>');
  process.exit(1);
}

const base = JSON.parse(readFileSync(basePath, 'utf8'));
const curr = JSON.parse(readFileSync(currPath, 'utf8'));

const errors = [];
const baseProps = base.properties ?? {};
const currProps = curr.properties ?? {};
const baseRequired = new Set(base.required ?? []);
const currRequired = new Set(curr.required ?? []);

for (const key of Object.keys(baseProps)) {
  if (!(key in currProps)) {
    errors.push(`BREAKING: 既有欄位 "${key}" 被刪除`);
    continue;
  }
  const baseType = JSON.stringify(baseProps[key].type ?? baseProps[key].anyOf);
  const currType = JSON.stringify(currProps[key].type ?? currProps[key].anyOf);
  if (baseType !== currType) {
    errors.push(`BREAKING: 欄位 "${key}" 型別從 ${baseType} 變更為 ${currType}`);
  }
}

for (const key of currRequired) {
  if (!baseRequired.has(key) && currProps[key]?.default === undefined) {
    errors.push(`BREAKING: 新增了無預設值的必填欄位 "${key}"`);
  }
}

if (errors.length > 0) {
  console.error('❌ 偵測到破壞性 Schema 變更：\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log('✅ Schema 向後相容性檢查通過！');
