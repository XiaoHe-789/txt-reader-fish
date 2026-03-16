import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

// 定义配置项名称常量（便于维护）
const CONFIG_SECTION = 'txtFish';
const CONFIG_PATH = 'folderPath';
const CONFIG_MAX_LENGTH = 'maxLineLength';
const CONFIG_OVERALL_LENGTH = 'overallLength';
const CONFIG_ALIGNMENT = 'alignment'; // center / left / right

export function activate(context: vscode.ExtensionContext) {
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
  statusBar.show();
  // 设置点击事件的命令
  statusBar.command = 'txtFish.statusClick';
  
  // ========== 从配置读取默认值（优先使用用户配置，无则用默认值） ==========
  const getConfig = () => vscode.workspace.getConfiguration(CONFIG_SECTION);
  let folderPath = getConfig().get<string>(CONFIG_PATH, 'C:\\readTxt');
  let maxLineLength = getConfig().get<number>(CONFIG_MAX_LENGTH, 60);
  let alignment = getConfig().get<string>(CONFIG_ALIGNMENT, 'center');

  // 当前选中的txt文件索引
  let currentFileIndex = 0;
  // 目录下的所有txt文件列表
  let txtFiles: string[] = [];
  
  // 文字数组
  let lines: string[] = [];
  // 记录当前行索引
  let currentLineIndex = 0;
  // 记录上次点击时间，用于判断双击
  let lastClickTime = 0;
  // 跳转步长
  let stepSize = 1;
  // 章节索引
  const chapterIndex: Record<string, number> = {};
  // 缓存清空前的状态栏文本，用于恢复
  let cachedStatusText: string = '';

  // 记录当前行索引
  function saveCurrentLine() {
    context.globalState.update('txtFish.currentLine', currentLineIndex);
    // 保存当前文件索引
    context.globalState.update('txtFish.currentFileIndex', currentFileIndex);
  }

  // ========== 更新配置并重新加载文件 ==========
  async function updateConfigAndReload() {
    const config = getConfig();
    // 读取最新配置
    folderPath = config.get<string>(CONFIG_PATH, 'C:\\readTxt');
    maxLineLength = config.get<number>(CONFIG_MAX_LENGTH, 60);
    alignment = config.get<string>(CONFIG_ALIGNMENT, 'Left');
    // 重新加载文件（包含文件列表）
    loadTxtFilesList();
    loadTxtFile();
    updateStatusBar();
    vscode.window.showInformationMessage('配置已更新，已重新加载文件');
  }

  // 加载目录下的所有txt文件列表
  function loadTxtFilesList() {
    try {
      // 检查路径是否存在
      if (!fs.existsSync(folderPath)) {
        vscode.window.showWarningMessage(`指定的文件夹不存在: ${folderPath}`);
        txtFiles = [];
        return;
      }

      // 获取目录下所有txt文件并排序
      txtFiles = fs.readdirSync(folderPath)
        .filter(f => f.endsWith('.txt'))
        .sort((a, b) => a.localeCompare(b, 'zh-CN')); // 按中文排序

      // 恢复上次选中的文件索引
      const savedFileIndex = context.globalState.get<number>('txtFish.currentFileIndex', 0);
      currentFileIndex = Math.min(savedFileIndex, txtFiles.length - 1);
      
    } catch (err) {
      vscode.window.showErrorMessage('读取txt文件列表失败: ' + (err as Error).message);
      txtFiles = [];
    }
  }

  //  读取文件内容并按原始换行符分割
  function loadTxtFile() {
    try {
      if (txtFiles.length === 0) {
        vscode.window.showWarningMessage(`${folderPath} 中没有找到txt文件`);
        lines = [];
        return;
      }

      // 使用当前选中的txt文件
      const filePath = path.join(folderPath, txtFiles[currentFileIndex]);
      const content = fs.readFileSync(filePath, 'utf-8');

      //  只按换行符分行（保留空行）
      lines = content.split(/\r?\n/);
      lines = lines.reduce((acc: string[], line: string) => {
        let i = 0;
        while (i < line.length) {
          acc.push(line.substring(i, i + maxLineLength));
          i += maxLineLength;
        }
        return acc;
      }, []);

      // 构建章节索引
      chapterIndexClear();
      // 章节索引
      lines.forEach((line, idx) => {
        const m = line.match(/第[\u4e00-\u9fa5]{1,10}章/);
        if (m) chapterIndex[m[0]] = idx;
      });

      // 恢复阅读进度
      const savedIndex = context.globalState.get<number>('txtFish.currentLine', 0);
      currentLineIndex = Math.min(savedIndex, lines.length - 1);

      // 提示当前加载的文件
      vscode.window.showInformationMessage(`已加载：${txtFiles[currentFileIndex]}`);
    } catch (err) {
      vscode.window.showErrorMessage('读取txt文件失败: ' + (err as Error).message);
      lines = [];
    }
  }

  // 切换到上一个txt文件
  function switchToPrevFile() {
    if (txtFiles.length <= 1) {
      vscode.window.showInformationMessage('当前目录下只有一个txt文件');
      return;
    }
    currentFileIndex = (currentFileIndex - 1 + txtFiles.length) % txtFiles.length;
    currentLineIndex = 0; // 重置阅读进度
    loadTxtFile();
    updateStatusBar();
    saveCurrentLine();
    vscode.window.showInformationMessage(`已切换到：${txtFiles[currentFileIndex]}`);
  }

  // 切换到下一个txt文件
  function switchToNextFile() {
    if (txtFiles.length <= 1) {
      vscode.window.showInformationMessage('当前目录下只有一个txt文件');
      return;
    }
    currentFileIndex = (currentFileIndex + 1) % txtFiles.length;
    currentLineIndex = 0; // 重置阅读进度
    loadTxtFile();
    updateStatusBar();
    saveCurrentLine();
    vscode.window.showInformationMessage(`已切换到：${txtFiles[currentFileIndex]}`);
  }

  // 手动选择要打开的txt文件
  async function selectTxtFile() {
    if (txtFiles.length === 0) {
      vscode.window.showWarningMessage(`${folderPath} 中没有找到txt文件`);
      return;
    }

    // 显示文件列表供选择
    const selectedFile = await vscode.window.showQuickPick(
      txtFiles.map(file => ({ label: file, value: file })),
      { placeHolder: `当前已选：${txtFiles[currentFileIndex]}，请选择要打开的txt文件` }
    );

    if (selectedFile) {
      currentFileIndex = txtFiles.indexOf(selectedFile.value);
      currentLineIndex = 0; // 重置阅读进度
      loadTxtFile();
      updateStatusBar();
      saveCurrentLine();
      vscode.window.showInformationMessage(`已切换到：${selectedFile.label}`);
    }
  }

  function chapterIndexClear() {
    for (const k of Object.keys(chapterIndex)) delete chapterIndex[k];
  }

  //  计算视觉长度，主要用于对齐
  function visualLength(str: string): number {
    return str.replace(/[^\x00-\xff]/g, 'xx').length;
  }

  //  居中填充（不限制最大字符数）
  function padCenter(str: string, width = 140): string {
    const len = visualLength(str); // 计算字符串的视觉长度
    const totalSpaces = Math.max(0, width - len); // 计算需要填充的总空格数
    return ' '.repeat(Math.floor(totalSpaces)) + str + ' '.repeat(Math.ceil(totalSpaces));
  }

  //  左侧对齐填充（不限制最大字符数）
  function padLeft(str: string, width = 140): string {
    const len = visualLength(str); // 计算字符串的视觉长度
    const spaces = Math.max(0, width - len)*2; // 计算需要填充的空格数
    return str + ' '.repeat(spaces);
  }

  //  右侧对齐填充（不限制最大字符数）
  function padRight(str: string, width = 140): string {
    const len = visualLength(str); // 计算字符串的视觉长度
    const spaces = Math.max(0, width - len)*2; // 计算需要填充的空格数
    return ' '.repeat(spaces) + str;
  }

  // 根据当前对齐方式格式化文本
  function formatTextByAlignment(str: string, width = 140): string {
    switch (alignment) {
      case 'left':
        return padLeft(str, width);
      case 'right':
        return padRight(str, width);
      case 'center':
      default:
        return padCenter(str, width);
    }
  }

  function updateStatusBar() {
    if (lines.length === 0) {
      statusBar.text = formatTextByAlignment('📄 无 txt 内容'); // 替换为统一格式化方法
      return;
    }
    const lineText = lines[currentLineIndex] ?? '';
    statusBar.text = formatTextByAlignment(lineText); // 替换为统一格式化方法
    statusBar.show();
  }

  // 清空状态栏方法
  function clearStatusBar() {
    // 缓存当前文本后清空
    cachedStatusText = statusBar.text;
    statusBar.text = '';
    statusBar.show();
  }

  // 恢复状态栏方法
  function restoreStatusBar() {
    if (cachedStatusText) {
      statusBar.text = cachedStatusText;
    } else {
      // 如果无缓存，重新渲染当前行
      updateStatusBar();
    }
    statusBar.show();
  }

  // 切换对齐方式
  async function changeAlignment() {
    const alignmentChoices = [
      { label: '📝 左对齐', value: 'left' },
      { label: '📝 居中对齐', value: 'center' },
      { label: '📝 右对齐', value: 'right' }
    ];

    const selected = await vscode.window.showQuickPick(alignmentChoices, {
      placeHolder: `当前对齐方式：${alignment === 'center' ? '居中' : alignment === 'left' ? '左' : '右'}`
    });

    if (selected) {
      alignment = selected.value;
      // 保存到配置（全局生效）
      await getConfig().update(CONFIG_ALIGNMENT, alignment, vscode.ConfigurationTarget.Global);
      updateStatusBar();
      vscode.window.showInformationMessage(`已切换为${selected.label.replace('📝 ', '')}`);
    }
  }

  function nextLine() {
    if (lines.length === 0) return;
    currentLineIndex = (currentLineIndex + stepSize) % lines.length;
    updateStatusBar();
    saveCurrentLine();
  }

  function previousLine() {
    if (lines.length === 0) return;
    currentLineIndex = (currentLineIndex - stepSize + lines.length) % lines.length;
    updateStatusBar();
    saveCurrentLine();
  }

  // ========== 打开设置界面的函数 ==========
  async function openSettings() {
    // 打开插件专属设置页面
    await vscode.commands.executeCommand('workbench.action.openSettings', `@ext:${context.extension.id} ${CONFIG_SECTION}`);
  }

  // ========== 快速修改配置的菜单选项 ==========
  async function editConfigQuick() {
    const choice = await vscode.window.showQuickPick(
      ['📁 修改文件路径', '📏 修改每行最大长度', '📐 切换对齐方式', '📑 切换/选择txt文件', '⚙️ 打开详细设置'],
      { placeHolder: '⚡ 快速修改配置' }
    );

    if (choice === '📁 修改文件路径') {
      // 让用户选择文件夹
      const folderUri = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        defaultUri: vscode.Uri.file(folderPath),
        openLabel: '选择txt文件所在文件夹'
      });

      if (folderUri?.[0]) {
        const newPath = folderUri[0].fsPath;
        // 更新配置
        await getConfig().update(CONFIG_PATH, newPath, vscode.ConfigurationTarget.Global);
        await updateConfigAndReload();
      }
    }

    if (choice === '📏 修改每行最大长度') {
      const newLength = await vscode.window.showInputBox({
        prompt: `请输入每行最大字符长度（当前：${maxLineLength}）`,
        value: maxLineLength.toString(),
        validateInput(value) {
          const num = parseInt(value, 10);
          if (isNaN(num) || num < 10 || num > 200) {
            return '请输入10-200之间的有效数字';
          }
          return null;
        }
      });

      if (newLength) {
        const num = parseInt(newLength, 10);
        await getConfig().update(CONFIG_MAX_LENGTH, num, vscode.ConfigurationTarget.Global);
        await updateConfigAndReload();
      }
    }

    if (choice === '📐 切换对齐方式') {
      await changeAlignment();
    }

    if (choice === '📑 切换/选择txt文件') {
      await selectTxtFile();
    }

    if (choice === '⚙️ 打开详细设置') {
      openSettings();
    }
  }

  // 状态栏菜单（配置修改选项）
  async function showMenu() {
    const choice = await vscode.window.showQuickPick(
      [
        '🪄 跳转到章节', 
        '📑 切换txt文件',
        '⬅️ 上一个txt文件',
        '➡️ 下一个txt文件',
        '⚙️ 设置翻页步长 (1/5/10/20)', 
        '📐 切换对齐方式', 
        '🔧 修改插件配置'
      ], 
      { placeHolder: '📘 请选择操作' }
    );
  
    if (choice === '🪄 跳转到章节') {
      const chap = await vscode.window.showInputBox({
        prompt: '请输入完整章节关键词，例如 “第五章”、“五百章”、“第500章”等(其实只是Ctrl+F)',
        validateInput(value) {
          return value.trim().length === 0 ? '输入不能为空' : null;
        }
      });
    
      if (chap) {
        const keyword = chap.trim();
        const idx = lines.findIndex(line => line.includes(keyword));
        if (idx !== -1) {
          currentLineIndex = idx;
          updateStatusBar();
          saveCurrentLine();
          vscode.window.showInformationMessage(`已跳转到包含“${keyword}”的章节`);
        } else {
          vscode.window.showWarningMessage(`未找到包含“${keyword}”的章节`);
        }
      }
    }

    if (choice === '📑 切换txt文件') {
      await selectTxtFile();
    }

    if (choice === '⬅️ 上一个txt文件') {
      switchToPrevFile();
    }

    if (choice === '➡️ 下一个txt文件') {
      switchToNextFile();
    }
  
    if (choice === '⚙️ 设置翻页步长 (1/5/10/20)') {
      const step = await vscode.window.showQuickPick(['1', '5', '10', '20'], {
        placeHolder: '选择向下翻页的行数'
      });
      if (step) {
        stepSize = parseInt(step, 10);
        vscode.window.showInformationMessage(`翻页步长已设置为 ${stepSize} 行`);
      }
    }

    if (choice === '📐 切换对齐方式') {
      await changeAlignment();
    }

    if (choice === '🔧 修改插件配置') {
      await editConfigQuick();
    }
  }

  // 模拟双击命令：单击下一行，快速双击弹出菜单
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.statusClick', () => {
    const now = Date.now();
    if (now - lastClickTime < 400) {
      console.log('双击');
      showMenu();
    } else {
      nextLine();
    }
    lastClickTime = now;
  }));

  // ========== 注册配置相关命令 ==========
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.openSettings', openSettings));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.editConfig', editConfigQuick));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.nextLine', nextLine));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.previousLine', previousLine));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.showMenu', showMenu));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.changeAlignment', changeAlignment));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.clearStatusBar', clearStatusBar));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.restoreStatusBar', restoreStatusBar));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.switchToPrevFile', switchToPrevFile));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.switchToNextFile', switchToNextFile));
  context.subscriptions.push(vscode.commands.registerCommand('txtFish.selectTxtFile', selectTxtFile));

  // ========== 监听配置变化，自动生效 ==========
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration(CONFIG_SECTION)) {
      updateConfigAndReload();
    }
  }));

  // 初始加载（先加载文件列表，再加载文件）
  loadTxtFilesList();
  loadTxtFile();
  updateStatusBar();

  // 监听文件变化（使用配置的folderPath）
  const watcher = vscode.workspace.createFileSystemWatcher(path.join(folderPath, '*.txt'));
  watcher.onDidChange(() => {
    loadTxtFile();
    updateStatusBar();
  });
  watcher.onDidCreate(() => {
    loadTxtFilesList(); // 文件新增时更新列表
    loadTxtFile();
    updateStatusBar();
  });
  watcher.onDidDelete(() => {
    loadTxtFilesList(); // 文件删除时更新列表
    loadTxtFile();
    updateStatusBar();
  });
  context.subscriptions.push(watcher);
}

export function deactivate() {
  console.log('插件已关闭');
}
