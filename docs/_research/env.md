# 本机环境调研报告（env.md）

- 调研对象：Windows 11 本机（MECHREVO Kuangshi16 Super Series GM6PX8X）
- 工作目录：`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker`
- 采样时间：2026-12-08 00:15 ~ 00:22（+08:00）
- 性质：**只调研**。未安装/卸载任何软件，未删除文件，未改系统配置；唯一写入是本报告 `docs/_research/env.md`（新建目录 `docs/_research`）。
- 执行环境说明：本会话命令实际由 **Windows PowerShell 5.1.26100.9818（PSEdition=Desktop）** 执行；`where.exe pwsh` 无结果，`C:\Program Files\PowerShell\7\pwsh.exe` 不存在，故"pwsh 工具"在本机回落为 PowerShell 5.1。
- 说明：工作目录在调研过程中被**并发会话**写入（详见 E 节），本报告 E 节同时记录"初始状态"和"当前状态"。

---

## A. 硬件与系统

### A1. 系统版本

```text
Caption                : Microsoft Windows 11 Home China
Version                : 10.0.26300
BuildNumber            : 26300
OSArchitecture         : 64-bit
```

与已知信息一致：Windows 11 Home China 10.0.26300 64-bit。

### A2. WSL（结论：有 WSL2 运行时，但没有 Linux 通用发行版）

```text
wsl --status :
默认分发: docker-desktop
默认版本: 2

wsl -l -v :
  NAME              STATE           VERSION
* docker-desktop    Stopped         2

wsl --version :
WSL 版本： 2.2.4.0
内核版本： 5.15.153.1-2
WSLg 版本： 1.0.61
Windows 版本： 10.0.26300.9974
```

- 已安装 WSL2（2.2.4.0）。
- 仅有 `docker-desktop` 一个发行版（Docker Desktop 的后端），当前 `Stopped`。
- **没有 Ubuntu/Debian 等可用的 Linux 通用发行版**，不能直接靠 WSL 跑 Linux 工具链（本次未安装）。

### A3. CPU（确认与已知一致）

```text
Name                      : 13th Gen Intel(R) Core(TM) i9-13900HX
NumberOfCores             : 24
NumberOfLogicalProcessors : 32
MaxClockSpeed             : 2200
```

24 物理核 / 32 逻辑线程，与已知一致。

### A4. GPU（有独显；nvidia-smi 可用）

```text
> nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv
name, memory.total [MiB], driver_version
NVIDIA GeForce RTX 4080 Laptop GPU, 12282 MiB, 610.74

> nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version --format=csv,noheader
NVIDIA GeForce RTX 4080 Laptop GPU, 12282 MiB, 8128 MiB, 610.74
```

`nvidia-smi` 位于 `C:\Windows\system32\nvidia-smi.exe`（在 PATH 中）。

`Win32_VideoController` 全量：

```text
Name           : OrayIddDriver Device              (向日葵虚拟显示器，DriverVersion 17.1.58.818)
Name           : Todesk Virtual Display Adapter    (ToDesk 虚拟显示器，DriverVersion 16.44.2.509)
Name           : Intel(R) UHD Graphics             (核显，DriverVersion 31.0.101.4502)
Name           : NVIDIA GeForce RTX 4080 Laptop GPU (独显，DriverVersion 32.0.16.1074)
```

- **有独立显卡**：NVIDIA GeForce RTX 4080 Laptop GPU，显存 12282 MiB（约 12 GB），驱动 610.74。
- 另有 Intel UHD 核显；Oray/ToDesk 为远程桌面虚拟显示器，无实际算力。
- `Win32_VideoController.AdapterRAM` 对 NVIDIA 报 4293918720（≈4 GB）是 32 位接口截断值，不采信，显存以 nvidia-smi 的 12282 MiB 为准。

### A5. 内存

