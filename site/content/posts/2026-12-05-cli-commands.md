---
title: 命令行常用命令备忘
date: 2026-12-05
summary: 每天都会用到的一批命令行操作，复制粘贴就能用。
tags: 命令行, 工具
---

自己反复查的备忘，放这里省得再搜。

## 文件与目录

```bash
# 找文件（含内容搜索）
grep -rn "关键词" .
find . -name "*.md" -mtime -7   # 最近 7 天改过的 md 文件

# 批量重命名（谨慎，先加 echo 预览）
find . -name "*.jpeg" -exec sh -c 'echo mv "$1" "${1%.jpeg}.jpg"' _ {} \;
```

## Git 日常

```bash
git status                 # 看一眼当前状态
git diff                   # 看改了什么
git log --oneline -10      # 最近 10 条提交
git stash                  # 临时存起改动
git stash pop              # 恢复改动
```

> **警告**：`git reset --hard` 会丢改动，执行前先 `git status` 确认分支，别在 main 上随手按回车。

## 端口与进程

```bash
lsof -i :3000              # 谁占了 3000 端口
kill -9 <PID>              # 结束进程
```

## 网络

```bash
curl -I https://example.com          # 只看响应头
curl -fsSL --http1.1 -o out.zip URL  # 下载（HTTP/1.1 兜底）
```

> **提示**：`curl` 报 `HTTP/2 framing layer` 错误时，加 `--http1.1` 基本都能解决。

## 文本处理

```bash
grep -rn "关键词" . --include="*.md"  # 只在 md 文件里搜
sed -i '' 's/旧/新/g' file.txt        # macOS 原地替换（Linux 去掉两个单引号）
awk '{print $1}' file.txt             # 取第一列
tail -f log.txt                       # 实时追日志，Ctrl+C 退出
```

> **坑点**：macOS 自带 `sed` 的 `-i` 后面必须跟 `''`，写成 `sed -i 's/a/b/'` 会报错；GNU sed（Linux）正相反。想跨平台统一写法，可以用 `perl -pi -e 's/a/b/' file.txt`。

## 压缩与解压

```bash
tar -czf out.tar.gz dir/     # 打包并 gzip 压缩
tar -xzf out.tar.gz          # 解压到当前目录
zip -r out.zip dir/          # 打 zip 包
unzip out.zip -d target/     # 解压到指定目录
```

## 磁盘与进程

```bash
du -sh * | sort -h    # 看当前目录各项大小，从大到小
df -h                 # 各分区剩余空间
ps aux | grep node    # 找某个进程
```

## 权限与可执行

```bash
chmod +x script.sh    # 给脚本加执行权限
ls -l file            # 看权限详情
```

## 命令复用

```bash
!!                    # 重跑上一条命令
sudo !!               # 上一条命令加 sudo 重跑
history | grep git    # 翻历史里带 git 的命令
Ctrl + R              # 交互式搜索历史命令
```
