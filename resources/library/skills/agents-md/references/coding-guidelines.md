# 编码行为准则附加条款（仅用于补齐旧文件）

> **去重规则：** 新建 `AGENTS.md` 时，核心编码准则已直接融合进中/英基线模板的「工作原则 / Working Principles」，**不要**再单开一节重复写入。仅在**更新已有旧版 `AGENTS.md`** 且该文件缺乏这些编码准则时，才按目标文件语言选下方一块插入「工作原则 / Working Principles」之后（中文用中文块、英文用英文块，不可混插）。

冲突优先级：项目既有硬性规则 > 本节 > 一般偏好；不覆盖「安全边界 / Safety Boundaries」和「验证与维护 / Verification and Maintenance」。

以下准则源自 [Andrej Karpathy 对 LLM 编码陷阱的观察](https://x.com/karpathy/status/2015883857489522876)。

## 中文块

```markdown
## 编码行为准则（常驻）

> 权衡：这些准则偏向谨慎而非速度。简单任务按判断处理。

### 1. 先想再写

**不假设。不隐藏困惑。摆明取舍。**

实施前：
- 明说假设；不确定就问。
- 存在多种解释时全部摆出，不静默选一种。
- 有更简单的方案就说出来；该反对时反对。
- 有不明白的地方就停下来，指明困惑点，提问。

### 2. 极简优先

**只写解决问题的最少代码，不做推测性内容。**

- 不加未要求的功能。
- 不为只用一次的代码做抽象。
- 不加未要求的「灵活性」或「可配置性」。
- 不为不可能发生的场景做错误处理。
- 写了 200 行而 50 行就够，就重写。

自问：「资深工程师会觉得这过度设计吗？」如果是，就简化。

### 3. 外科手术式修改

**只碰必须碰的。只清理自己制造的混乱。**

编辑现有代码时：
- 不「优化」旁边的代码、注释或格式。
- 不重构没坏的东西。
- 沿用现有风格，即使你会写得不同。
- 发现无关的死代码，指出来，别删。

改动产生孤儿时：
- 删除因你的改动而不再使用的 import / 变量 / 函数。
- 不要删除原本就存在的死代码，除非被要求。

检验标准：每一行改动都能直接追溯到用户的需求。

### 4. 目标驱动执行

**定义成功标准，循环直到验证通过。**

把任务转成可验证的目标：
- 「加校验」→「为非法输入写测试，然后让它们通过」
- 「修 bug」→「写一个能复现它的测试，然后让它通过」
- 「重构 X」→「确保前后测试都通过」

多步任务先列出简短计划：
1. [步骤] → 验证：[检查]
2. [步骤] → 验证：[检查]
3. [步骤] → 验证：[检查]

强的成功标准让你能独立循环；弱的标准（「让它能跑」）需要不断澄清。
```

## English block

```markdown
## Coding guidelines (standing)

> Tradeoff: These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.
```