```text
TotalVisibleMemorySize : 33276264 KB  = 31.73 GB
Win32_ComputerSystem.TotalPhysicalMemory : 34074894336 = 31.73 GB

FreePhysicalMemory 采样：
  00:16  9843472 KB = 9.39 GB
  00:20  4995428 KB = 4.76 GB
  00:21  4538896 KB = 4.33 GB
```

内存总量 **31.73 GB**；巡检期间可用内存在 4.3 ~ 9.4 GB 间波动（有其他进程在跑），做视频渲染时需按最低值预估。

### A6. 磁盘

```text
Get-Volume :
DriveLetter FileSystemLabel FileSystem SizeGB SizeRemainingGB
C                        NTFS       199.06   9.66
E           新加卷        NTFS       907.71   77.92

Get-CimInstance Win32_LogicalDisk :
C:  SizeGB 199.06  FreeGB 9.70
E:  SizeGB 907.71  FreeGB 77.92
```

| 盘符 | 总容量 | 剩余 | 备注 |
|---|---|---|---|
| C: | 199.06 GB | **9.66 ~ 9.70 GB（约 4.9%）** | 系统盘，空间紧张 |
| E: | 907.71 GB | **77.92 GB（约 8.6%）** | 项目盘 |
| D: | — | 508.81 GB 剩余（`Get-PSDrive`） | 非本次重点 |
| F: | — | 314.76 GB 剩余（`Get-PSDrive`） | 非本次重点 |

注意：`pip cache dir = c:\users\29485\appdata\local\pip\cache`、`TEMP/TMP = C:\Users\29485\AppData\Local\Temp` 都在 C 盘；npm 缓存（`E:\DevCaches\npm`）和 Playwright 浏览器（`E:\DevCaches\playwright`）已在 E 盘。

---

## B. 工具链版本（全部实测）

| 工具 | 版本 | 可执行文件绝对路径 | 备注 |
|---|---|---|---|
| python | Python 3.14.2 | `C:\Python314\python.exe` | PATH 中还有 `D:\AI\sd-webui-aki-v4.6.1\python\python.exe`（靠后） |
| python3 | 无版本输出（exit 0） | `C:\Users\29485\AppData\Local\Microsoft\WindowsApps\python3.exe`（0 字节 Store 别名） | **不是可用解释器** |
| py (launcher) | Python 3.14.2 | `C:\Windows\py.exe` | 见下方 `py -0p` |
| node | v24.15.0 (x64) | `E:\Apps\nodejs\node.exe` | |
| npm | 12.2.3 | `E:\Apps\nodejs\npm.cmd`（前缀 `C:\Users\29485\AppData\Roaming\npm`） | |
| pnpm | 11.21.0 | `E:\Apps\nodejs\pnpm.CMD` | |
| yarn | 不存在 | — | `where.exe yarn` → "Could not find files" |
| ffmpeg | N-113753-ga3f69cdec7-20240221 | `D:\ffmpeg-master-latest-win64-gpl\bin\ffmpeg.exe` | **在 PATH 中** |
| ffprobe | 同 ffmpeg 发行版 | `D:\ffmpeg-master-latest-win64-gpl\bin\ffprobe.exe` | 在 PATH 中 |
| ffplay | 同 ffmpeg 发行版 | `D:\ffmpeg-master-latest-win64-gpl\bin\ffplay.exe` | 在 PATH 中 |
| git | 2.50.0.windows.2 | `D:\Git\cmd\git.exe` | |
| yt-dlp | 2026.11.23 | `C:\Python314\Scripts\yt-dlp.exe` | |
| deno | 2.9.0 | `C:\Users\29485\AppData\Local\Microsoft\WinGet\Links\deno.exe` | |
| bun | 1.3.11 | `C:\Users\29485\AppData\Local\Microsoft\WinGet\Links\bun.exe` | |

原始证据片段：

