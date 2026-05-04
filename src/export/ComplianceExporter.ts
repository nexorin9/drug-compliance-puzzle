import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';
import type { GameState, LevelResult, Drug, Consumable, ConsumableSet } from '../types.js';
import { ExclusionEngine } from '../engine/ExclusionEngine.js';
import { EdgeCaseDetector } from '../engine/EdgeCaseDetector.js';

/**
 * 合规清单导出器
 * 将玩家完成的关卡结果导出为：终端彩色输出、Markdown 清单、JSON 报告
 */
export class ComplianceExporter {
  private exclusionEngine: ExclusionEngine;
  private edgeCaseDetector: EdgeCaseDetector;

  constructor() {
    this.exclusionEngine = new ExclusionEngine();
    this.edgeCaseDetector = new EdgeCaseDetector();
  }

  /**
   * 终端彩色输出
   */
  toTerminal(state: GameState): void {
    console.log('\n');
    console.log(chalk.cyan.bold('═══════════════════════════════════════════'));
    console.log(chalk.cyan.bold('        合规检查清单 - 终端预览'));
    console.log(chalk.cyan.bold('═══════════════════════════════════════════'));

    // 打印游戏状态概览
    console.log(chalk.white(`\n当前关卡: ${chalk.yellow(state.currentLevel)}`));
    console.log(chalk.white(`累计得分: ${chalk.green.bold(state.score)}`));
    console.log(chalk.white(`剩余生命: ${chalk.red('♥'.repeat(state.lives))}`));
    console.log(chalk.white(`游戏难度: ${this.getDifficultyLabel(state.difficulty)}`));

    // 打印已选项目
    console.log(chalk.cyan('\n── 已选药品/耗材组件 ──'));
    if (state.selectedItems.length === 0) {
      console.log(chalk.gray('  （尚未选择任何项目）'));
    } else {
      state.selectedItems.forEach((item) => {
        const name = 'name' in item ? item.name : 'unknown';
        const category = 'category' in item ? item.category : 'unknown';
        console.log(chalk.white(`  • ${name} [${category}]`));
      });
    }

    // 打印互斥检查结果
    console.log(chalk.cyan('\n── 互斥检查结果 ──'));
    if (state.selectedItems.length < 2) {
      console.log(chalk.gray('  （需要至少2个项目才能进行互斥检查）'));
    } else {
      const exclusionResults = this.checkAllExclusions(state.selectedItems);
      if (exclusionResults.length === 0) {
        console.log(chalk.green.bold('  ✓ 暂未发现互斥关系'));
      } else {
        exclusionResults.forEach((result) => {
          const icon = this.getSeverityIcon(result.severity);
          const color = this.getSeverityColor(result.severity);
          console.log(color(`  ${icon} ${result.drug1Name} ↔ ${result.drug2Name}`));
          console.log(color(`     原因: ${result.reason}`));
        });
      }
    }

    // 打印会签签字栏
    console.log(chalk.cyan('\n── 会签签字栏 ──'));
    console.log(this.generateSignatureBlock());

    console.log(chalk.cyan.bold('═══════════════════════════════════════════\n'));
  }

  /**
   * 导出为 Markdown 文件
   */
  async toMarkdown(state: GameState, filename?: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFilename = filename || `compliance-checklist-${timestamp}.md`;
    const filepath = path.join('data', outputFilename);

    // 确保 data 目录存在
    await fs.mkdir('data', { recursive: true });

    const content = this.generateMarkdownContent(state);

    await fs.writeFile(filepath, content, 'utf-8');
    console.log(chalk.green(`✓ Markdown 清单已导出: ${filepath}`));

    return filepath;
  }

