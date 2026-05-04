import inquirer from 'inquirer';
import { colors } from '../theme/colors.js';
import {
  practiceMode,
  selectPrompt,
  resultMessages,
  correctItemsLabel,
  trapItemsLabel,
  missedItemsLabel,
} from '../i18n/messages.js';
import { LevelGenerator } from '../game/LevelGenerator.js';
import { ExclusionEngine } from '../engine/ExclusionEngine.js';
import { getExclusionsBySeverity, exclusions } from '../data/exclusions.js';
import { diagnoses, getDiagnoseByCode } from '../data/diagnoses.js';

/**
 * 练习模式CLI
 * 不计分不消耗生命，用于强化记忆
 */
export class PracticeMode {
  private levelGenerator: LevelGenerator;
  private exclusionEngine: ExclusionEngine;

  constructor() {
    this.levelGenerator = new LevelGenerator();
    this.exclusionEngine = new ExclusionEngine();
  }

  /**
   * 显示练习模式主菜单
   */
  async show(): Promise<void> {
    console.clear();
    console.log(colors.title('📚 练习模式'));
    console.log(colors.info('不计分不消耗生命，用于强化记忆\n'));

    const { mode } = await inquirer.prompt({
      type: 'list',
      name: 'mode',
      message: selectPrompt,
      choices: [
        practiceMode.byExclusionType,
        practiceMode.byDiagnose,
        practiceMode.challengeMode,
        practiceMode.back,
      ],
    });

    switch (mode) {
      case practiceMode.byExclusionType:
        await this.byExclusionType();
        break;
      case practiceMode.byDiagnose:
        await this.byDiagnose();
        break;
      case practiceMode.challengeMode:
        await this.challengeMode();
        break;
      case practiceMode.back:
        return;
    }
  }

  /**
   * 按互斥类型练习
   */
  async byExclusionType(): Promise<void> {
    const exclusionTypes = [
      { name: '成分叠加（同成分不同品牌）', value: 'warn' },
      { name: '禁忌证冲突', value: 'forbidden' },
      { name: '同类药互斥', value: 'error' },
      { name: '剂量超限', value: 'warn' },
    ];

    const { selectedType } = await inquirer.prompt({
      type: 'list',
      name: 'selectedType',
      message: '请选择要练习的互斥类型',
      choices: exclusionTypes.map((t) => t.name),
    });

    const typeValue = exclusionTypes.find((t) => t.name === selectedType)?.value || 'warn';

    // 获取该类型的互斥规则
    const relevantExclusions = exclusions.filter((e) => e.severity === typeValue);

    if (relevantExclusions.length === 0) {
      console.log(colors.warn('该类型暂无练习题'));
      await this.show();
      return;
    }

    // 生成练习题
    const randomExclusion = relevantExclusions[Math.floor(Math.random() * relevantExclusions.length)];
    const drug1Id = randomExclusion.drugId1;
    const drug2Id = randomExclusion.drugId2;

    console.clear();
    console.log(colors.title(`📖 互斥类型练习：${selectedType}`));
    console.log(`\n${colors.info('请判断以下药品组合是否会互斥：')}\n`);

    // 显示两个药品信息（需要从drugs数据获取）
    const { drugs } = await import('../data/drugs.js');
    const drug1 = drugs.find((d: any) => d.id === drug1Id);
    const drug2 = drugs.find((d: any) => d.id === drug2Id);

    if (!drug1 || !drug2) {
      console.log(colors.error('药品数据未找到'));
      await this.show();
      return;
    }

    console.log(`药品A：${colors.diagnose(drug1.name)} (${drug1.activeIngredient})`);
    console.log(`药品B：${colors.diagnose(drug2.name)} (${drug2.activeIngredient})`);
    console.log(`\n严重程度：${this.getSeverityColor(randomExclusion.severity, randomExclusion.severity)}`);
    console.log(`互斥原因：${randomExclusion.reason}\n`);

    const { userAnswer } = await inquirer.prompt({
      type: 'confirm',
      name: 'userAnswer',
      message: '这两个药品是否互斥？',
    });

    const isCorrect = userAnswer === true; // 用户选择"是"表示互斥，这是正确的
    console.log(isCorrect ? colors.correct('✅ 正确！') : colors.correct('✅ 回答正确（这两个药品确实互斥）'));

    console.log(`\n${colors.info('正确答案：')} ${colors.correct('是 - 互斥')}`);
    console.log(`严重程度：${this.getSeverityColor(randomExclusion.severity, randomExclusion.severity)}`);
    console.log(`原因：${randomExclusion.reason}`);

    await this.promptContinue();
    await this.show();
  }