```text
> python --version
Python 3.14.2
> where.exe python
C:\Python314\python.exe
D:\AI\sd-webui-aki-v4.6.1\python\python.exe
C:\Users\29485\AppData\Local\Microsoft\WindowsApps\python.exe

> python3 --version
（空输出，EXIT=0；该路径是 Microsoft Store 应用别名占位文件，Length=0）

> py -0p
-V:3.14 *        C:\Python314\python.exe
 -V:3.12          D:\Python\python.exe
 -V:3.11          E:\AII\whisperx-env\python\python.exe
 -V:3.10          C:\python\python.exe
 -V:Astral/CPython3.12.12 E:\uv-python\cpython-3.12.12-windows-x86_64-none\python.exe
 -V:Astral/CPython3.11.14 E:\uv-python\cpython-3.11.14-windows-x86_64-none\python.exe

> node --version
v24.15.0
> where.exe node
E:\Apps\nodejs\node.exe
> node -p "process.arch + ' ' + process.version"
x64 v24.15.0

> npm --version
12.2.3
> pnpm --version
11.21.0

> ffmpeg -version（首行）
ffmpeg version N-113753-ga3f69cdec7-20240221 Copyright (c) 2000-2024 the FFmpeg developers
> where.exe ffmpeg
D:\ffmpeg-master-latest-win64-gpl\bin\ffmpeg.exe

> git --version
git version 2.50.0.windows.2
> where.exe git
D:\Git\cmd\git.exe

> yt-dlp --version
2026.11.23
> deno --version
deno 2.9.0 (stable, release, x86_64-pc-windows-msvc)
> bun --version
1.3.11
```

补充事实：

- ffmpeg 已在 PATH，无需到 `E:\Apps`、`C:\ffmpeg` 兜底查找（`C:\ffmpeg\bin\ffmpeg.exe`、`E:\Apps\ffmpeg\bin\ffmpeg.exe` 确实不存在）。
- PATH 中存在重复段（`C:\Python314\...`、`E:\Apps\nodejs\` 等各出现两次），无功能影响。
- 全局 git 配置值得注意的项：

```text
http.sslverify=false
http.timeout=60
user.name=mhgd3250905
user.email=mhgd3250905@gmail.com
credential.https://github.com.helper=!'C:\Program Files\GitHub CLI\gh.exe' auth git-credential
core.autocrlf=false
```

`gh` 已登录账号 `mhgd3250905`（token scopes: gist, read:org, repo）。

---

## C. 关键 Python / Node 依赖

### C1. pip 与包清单

```text
> python -m pip --version
pip 25.3 from C:\Python314\Lib\site-packages\pip (python 3.14)

pip list 共 276 个包。
```

| 包 | 是否存在 | 版本 |
|---|---|---|
| edge-tts | ✅ | 7.3.1 |
| playwright | ✅ | 1.63.0 |
| Pillow | ✅ | 12.3.0 |
| numpy | ✅ | 2.4.2 |
| requests | ✅ | 2.32.5 |
| openai | ✅ | 2.24.0 |
| torch | ✅ | 2.11.0+cu128 |
| openai-whisper | ✅ | 20250625 |
| yt-dlp | ✅ | 2026.11.23 |
| pydub | ✅ | 0.25.1 |
| av (PyAV) | ✅ | 17.1.0 |
| onnxruntime | ✅ | 1.27.0 |
| gradio / fastapi / mutagen | ✅ | 6.17.3 / 0.135.1 / 1.48.1 |
| **moviepy** | ❌ 不存在 | — |
| **ffmpeg-python** | ❌ 不存在 | — |
| **imageio / imageio-ffmpeg** | ❌ 不存在 | — |
| **srt** | ❌ 不存在 | — |
| whisper（模块名） | ❌ 不存在 | 安装的是 openai-whisper，模块名为 `whisper`；pip 包名匹配显示 ABSENT 是按包名匹配的结果，实际 `import whisper` 未单独验证——**未验证** |

### C2. edge-tts 可执行命令（结论：CLI 命令缺失，但模块可用）

```text
> where.exe edge-tts
INFO: Could not find files for the given pattern(s).   (exit 1)