  /**
   * 导出为 JSON 文件
   */
  async toJson(state: GameState, filename?: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputFilename = filename || `level-result-${timestamp}.json`;
    const filepath = path.join('data', outputFilename);

    // 确保 data 目录存在
    await fs.mkdir('data', { recursive: true });

    const jsonContent = this.generateJsonContent(state);

    await fs.writeFile(filepath, jsonContent, 'utf-8');
    console.log(chalk.green(`✓ JSON 报告已导出: ${filepath}`));

    return filepath;
  }

  /**
   * 生成会签签字栏
   */
  generateSignatureBlock(): string {
    return `
| 科室/部门 | 签字 | 日期 |
|-----------|------|------|
| 药剂科 | ____________________ | __________ |
| 医保办 | ____________________ | __________ |
| 科室负责人 | ____________________ | __________ |
`;
  }

  /**
   * 从游戏状态构建套餐对象（用于边缘案例检测）
   */
  private buildConsumableSetFromState(state: GameState): ConsumableSet {
    const drugs = state.selectedItems.filter((item): item is Drug => 'activeIngredient' in item);
    const consumables = state.selectedItems.filter((item): item is Consumable => !('activeIngredient' in item));
    const totalPrice = state.selectedItems.reduce((sum, item) => sum + ('price' in item ? item.price : 0), 0);

    return {
      id: `level-${state.currentLevel}`,
      name: `第${state.currentLevel}关套餐`,
      items: drugs,
      consumables,
      totalPrice,
      医保分类: '待定',
    };
  }

  /**
   * 检测当前游戏状态的边缘案例
   */
  detectEdgeCases(state: GameState) {
    const pkg = this.buildConsumableSetFromState(state);
    return this.edgeCaseDetector.detectEdgeCases(pkg);
  }

