#!/usr/bin/env node

/**
 * 测试 electron-builder 配置
 * 验证配置文件是否正确加载和解析
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

console.log('🔍 测试 electron-builder 配置...\n');

// 检查配置文件是否存在
const configPath = path.join(__dirname, 'electron-builder.yml');
if (!fs.existsSync(configPath)) {
  console.error('❌ electron-builder.yml 文件不存在');
  process.exit(1);
}

try {
  // 读取并解析 YAML 配置
  const configContent = fs.readFileSync(configPath, 'utf8');
  const config = yaml.load(configContent);
  
  console.log('✅ 配置文件解析成功');
  console.log(`📦 应用名称: ${config.productName}`);
  console.log(`🆔 应用ID: ${config.appId}`);
  console.log(`©️  版权信息: ${config.copyright}`);
  console.log(`📁 输出目录: ${config.directories.output}`);
  
  // 检查发布配置
  if (config.publish && config.publish.length > 0) {
    console.log('\n🚀 发布配置:');
    config.publish.forEach((pub, index) => {
      console.log(`   ${index + 1}. ${pub.url}`);
    });
  }
  
  // 检查平台配置
  console.log('\n🖥️  平台配置:');
  if (config.win) {
    console.log('   ✅ Windows 配置已设置');
  }
  if (config.mac) {
    console.log('   ✅ macOS 配置已设置');
  }
  if (config.linux) {
    console.log('   ✅ Linux 配置已设置');
  }
  
  console.log('\n🎉 配置验证完成！');
  
} catch (error) {
  console.error('❌ 配置文件解析失败:', error.message);
  process.exit(1);
}