> edge-tts --version
cmd : 'edge-tts' 不是内部或外部命令，也不是可运行的程序或批处理文件。

> Get-ChildItem C:\Python314\Scripts -Filter "edge*"
（无任何 edge* 文件）

> python -m edge_tts --version
edge-tts 7.3.1

> python -m edge_tts --list-voices
（≤45s 内成功返回 317 行，首行表头 + 各语言音色，如 zh-TW-YunJheNeural 等）
```

- **`edge-tts` 命令不在 PATH，也不存在于 Scripts 目录**（pip 安装时未生成 console script）。
- 但 `python -m edge_tts` 完全可用：版本 7.3.1，`--list-voices` 实际拉到微软音色列表（317 行），**说明 edge-tts 依赖的服务端可达**。
- 结论：后续脚本/流程请统一用 `python -m edge_tts ...`，不要写 `edge-tts ...`。

### C3. Playwright（结论：Python 侧可用且已实测能启动浏览器；Node 侧无全局包）

Python 侧：

```text
> python -m playwright --version
Version 1.63.0
> C:\Python314\Scripts\playwright.exe 存在（108350 字节）
> python -c "import playwright" → playwright ok
```

浏览器缓存目录：

```text
默认目录 C:\Users\29485\AppData\Local\ms-playwright 存在，但内容只有：
  b\            （2 个 browser@<hash> 指针文件，是 codex-mcp 的会话标记，不是浏览器本体）
  daemon\
  cli-update-check.json
→ 默认目录里没有任何 chromium-xxxx 浏览器

环境变量 PLAYWRIGHT_BROWSERS_PATH = E:\DevCaches\playwright
E:\DevCaches\playwright 实际内容：
  chromium-1140                  87 files, 370.2 MB
  chromium-1243                 311 files, 431.9 MB
  chromium-1254                 308 files, 450.5 MB
  chromium_headless_shell-1243  293 files, 270.1 MB
  chromium_headless_shell-1254  290 files, 285.8 MB
  ffmpeg-1010 / ffmpeg-1011 / ffmpeg-1013（各约 3.4~3.8 MB）
  winldd-1007
```

```text
> python -m playwright install --dry-run
Chrome for Testing 153.0.8010.12 (playwright chromium v1243)
  Install location:    E:\DevCaches\playwright\chromium-1243
...
→ Python playwright 1.63.0 需要的 chromium-1243 **已存在**。
```

实测启动（最强证据）：

```text
> python - <<script
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    print("LAUNCH_OK chromium", b.version, ...)
输出：
LAUNCH_OK chromium 153.0.8010.12 title-len 50
```

Node 侧：

```text
> npm ls -g --depth=0
（全局仅 19 个包：@deepseek-ai/dsh、@openai/codex、opencode-ai、wrangler、npm 等）
→ 全局 node_modules 中 **没有** playwright / @playwright/test

> E:\DevCaches\npm\_npx\9833c18b2d85bc59\node_modules\playwright-core
存在，版本 1.66.0-alpha-2026-11-18
（这是 codex MCP 通过 npx 拉起的 playwright-core，浏览器用 channel=chrome 调系统 Chrome）
```

`E:\Apps` 下搜索 `*playwright*`（深度 3）：**无匹配**。

### C4. Chromium / Chrome / Edge 可执行文件

| 浏览器 | 版本 | 路径 |
|---|---|---|
| Microsoft Edge | 158.0.4370.61 | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| Google Chrome | 158.0.8127.108 | `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| Playwright 自带 Chromium | 153.0.8010.12 | `E:\DevCaches\playwright\chromium-1243\chrome-win64\chrome.exe` |
| Playwright headless shell | — | `E:\DevCaches\playwright\chromium_headless_shell-1243\chrome-headless-shell-win64\chrome-headless-shell.exe` |

`C:\Program Files\Microsoft\Edge\Application\msedge.exe` 不存在（Edge 在 Program Files (x86) 下，与常见布局一致）；`where.exe chrome` / `where.exe msedge` 均无结果（两者都不在 PATH，需用绝对路径调用）。

