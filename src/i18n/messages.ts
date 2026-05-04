/**
 * 中文文案统一管理
 * 所有用户可见字符串均从此文件导出
 */

export const menuTitle = '🏥 药品合规谜题游戏';
export const menuSubtitle = '药品合规挑战 · 集换式临床包';

export const mainMenuOptions = {
  newGame: '🎮 新游戏',
  continueGame: '📂 继续游戏',
  practiceMode: '📚 练习模式',
  exportCompliance: '📋 导出合规清单',
  leaderboard: '🏆 积分榜',
  collection: '🎖️ 合规徽章收藏',
  exit: '🚪 退出',
};

export const difficultyOptions = {
  easy: '🌱 简单',
  medium: '🌿 中等',
  hard: '🌳 困难',
};

export const newGamePrompt = '请选择游戏难度';

export const levelTitle = (level: number, difficulty: string) =>
  `📦 第 ${level} 关 · ${difficulty}`;

export const diagnoseLabel = '📋 诊断';
export const instructionText = '请选择符合该诊断的所有正确药品/耗材组合（空格选择，回车确认）';

export const selectionPrompt = {
  confirm: '确认选择',
  undo: '撤销上一项',
  hint: '提示',
  giveUp: '放弃本关',
  continueSelect: '继续选择',
};

export const actionPrompt = '操作';
export const selectPrompt = '请选择操作';
export const nextActionSelectPrompt = '请选择';
export const selectItemsToAdd = '请选择要添加的药品/耗材';
export const selectExportLevel = '请选择要导出的关卡记录';
export const currentSelection = '当前选择';
export const selectDiagnoseItems = '请选择符合该诊断的所有正确药品/耗材组合';

export const hintsUsed = (count: number) => `已使用提示：${count} 次`;

export const resultMessages = {
  perfect: '🎉 完美通关！',
  passed: '✅ 关卡通过',
  failed: '❌ 关卡失败',
  gameOver: '💀 游戏结束',
};

export const scoreDisplay = (score: number) => `得分：${score}`;
export const timeSpent = (seconds: number) => `耗时：${seconds} 秒`;
export const livesRemaining = (lives: number) => `剩余生命：${'❤️'.repeat(lives)}`;

export const gradeDisplay = (grade: string) => `评级：${grade}`;

export const nextActionPrompt = {
  next: '进入下一关',
  export: '导出合规清单',
  quit: '结束游戏',
};

export const gameOverText = {
  finalScore: '最终得分',
  levelsCompleted: '已完成关卡数',
  playAgain: '再玩一次',
  backToMenu: '返回主菜单',
};

export const leaderboardTitle = '🏆 历史最高分';
export const noScores: '暂无记录' = '暂无记录';

export const exportPrompt = '请选择要导出的关卡记录';

export const savePrompt = {
  saved: '✅ 游戏进度已保存',
  loaded: '✅ 游戏进度已加载',
};

export const exitPrompt = '感谢游玩，再见！';

export const exclusionLevels = {
  ok: '✅ 兼容',
  warn: '⚠️ 警告',
  error: '❌ 错误',
  forbidden: '🚫 禁止',
};

export const complianceChecklist = {
  title: '📋 合规检查清单',
  diagnosis: '诊断',
  selectedItems: '已选项目',
  checkResult: '检查结果',
  dateTime: '生成时间',
  signatureBlock: '会签签字栏',
  department: '科室',
  pharmacy: '药剂科',
  insurance: '医保办',
};

export const errorMessages = {
  noSaveFile: '没有找到存档文件',
  loadFailed: '加载存档失败',
  saveFailed: '保存存档失败',
  invalidSelection: '无效的选择',
};

export const practiceMode = {
  title: '📚 练习模式',
  byExclusionType: '按互斥类型练习',
  byDiagnose: '按诊断练习',
  challengeMode: '挑战模式（限时60秒）',
  back: '返回上一级',
};

export const collectionTitle = '🎖️ 已收集徽章';
export const noBadges = '暂无徽章，继续努力！';

// CLI 显示用常量
export const levelResultTitle = '📊 关卡结算';
export const correctItemsLabel = '正确答案：';
export const trapItemsLabel = '选错的陷阱项：';
export const missedItemsLabel = '遗漏的正确项：';
export const levelPassedLabel = '关卡通过';
export const levelFailedLabel = '关卡失败';
export const noMoreChoices = '没有更多可选项了';
export const hintPrefix = '💡 提示：';
export const currentCombinationOk = '  ✓ 当前组合暂未发现互斥';
export const gameOverTitle = '游戏结束';
export const finalScoreLabel = '最终得分：';
export const levelsCompletedLabel = '已完成关卡：';
export const scoreRecorded = '✅ 已记录到排行榜';
export const exportSuccess = '✅ 合规清单已导出到 data/ 目录';
export const noHistory = '暂无历史记录';
export const exportInProgress = '导出功能开发中...';
export const scoreUnit = '分';
export const levelUnit = '关';