  /**
   * 生成 Markdown 报告内容
   */
  private generateMarkdownContent(state: GameState): string {
    const now = new Date();
    const dateStr = now.toLocaleString('zh-CN');
    const timestamp = now.toISOString();

    // 获取互斥检查结果
    const exclusionResults = state.selectedItems.length >= 2
      ? this.checkAllExclusions(state.selectedItems)
      : [];

    // 计算总计
    const totalPrice = state.selectedItems.reduce((sum, item) => {
      return sum + ('price' in item ? item.price : 0);
    }, 0);

    // 按类别分组
    const drugs = state.selectedItems.filter((item): item is Drug => 'activeIngredient' in item);
    const consumables = state.selectedItems.filter((item): item is Consumable => !('activeIngredient' in item));

    let markdown = `# 合规检查清单

**生成时间**: ${dateStr}
**游戏关卡**: 第 ${state.currentLevel} 关
**难度等级**: ${this.getDifficultyLabel(state.difficulty)}

---

## 基本信息

| 项目 | 内容 |
|------|------|
| 累计得分 | ${state.score} |
| 剩余生命 | ${state.lives} 条 |
| 已通过关卡数 | ${state.levelHistory.filter(r => r.passed).length} |
| 总计已选项目 | ${state.selectedItems.length} 项 |
| 合计预估价格 | ¥${totalPrice.toFixed(2)} |

---

## 已选药品清单

${drugs.length > 0 ? `
| 药品名称 | 类别 | 成分 | 单次剂量 | 单位 | 医保编码 | 预估价格 | 备注 |
|---------|------|------|----------|------|----------|----------|------|
${drugs.map(d => {
  const exclusionInfo = exclusionResults.find(
    r => r.drug1Id === d.id || r.drug2Id === d.id
  );
  const warning = exclusionInfo ? `⚠ ${exclusionInfo.severity === 'forbidden' ? '【禁止】' : exclusionInfo.severity === 'error' ? '【错误】' : '【警告】'} ${exclusionInfo.reason}` : '';
  return `| ${d.name} | ${d.category} | ${d.activeIngredient} | ${d.dosage} | ${d.unit} | ${d.医保编码} | ¥${d.price.toFixed(2)} | ${warning} |`;
}).join('\n')}
` : '*（无）*'}

---

## 已选耗材清单

${consumables.length > 0 ? `
| 耗材名称 | 类别 | 单位 | 医保编码 | 预估价格 | 备注 |
|----------|------|------|----------|----------|------|
${consumables.map(c => {
  const coldChainNote = c.需要冷链 ? '❄ 需要冷链' : '';
  return `| ${c.name} | ${c.category} | ${c.unit} | ${c.医保编码} | ¥${c.price.toFixed(2)} | ${coldChainNote} |`;
}).join('\n')}
` : '*（无）*'}

---

## 互斥检查结果

${exclusionResults.length > 0 ? `
### 发现 ${exclusionResults.length} 个互斥关系

${exclusionResults.map((result, index) => {
  const severityBadge = result.severity === 'forbidden' ? '🚫 禁止' : result.severity === 'error' ? '❌ 错误' : '⚠️ 警告';
  return `
#### ${index + 1}. ${severityBadge}

- **互斥药品1**: ${result.drug1Name}
- **互斥药品2**: ${result.drug2Name}
- **严重程度**: ${result.severity}
- **原因说明**: ${result.reason}
`;
}).join('\n')}

### 汇总

| 严重程度 | 数量 |
|----------|------|
| 禁止 (forbidden) | ${exclusionResults.filter(r => r.severity === 'forbidden').length} |
| 错误 (error) | ${exclusionResults.filter(r => r.severity === 'error').length} |
| 警告 (warn) | ${exclusionResults.filter(r => r.severity === 'warn').length} |

> **提示**: 禁止级互斥表示绝对不能同用，错误级互斥表示通常不应同用，警告级互斥表示需要特别关注。

` : '> ✓ 暂未发现互斥关系'}

---

## 关卡历史记录

${state.levelHistory.length > 0 ? `
| 关卡 | 得分 | 用时 | 提示次数 | 是否通过 |
|------|------|------|----------|----------|
${state.levelHistory.map(result => {
  const status = result.passed ? '✓ 通过' : '✗ 失败';
  return `| ${result.levelId} | ${result.score} | ${result.timeSpent}秒 | ${result.hintsUsed} | ${status} |`;
}).join('\n')}
` : '*（暂无历史记录）*'}

---

## 边缘案例提示

${(() => {
  const edgeCases = this.detectEdgeCases(state);
  if (edgeCases.length === 0) {
    return '> ✓ 暂未发现边缘阻塞案例';
  }
  const report = this.edgeCaseDetector.getEdgeCaseReport(edgeCases);
  return `\`\`\`\n${report}\n\`\`\``;
})()}

---

## 会签签字栏

> 请在审批后手写签字

| 科室/部门 | 签字 | 日期 |
|-----------|------|------|
| 药剂科 | ____________________ | __________ |
| 医保办 | ____________________ | __________ |
| 科室负责人 | ____________________ | __________ |

---

**文件生成时间**: ${timestamp}
**备注**: 本清单仅供参考，实际用药合规性请以官方指南和系统审核为准。