---

## D. 网络可达性（逐项实测）

| # | 测试 | 命令 | 结果 | 耗时 | 说明 |
|---|---|---|---|---|---|
| D1 | 目标仓库（题面写法） | `git ls-remote https://github.com/uuugk2/3D-Pose-Hub` | ❌ exit 128，`remote: Repository not found` | 1716 ms | 同上加 `.git` 亦 exit 128，1358 ms |
| D2 | 网络对照（git 协议） | `git ls-remote https://github.com/octocat/Hello-World` | ✅ exit 0，返回 HEAD/refs | 2761 ms | 证明 git over HTTPS 本身通 |
| D3 | HTTPS github.com | `Invoke-WebRequest -Method Head https://github.com -TimeoutSec 20` | ✅ StatusCode 200 | 1631 ms | |
| D4 | GitHub API 对照 | `api.github.com/users/octocat` | ✅ 200 | — | |
| D5 | 题面账号/仓库 | `api.github.com/users/uuugk2`、`api.github.com/repos/uuugk2/3D-Pose-Hub`、`gh api ...`（已登录 token） | ❌ 全部 404 | — | 三种方式都 404 |
| D6 | **实际仓库（发现）** | `git ls-remote https://github.com/mhgd3250905/3D-Pose-Hub` | ✅ exit 0，HEAD=`96263447...`，main | 1633 ms | 见下方说明 |
| D7 | edge-tts 服务端点 TCP | `Test-NetConnection speech.platform.bing.com -Port 443` | ✅ `TcpTestSucceeded: True` | 5464 ms | RemoteAddress 150.171.28.10；PingSucceeded False（ICMP 被墙，不影响 TCP） |
| D8 | edge-tts 服务端点 HTTPS | `Invoke-WebRequest -Method Head https://speech.platform.bing.com` | ⚠️ HTTP 400 错误 | 833 ms | 裸 HEAD 被端点拒绝属正常；功能性验证见 D9 |
| D9 | edge-tts 功能性连通 | `python -m edge_tts --list-voices` | ✅ 成功返回 317 行音色 | ≤45 s | 真实调用微软语音列表接口，**服务可用** |
| D10 | npm registry | `npm ping` | ✅ `PONG 1771ms` | 2307 ms | registry 配置为 `https://registry.npmjs.org/` |
| D11 | npmmirror | `Invoke-WebRequest -Method Head https://registry.npmmirror.com` | ✅ 200 | 170 ms | 镜像比官方源快 |
| D12 | npmjs HEAD | `Invoke-WebRequest -Method Head https://registry.npmjs.org` | ✅ 200 | 1489 ms | |

**重要更正（D1/D5/D6）**：题面给的 `uuugk2/3D-Pose-Hub` 不存在——GitHub 上该用户名返回 404（对照组 octocat 200，证明网络正常）。但同一仓库实际存在：

```text
> gh api "search/repositories?q=3D-Pose-Hub" --jq ".items[].full_name"
mhgd3250905/3D-Pose-Hub
eddiedevin59-eddie/VisionStudio-7

> gh repo view mhgd3250905/3D-Pose-Hub --json ...
{"name":"3D-Pose-Hub","nameWithOwner":"mhgd3250905/3D-Pose-Hub",
 "isPrivate":false,"visibility":"PUBLIC","defaultBranchRef":{"name":"main"},
 "diskUsage":1494153,"pushedAt":"2026-12-07T15:57:31Z"}
```

即：仓库是 **公开** 的 `mhgd3250905/3D-Pose-Hub`，默认分支 `main`，约 1.42 GB（1494153 KB），最后推送 2026-12-07 15:57 UTC，分支/tag/PR 极多（`git ls-remote` 返回数百条 ref）。克隆时请用这个 URL。

代理情况：