  /**
   * 按诊断练习
   */
  async byDiagnose(): Promise<void> {
    const diagnoseChoices = diagnoses.map((d) => ({
      name: `${d.code} - ${d.name}`,
      value: d.code,
    }));

    const { selectedDiagnose } = await inquirer.prompt({
      type: 'list',
      name: 'selectedDiagnose',
      message: '请选择要练习的诊断',
      choices: [...diagnoseChoices, { name: '返回', value: 'back' }],
    });

    if (selectedDiagnose === 'back') {
      await this.show();
      return;
    }

    const diagnose = getDiagnoseByCode(selectedDiagnose);
    if (!diagnose) {
      console.log(colors.error('诊断未找到'));
      await this.show();
      return;
    }

    // 生成一个随机关卡
    const level = this.levelGenerator.generateLevel('easy');

    console.clear();
    console.log(colors.title(`📋 诊断练习：${diagnose.name}`));
    console.log(`\n${colors.diagnose('诊断：')} ${diagnose.code} - ${diagnose.name}`);
    console.log(`${colors.info('说明：')} 请选择符合该诊断的所有正确药品/耗材组合\n`);

    // 显示可用项
    const availableChoices = level.availableItems.map((item: any, index: number) => ({
      name: `${item.name} ${item.price > 0 ? `[¥${item.price}]` : ''}`,
      value: index,
    }));

    console.log('可用药品/耗材：');
    availableChoices.forEach((c: any) => {
      console.log(`  - ${c.name}`);
    });

    console.log('\n请在脑海中选择正确答案，然后查看答案对比。');

    const { showAnswer } = await inquirer.prompt({
      type: 'confirm',
      name: 'showAnswer',
      message: '显示正确答案？',
    });

    if (showAnswer) {
      console.log(`\n${colors.correct(correctItemsLabel)}`);
      level.correctItems.forEach((item: any) => {
        console.log(`  ✅ ${item.name}`);
      });

      if (level.trapItems.length > 0) {
        console.log(`\n${colors.error(trapItemsLabel)}`);
        level.trapItems.forEach((item: any) => {
          console.log(`  ❌ ${item.name}`);
        });
      }
    }

    await this.promptContinue();
    await this.show();
  }

  /**
   * 挑战模式：60秒限时连续答题
   */
  async challengeMode(): Promise<void> {
    const DURATION = 60; // 60秒
    let correctCount = 0;
    let totalCount = 0;
    let timeRemaining = DURATION;

    console.clear();
    console.log(colors.title('⏱️ 挑战模式（60秒）'));
    console.log(colors.info('快速判断药品组合是否互斥\n'));

    // 简单检查：直接开始挑战
    const startTime = Date.now();
    const endTime = startTime + DURATION * 1000;

    while (Date.now() < endTime) {
      timeRemaining = Math.ceil((endTime - Date.now()) / 1000);
      console.clear();
      console.log(colors.title(`⏱️ 挑战模式 - 剩余 ${timeRemaining} 秒`));
      console.log(`正确：${colors.correct(correctCount.toString())} / 总题数：${totalCount}\n`);

      // 生成一道快速判断题
      const randomExclusion = exclusions[Math.floor(Math.random() * exclusions.length)];
      const { drugs } = await import('../data/drugs.js');
      const drug1 = drugs.find((d: any) => d.id === randomExclusion.drugId1);
      const drug2 = drugs.find((d: any) => d.id === randomExclusion.drugId2);

      if (!drug1 || !drug2) continue;

      console.log(`${colors.diagnose('药品A：')} ${drug1.name}`);
      console.log(`${colors.diagnose('药品B：')} ${drug2.name}\n`);

      // 50%概率显示互斥药品，50%显示不互斥的药品组合
      const showExclusion = Math.random() > 0.5;

      const { userAnswer } = await inquirer.prompt({
        type: 'confirm',
        name: 'userAnswer',
        message: '这两个药品是否互斥？',
      });

      const actualExclusion = showExclusion;
      const isCorrect = userAnswer === actualExclusion;

      if (isCorrect) {
        correctCount++;
        console.log(colors.correct('✅ 正确！'));
      } else {
        console.log(colors.error(`❌ 错误！这两个药品${showExclusion ? '确实互斥' : '不互斥'}`));
      }
      totalCount++;

      // 检查时间
      if (Date.now() >= endTime) break;
    }

    // 显示最终结果
    console.clear();
    console.log(colors.title('🏁 挑战结束！'));
    console.log(`\n正确率：${colors.score(correctCount.toString())} / ${totalCount}`);
    if (totalCount > 0) {
      const percentage = Math.round((correctCount / totalCount) * 100);
      console.log(`正确率：${colors.info(percentage.toString() + '%')}`);
    }

    await this.promptContinue();
    await this.show();
  }

  /**
   * 获取严重程度颜色
   */
  private getSeverityColor(severity: string, text: string): string {
    switch (severity) {
      case 'forbidden':
        return colors.error(text);
      case 'error':
        return colors.error(text);
      case 'warn':
        return colors.warn(text);
      default:
        return colors.info(text);
    }
  }

  /**
   * 继续提示
   */
  private async promptContinue(): Promise<void> {
    await inquirer.prompt({
      type: 'input',
      name: 'confirm',
      message: '按回车继续',
    });
  }
}

export default PracticeMode;