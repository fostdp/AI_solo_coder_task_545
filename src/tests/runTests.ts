import { generateTestReport, runAllTests } from './germination.test';
import * as fs from 'fs';
import * as path from 'path';

console.log('开始运行种子萌发与水势模拟测试...\n');

const report = generateTestReport();
console.log(report);

const testDir = path.join(__dirname, '../../test-reports');
if (!fs.existsSync(testDir)) {
  fs.mkdirSync(testDir, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const reportPath = path.join(testDir, `test-report-${timestamp}.txt`);
fs.writeFileSync(reportPath, report, 'utf-8');

console.log(`\n测试报告已保存到: ${reportPath}`);

const results = runAllTests();
const jsonPath = path.join(testDir, `test-results-${timestamp}.json`);
fs.writeFileSync(jsonPath, JSON.stringify(results, null, 2), 'utf-8');

console.log(`详细测试数据已保存到: ${jsonPath}`);

const passed = results.filter((r) => r.passed).length;
process.exit(passed === results.length ? 0 : 1);