```text
环境变量：
HTTP_PROXY = <unset>    HTTPS_PROXY = <unset>   ALL_PROXY = <unset>   NO_PROXY = <unset>
http_proxy = <unset>    https_proxy = <unset>   all_proxy = <unset>   no_proxy = <unset>

Windows 系统代理（HKCU\...\Internet Settings）：
ProxyEnable   : 1
ProxyServer   : 127.0.0.1:10808      ← v2rayN 类本地代理，处于开启状态
AutoConfigURL : （空）

npm config get proxy / https-proxy  → 均为 null
git config 无 http.proxy（但有 http.sslverify=false）
```

- **没有代理环境变量**；系统级 WinINET 代理开着（127.0.0.1:10808）。
- PowerShell/.NET 的 `Invoke-WebRequest` 会走系统代理；`git` 与 `npm` 不读 WinINET 代理（各自未配代理），实测都通。

---

## E. 工作目录现状

### E1. 关键事实

- 目录 `E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker` 存在（CreationTime 2026-12-07 23:21:58）。
- **本次调研开始（00:16）时目录完全为空**：

```text
> Get-ChildItem <root> -Force
（无任何条目）
> Get-ChildItem <root> -Recurse -File -Force
total files=0  totalMB=0
```

- **00:18:57 起**该目录被**并发会话**写入了一个 DSH 插件加载探针 `plugins\zz-hello-test\`（不是本项目资产；父目录 `E:\AII-DeepSeek-Harness\zz-hello-test\status.json` 也是同一实验的产物）。因此下表是"当前（00:22）"状态。

### E2. 两层目录树（当前，含大小）

```text
E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\
├── plugins\                                  [DIR]  8 个文件，共 0.01 MB
│   └── zz-hello-test\
│       ├── client.js                          1.0 KB
│       ├── cordis.patch.yml                   0.1 KB
│       ├── icon.svg                           0.2 KB
│       ├── index.js                           1.9 KB
│       ├── package.json                       0.7 KB
│       ├── docs\DETAIL.md                     1.3 KB
│       └── locale\{en.json, zh.json}          0.2 KB each
└── docs\_research\                            [DIR]  本次调研新建（仅本报告）
    └── env.md
```

- 顶层文件：**0 个**（顶层只有目录）。
- 顶层目录：`plugins\`（并发会话产生）、`docs\`（本次为写报告而新建）。

### E3. docs/ 与 .md 计划文档

- 调研前 `Test-Path docs` = **False**，即**原本没有 docs/ 目录**；`docs\_research\` 由本次调研创建。
- 全目录 `.md` 文件只有 1 个：`plugins\zz-hello-test\docs\DETAIL.md`（1.3 KB，20 行）。
  - 前 20 行摘要：这是一个 **DSH 插件最小加载探针**（`# zz-hello-test`）。Host 半边 `index.js` 在插件激活时用 `node:child_process` 执行一次 `ffmpeg -version`，把首行/退出码/起止时间/profile 写入 `$DSH_HOME/zz-hello-test/status.json`；Client 半边 `client.js` 通过 `conversation.composer.dock` 槽位在输入框下方渲染一行 `zz-hello-test loaded · host ran ffmpeg -version once`。用途是验证插件加载机制，不提供业务功能；若 ffmpeg 不在 PATH 会把失败原因写进 status.json。
  - 结论：**不是项目计划文档**，与本项目业务无关。

### E4. git 仓库

```text
> Test-Path <root>\.git
False

> git rev-parse --is-inside-work-tree
fatal: not a git repository (or any of the parent directories): .git

> git status --short
fatal: not a git repository (or any of the parent directories): .git   （无法统计行数）

> git log --oneline -3
fatal: not a git repository (or any of the parent directories): .git
```

