import chalk from 'chalk';

/**
 * CLI 颜色主题
 * 统一 chalk 颜色映射
 */

export const colors = {
  // 正确/兼容
  correct: chalk.green.bold,
  // 警告
  warn: chalk.yellow.bold,
  // 错误/禁止
  error: chalk.red.bold,
  // 信息
  info: chalk.cyan,
  // 高亮标题
  title: chalk.cyan.bold,
  // 菜单选项
  menuItem: chalk.white,
  // 徽章/成就
  badge: chalk.magenta.bold,
  // 分数
  score: chalk.yellow,
  // 生命值
  lives: chalk.red,
  // 诊断标签
  diagnose: chalk.blue.bold,
  // 互斥类型
  exclusion: {
    ok: chalk.green,
    warn: chalk.yellow,
    error: chalk.red,
    forbidden: chalk.red.bold,
  },
};

// 辅助函数
export const correctColor = colors.correct;
export const warnColor = colors.warn;
export const errorColor = colors.error;
export const infoColor = colors.info;