`;

    return markdown;
  }

  /**
   * 生成 JSON 报告内容
   */
  private generateJsonContent(state: GameState): string {
    const exclusionResults = state.selectedItems.length >= 2
      ? this.checkAllExclusions(state.selectedItems)
      : [];

    const totalPrice = state.selectedItems.reduce((sum, item) => {
      return sum + ('price' in item ? item.price : 0);
    }, 0);

    const report = {
      generatedAt: new Date().toISOString(),
      gameState: {
        currentLevel: state.currentLevel,
        difficulty: state.difficulty,
        score: state.score,
        lives: state.lives,
        selectedItemsCount: state.selectedItems.length,
        totalEstimatedPrice: totalPrice,
      },
      selectedItems: state.selectedItems.map(item => ({
        id: item.id,
        name: item.name,
        category: 'category' in item ? item.category : null,
        price: 'price' in item ? item.price : null,
        医保编码: '医保编码' in item ? item.医保编码 : null,
        ...('activeIngredient' in item && {
          activeIngredient: item.activeIngredient,
          dosage: item.dosage,
          unit: item.unit,
          适应证: item.适应证,
          国谈药: item.国谈药 || false,
          双通道: item.双通道 || false,
        }),
        ...('需要冷链' in item && { 需要冷链: item.需要冷链 }),
      })),
      exclusionCheck: {
        totalExclusions: exclusionResults.length,
        bySeverity: {
          forbidden: exclusionResults.filter(r => r.severity === 'forbidden').length,
          error: exclusionResults.filter(r => r.severity === 'error').length,
          warn: exclusionResults.filter(r => r.severity === 'warn').length,
        },
        details: exclusionResults.map(r => ({
          drug1: { id: r.drug1Id, name: r.drug1Name },
          drug2: { id: r.drug2Id, name: r.drug2Name },
          severity: r.severity,
          reason: r.reason,
        })),
      },
      levelHistory: state.levelHistory.map(result => ({
        levelId: result.levelId,
        score: result.score,
        timeSpent: result.timeSpent,
        hintsUsed: result.hintsUsed,
        passed: result.passed,
        correctItemsCount: result.correctItems.length,
        missedItemsCount: result.missedItems.length,
        trapItemsSelectedCount: result.trapItemsSelected.length,
      })),
      signatureBlock: {
        药剂科: { signed: false },
        医保办: { signed: false },
        科室负责人: { signed: false },
      },
    };

    return JSON.stringify(report, null, 2);
  }

  /**
   * 检查所有已选项目之间的互斥关系
   */
  private checkAllExclusions(items: (Drug | Consumable)[]): Array<{
    drug1Id: string;
    drug1Name: string;
    drug2Id: string;
    drug2Name: string;
    reason: string;
    severity: 'warn' | 'error' | 'forbidden';
  }> {
    const results: Array<{
      drug1Id: string;
      drug1Name: string;
      drug2Id: string;
      drug2Name: string;
      reason: string;
      severity: 'warn' | 'error' | 'forbidden';
    }> = [];

    const drugs = items.filter((item): item is Drug => 'activeIngredient' in item);

    for (let i = 0; i < drugs.length; i++) {
      for (let j = i + 1; j < drugs.length; j++) {
        const drug1 = drugs[i];
        const drug2 = drugs[j];

        const checkResult = this.exclusionEngine.checkCompatibility([drug1], drug2);

        if (!checkResult.compatible && checkResult.exclusions.length > 0) {
          const exclusion = checkResult.exclusions[0];
          results.push({
            drug1Id: drug1.id,
            drug1Name: drug1.name,
            drug2Id: drug2.id,
            drug2Name: drug2.name,
            reason: exclusion.reason,
            severity: exclusion.severity,
          });
        }
      }
    }

    return results;
  }

  /**
   * 获取难度标签
   */
  private getDifficultyLabel(difficulty: 'easy' | 'medium' | 'hard'): string {
    switch (difficulty) {
      case 'easy': return '简单';
      case 'medium': return '中等';
      case 'hard': return '困难';
      default: return difficulty;
    }
  }

  /**
   * 获取严重程度图标
   */
  private getSeverityIcon(severity: 'warn' | 'error' | 'forbidden'): string {
    switch (severity) {
      case 'forbidden': return chalk.red('🚫');
      case 'error': return chalk.red('❌');
      case 'warn': return chalk.yellow('⚠️');
      default: return '•';
    }
  }

  /**
   * 获取严重程度颜色
   */
  private getSeverityColor(severity: 'warn' | 'error' | 'forbidden'): (str: string) => string {
    switch (severity) {
      case 'forbidden':
      case 'error':
        return chalk.red;
      case 'warn':
        return chalk.yellow;
      default:
        return chalk.white;
    }
  }
}

export default ComplianceExporter;
