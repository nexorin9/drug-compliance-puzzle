/**
 * 药品合规谜题游戏 - CLI 主入口
 */
import { MainMenu } from './cli/MainMenu.js';

/**
 * 启动游戏
 */
async function main() {
  try {
    const menu = new MainMenu();
    await menu.show();
  } catch (error) {
    console.error('游戏启动失败:', error);
    process.exit(1);
  }
}

main();