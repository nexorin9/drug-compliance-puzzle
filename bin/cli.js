#!/usr/bin/env node
/**
 * 药品合规谜题游戏 - CLI 可执行入口
 * 使用 tsx 直接运行 TypeScript 源码
 */
import { spawn } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const scriptPath = join(__dirname, '..', 'src', 'index.ts');

// 调用 npx tsx 执行脚本
const child = spawn('npx', ['tsx', scriptPath], {
  stdio: 'inherit',
  cwd: join(__dirname, '..'),
  shell: true
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});