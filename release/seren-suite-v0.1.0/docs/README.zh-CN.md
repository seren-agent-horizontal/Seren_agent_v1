# Seren Suite v0.1.0 中文说明

这是一个可分发安装包，包含三部分：

- `seren-framework`
- `new-seren-wiki-mcp`
- `my-wiki` 种子知识库

## 适用平台

- macOS Apple Silicon
- macOS Intel
- Linux x64
- Linux arm64
- Windows x64

## 必要依赖

- `Node.js >= 20`
- `npm`
- `bun >= 1.1`

## 安装结果

安装完成后，会自动完成这些动作：

1. 把 `seren-framework` 复制到本地安装目录
2. 把 `new-seren-wiki-mcp` 复制到本地安装目录
3. 把 `my-wiki` 知识库复制到本地安装目录
4. 在用户级 `~/.seren/.seren.json` 中注册 `new-seren-wiki-mcp`
5. 创建本地启动命令

## 启动方式

### macOS / Linux

```bash
~/.local/bin/seren-suite
```

### Windows

```powershell
%LOCALAPPDATA%\seren-suite\bin\seren-suite.cmd
```

## 检索与模型逻辑

- 每轮对话会自动先走 `new-seren-wiki-mcp`
- `new-seren-wiki-mcp` 由 Seren 提供模型运行时
- embedding 优先级：
  1. embedding API
  2. LLM fingerprint
  3. lexical fallback

## 推荐配套服务

可选但推荐：

- `Qdrant`
- `Neo4j`

没有它们也能运行，但会退化到本地回退模式。

## 相关文档

- `../README.md`
- `./QUICKSTART.md`
- `./INSTALLATION.md`
- `./CONFIGURATION.md`
- `./TROUBLESHOOTING.md`