- **没有 git 仓库**，未初始化；`git status --short` 与 `git log` 均失败，无提交历史。
- 上级目录 `E:\AII-DeepSeek-Harness\` 本身也不是仓库（顶层只有本目录、`zz-hello-test`、`启动 DeepSeek Harness.bat`）。

---

## F. 结论清单：可用 / 不可用 / 未验证 / 风险

### F1. 直接可用（均已实测）

- GPU：RTX 4080 Laptop 12 GB，驱动 610.74，`nvidia-smi` 可用；Python 侧有 `torch 2.11.0+cu128`。
- 视频工具链：ffmpeg / ffprobe（PATH 内，含 libx264/x265/svt-av1/libass 等）、yt-dlp 2026.11.23。
- Python：3.14.2 + 276 个包（edge-tts、playwright、Pillow、numpy、requests、openai、openai-whisper）。
- Node：v24.15.0 + npm 12.2.3 + pnpm 11.21.0；另有 deno 2.9.0、bun 1.3.11。
- git 2.50.0（且 `gh` 已登录 mhgd3250905）。
- Playwright：Python 1.63.0 + 浏览器在 `E:\DevCaches\playwright`，**实测 headless Chromium 可启动**（153.0.8010.12）。
- 浏览器：系统 Edge 158 / Chrome 158 均在。
- 网络：github.com（200）、git over HTTPS（对照仓库成功）、npm 官方源与 npmmirror（200）、微软语音端点（TCP ✅ + edge-tts 实际拉取音色成功）。

### F2. 不可用 / 不存在（明确结论）

| 项 | 结论 |
|---|---|
| `edge-tts` 命令 | **不存在**（不在 PATH、Scripts 无 edge*）；改用 `python -m edge_tts` |
| `python3` | 仅 Microsoft Store 别名占位（0 字节，无版本输出）；真实解释器用 `python` / `py` |
| moviepy / ffmpeg-python / imageio / imageio-ffmpeg / srt | **未安装** |
| Node 全局 playwright / @playwright/test | **未安装**（只有 npx 缓存里的 playwright-core） |
| WSL 的 Linux 发行版 | **不存在**，只有 Stopped 状态的 `docker-desktop` |
| PowerShell 7 (pwsh) | **未安装**，命令实际由 Windows PowerShell 5.1 执行 |
| `uuugk2/3D-Pose-Hub` | **不存在**（账号 404）；实际仓库为 `mhgd3250905/3D-Pose-Hub` |
| 工作目录 git 仓库 / 项目代码 / 计划文档 | **均不存在**（目录初始为空，只有并发会话放入的插件探针） |

### F3. 未验证（本次刻意未做）

- edge-tts **实际语音合成**：只测了 `--version` 与 `--list-voices`（会写音频文件且耗时，按"只调研"要求未跑合成）。
- `import whisper` 单独导入验证：pip 按包名匹配显示 `whisper` 缺失，但 `openai-whisper 20250625` 已装（模块名应为 `whisper`），未实际 import。
- `npm install` / `pnpm install` / 仓库 `git clone`：涉及大量磁盘写入，未执行。
- WSL 内 Linux 工具链、GPU 上实际 CUDA 推理、浏览器 headed 模式启动（只测了 headless）。
- 局域网/外网其他端点（只测了题面指定项）。

### F4. 风险提示

1. **C 盘仅剩 9.66~9.70 GB（约 4.9%）**，且 `pip cache` 与 `%TEMP%` 都在 C 盘；大依赖安装/临时文件有写满风险。E 盘剩 77.92 GB，建议新项目把 `venv`、`node_modules`、渲染输出、模型缓存都放 E 盘。
2. 内存总线 31.73 GB，巡检时可用仅 4.3~9.4 GB 波动；重度视频渲染需留意并发占用。
3. 全局 `git config http.sslverify=false`（安全上值得注意，但本次按要求未改动）。
4. 系统代理 `127.0.0.1:10808` 开启但没有代理环境变量：不同工具走/不走代理行为不一致（Invoke-WebRequest 走系统代理，git/npm 不走），排查网络问题时先确认这一点。
5. 工作目录被其他并发会话写入，本报告 E 节对"初始为空"与"当前有 plugins/"分别做了时间标注；后续若继续在该目录工作，需先与并发的插件探针实验隔离。
