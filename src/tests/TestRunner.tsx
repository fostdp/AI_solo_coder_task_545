import React, { useState, useEffect } from 'react';
import { generateTestReport, runAllTests } from './germination.test';
import type { TestResult } from './germination.test';

export function TestRunner() {
  const [report, setReport] = useState<string>('');
  const [results, setResults] = useState<TestResult[]>([]);
  const [running, setRunning] = useState(false);

  const runTests = () => {
    setRunning(true);
    try {
      const testResults = runAllTests();
      const testReport = generateTestReport();
      setResults(testResults);
      setReport(testReport);
    } catch (error) {
      setReport(`测试执行错误: ${error}`);
    }
    setRunning(false);
  };

  useEffect(() => {
    runTests();
  }, []);

  const passed = results.filter((r) => r.passed).length;
  const total = results.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
          <span className="text-4xl">🧪</span>
          种子萌发与水势模拟 - 测试运行器
        </h1>

        <div className="flex gap-4 mb-6">
          <button
            onClick={runTests}
            disabled={running}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-600
                       text-white font-semibold py-3 px-6 rounded-xl shadow-lg
                       transform hover:scale-105 transition-all duration-200
                       flex items-center gap-2"
          >
            {running ? (
              <>
                <span className="animate-spin">⏳</span>
                运行中...
              </>
            ) : (
              <>
                <span>▶️</span>
                重新运行测试
              </>
            )}
          </button>
        </div>

        {results.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-emerald-900/50 rounded-xl p-4 border border-emerald-500/30">
              <div className="text-emerald-400 text-sm">通过</div>
              <div className="text-3xl font-bold text-emerald-300">{passed}</div>
            </div>
            <div className="bg-red-900/50 rounded-xl p-4 border border-red-500/30">
              <div className="text-red-400 text-sm">失败</div>
              <div className="text-3xl font-bold text-red-300">{total - passed}</div>
            </div>
            <div className="bg-blue-900/50 rounded-xl p-4 border border-blue-500/30">
              <div className="text-blue-400 text-sm">通过率</div>
              <div className="text-3xl font-bold text-blue-300">
                {((passed / total) * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        )}

        <div className="bg-slate-800/80 rounded-2xl shadow-2xl p-6 border border-slate-700 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <span>📋</span>
            测试结果详情
          </h2>
          <div className="space-y-3">
            {results.map((result, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl border ${
                  result.passed
                    ? 'bg-emerald-950/50 border-emerald-600/50'
                    : 'bg-red-950/50 border-red-600/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-white">
                    {result.passed ? '✓' : '✗'} {result.name}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      result.passed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-red-600 text-white'
                    }`}
                  >
                    {result.passed ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <p className="text-gray-300 text-sm mb-2">{result.message}</p>
                {result.details?.messages && (
                  <div className="text-sm text-gray-400 space-y-1 ml-4">
                    {result.details.messages.map((msg: string, i: number) => (
                      <div key={i} className="font-mono">
                        {msg}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-800/80 rounded-2xl shadow-2xl p-6 border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <span>📄</span>
            完整测试报告
          </h2>
          <pre className="bg-slate-900 rounded-xl p-4 text-green-400 font-mono text-sm overflow-auto max-h-96 whitespace-pre-wrap">
            {report}
          </pre>
        </div>
      </div>
    </div>
  );
}

export default TestRunner;
