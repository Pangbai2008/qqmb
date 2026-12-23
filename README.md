# QQ 音乐后端（Backend-dome）

## 一、技术栈

| 包名 | 作用 |
|------|------|
| express | Web 框架 |
| prisma + pg | ORM + PostgreSQL 驱动 |
| typescript + tsx | 开发语言 + 运行器 |
| zod | 参数校验 |
| jsonwebtoken | JWT 认证 |
| bcryptjs | 密码加密 |
| dotenv | 环境变量 |
| cors | 跨域 |
| helmet | 安全头 |
| morgan | 请求日志 |
| express-rate-limit | 限流 |

---

## 二、数据库

使用 Docker 启动 PostgreSQL：

```bash
docker run --name taskflow-pg \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=taskflow \
  -p 5432:5432 \
  -d postgres:18-alpine
```

对应 `.env`：

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/taskflow?schema=public"
PORT=3000
JWT_SECRET="qq-music-dome-super-secret-key-32chars-minimum-please"
JWT_EXPIRES_IN="7d"

# 可选：覆盖 npm run seed 的默认管理员信息
# ADMIN_USERNAME=admin
# ADMIN_EMAIL=admin@qq-music.local
# ADMIN_PASSWORD=admin123456
```

---

## 三、数据模型

```
User (用户表)
├── id, username(unique), email(unique), password, avatar?, role(USER|ADMIN), createdAt
│
Music (音乐表)
├── id, title, artist, url, cover?, userId(外键→User, CASCADE), createdAt
└── 一个音乐可以有多个标签 ←→ 一个标签可以有多首音乐（多对多，中间表 MusicTag）
│
Like (喜欢表)
├── id, userId(外键→User, CASCADE), musicId(外键→Music, CASCADE), createdAt
└── @@unique([userId, musicId])，同一用户不能重复喜欢同一首歌
│
Tag (标签表)
├── id, name(unique)
└── 和 Music 通过中间表 MusicTag 关联（CASCADE）
│
Follow (关注表)
├── id, followerId(外键→User, CASCADE), followingId(外键→User, CASCADE), createdAt
└── @@unique([followerId, followingId])，同一用户不能重复关注同一人；两个关系字段分别映射「我关注的人」和「我的粉丝」
```

---

## 四、项目结构

```
Backend-dome/
├── .env
├── .gitignore
├── package.json
├── tsconfig.json
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                         # 初始化管理员账号（可重复执行）
└── src/
    ├── index.ts                          # 入口：校验 env → 连接 Prisma → 启动
    ├── app.ts                            # Express 配置 + 路由挂载 + 404 + 统一错误
    ├── lib/
    │   ├── prisma.ts                     # PrismaClient 单例
    │   └── prisma-selects.ts             # 常用 select / include 片段常量
    ├── utils/
    │   ├── error.ts                      # AppError + catchAsync + errorHandler
    │   ├── jwt.ts                        # signToken + verifyToken + JwtPayload
    │   ├── password.ts                   # hashPassword + comparePassword
    │   ├── permission.ts                 # assertOwnerOrAdmin
    │   ├── env.ts                        # validateEnv 启动自检
    │   └── response.ts                   # ok + created 统一响应
    ├── types/
    │   └── express.d.ts                  # Request.user 类型扩展
    ├── middlewares/
    │   └── auth.middleware.ts            # authenticate + requireAdmin（路由守卫）
    └── modules/
        ├── auth/    (schema / service / controller / routes)
        ├── user/    (同上)
        ├── music/   (同上)
        ├── like/    (同上)
        ├── tag/     (同上)
        └── follow/  (同上)
```

每个模块内部按 `schema → service → controller → routes` 四层，各自独立封装。

---

## 五、API 接口总览

### 通用约定

- 成功响应：`{ "data": ... }`，带提示时为 `{ "data": ..., "message": "..." }`
- 错误响应：`{ "error": "错误信息" }`，参数校验失败时附加 `details: [{ path, message }]`
- 状态码：200 成功、201 创建成功、400 参数错误、401 未登录、403 无权限、404 不存在、409 冲突、429 请求过于频繁
- 列表接口暂不分页，一次返回全部数据

### 系统

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | /health | 健康检查，返回 `{ "status": "ok" }` | 公开 |

### 认证 /api/auth

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | /register | 注册（用户名+邮箱+密码） | 公开 |
| POST | /login | 登录（用户名或邮箱+密码） | 公开，限流 10次/10分钟 |
| GET | /me | 获取当前用户信息 | 需登录 |

### 用户 /api/users

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | / | 用户列表 | 管理员 |
| GET | /me | 获取当前用户 | 需登录 |
| GET | /:id | 获取用户（普通用户只能查自己，管理员可查任意） | 需登录 |
| PATCH | /:id | 修改资料 | 本人或管理员 |
| PATCH | /:id/role | 修改角色 | 管理员 |
| DELETE | /batch | 批量删除用户（body: { ids: string[] }，最多 100 个） | 管理员 |
| DELETE | /:id | 删除用户 | 管理员 |
| PATCH | /:id/password | 修改密码 | 本人或管理员 |

> 修改自己的密码需要提供 `currentPassword`；管理员重置他人密码无需旧密码。

### 音乐 /api/musics

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | / | 音乐列表（?tagId=&userId=，userId 仅管理员可用） | 公开 |
| GET | /my | 我上传的音乐列表 | 需登录 |
| GET | /:id | 音乐详情 | 公开 |
| POST | / | 创建音乐 | 需登录 |
| PATCH | /:id | 修改音乐 | 本人或管理员 |
| DELETE | /batch | 批量删除音乐（body: { ids: string[] }，最多 100 个） | 管理员 |
| DELETE | /:id | 删除音乐 | 本人或管理员 |

> `cover` 与用户 `avatar` 都只保存外部图片 URL，本项目不提供文件上传接口。
> 创建时 `tagIds` 可选（最多 10 个）；`PATCH` 传 `tagIds: []` 表示清空全部标签。

### 喜欢 /api/likes

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | / | 我的喜欢列表 | 需登录 |
| GET | /all | 全站喜欢列表（?q= 按音乐名/艺术家/用户名搜索） | 管理员 |
| POST | /toggle | 切换喜欢（body: { musicId }） | 需登录 |
| GET | /check/:musicId | 是否喜欢某音乐 | 需登录 |

### 标签 /api/tags

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | / | 标签列表（含关联音乐ID） | 公开 |
| GET | /:id | 标签详情（含关联音乐） | 公开 |
| POST | / | 创建标签 | 需登录 |
| PATCH | /:id | 修改标签 | 管理员 |
| DELETE | /:id | 删除标签 | 管理员 |

### 关注 /api/follows

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | /toggle | 关注/取消关注（body: { userId }，不能关注自己） | 需登录 |
| GET | /followers | 我的粉丝列表 | 需登录 |
| GET | /following | 我关注的人列表 | 需登录 |
| GET | /check/:userId | 是否已关注某用户 | 需登录 |

> 用户信息中通过 `_count: { followers, following }` 返回粉丝数与关注数。

---

## 六、启动步骤

```powershell
# 1. 启动 PostgreSQL（如果还没启动）
docker start taskflow-pg

# 2. 安装依赖
npm install

# 3. 生成 Prisma Client + 推送表结构到数据库
npx prisma generate
npx prisma db push

# 4. 初始化管理员账号（默认 admin / admin123456，可重复执行）
npm run seed

# 5. 开发模式启动
npm run dev
```

成功标志：
```
✅ 环境变量校验通过
✅ 数据库连接成功
🚀 Server running at http://localhost:3000
```

> `npm run seed` 支持 `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` 覆盖默认值；重复执行会把该账号提升为 ADMIN 并重置密码。

---

## 七、HTTP 测试

在服务器跑起来后，按顺序在 Windows PowerShell 5 里执行。

> PowerShell 5 调用 `curl.exe` 时会把 JSON 里的双引号吞掉（`-d '{"k":"v"}'` 实际收到 `{k:v}`，接口返回 400），所以下面统一用原生 `Invoke-RestMethod`，可整段复制执行。

```powershell
$BASE = 'http://localhost:3000'

# === 0. 健康检查 ===
Invoke-RestMethod "$BASE/health"

# === 1. 注册（已注册过会返回 409，可跳过）===
Invoke-RestMethod -Uri "$BASE/api/auth/register" -Method Post -ContentType 'application/json' `
  -Body (@{ username = 'alice'; email = 'alice@test.com'; password = '123456' } | ConvertTo-Json)

# === 2. 登录管理员（用户/标签管理需要管理员权限）===
$ADMIN = (Invoke-RestMethod -Uri "$BASE/api/auth/login" -Method Post -ContentType 'application/json' `
  -Body (@{ identifier = 'admin'; password = 'admin123456' } | ConvertTo-Json)).data.token

# === 3. 登录普通用户 ===
$TOKEN = (Invoke-RestMethod -Uri "$BASE/api/auth/login" -Method Post -ContentType 'application/json' `
  -Body (@{ identifier = 'alice'; password = '123456' } | ConvertTo-Json)).data.token

$ADMIN_AUTH = @{ Authorization = "Bearer $ADMIN" }
$USER_AUTH = @{ Authorization = "Bearer $TOKEN" }

# === 4. 创建标签（普通用户也能建）===
$TAG = (Invoke-RestMethod -Uri "$BASE/api/tags" -Method Post -Headers $USER_AUTH -ContentType 'application/json' `
  -Body (@{ name = '流行' } | ConvertTo-Json)).data.id

# === 5. 创建音乐（带标签）===
$MUSIC = (Invoke-RestMethod -Uri "$BASE/api/musics" -Method Post -Headers $USER_AUTH -ContentType 'application/json' `
  -Body (@{ title = '晴天'; artist = '周杰伦'; url = 'https://example.com/qing.mp3'; tagIds = @($TAG) } | ConvertTo-Json)).data.id

# === 6. 音乐列表 ===
Invoke-RestMethod "$BASE/api/musics"

# === 7. 喜欢音乐 ===
Invoke-RestMethod -Uri "$BASE/api/likes/toggle" -Method Post -Headers $USER_AUTH -ContentType 'application/json' `
  -Body (@{ musicId = $MUSIC } | ConvertTo-Json)

# === 8. 我的喜欢 ===
Invoke-RestMethod -Uri "$BASE/api/likes" -Headers $USER_AUTH

# === 9. 清空音乐的全部标签 ===
Invoke-RestMethod -Uri "$BASE/api/musics/$MUSIC" -Method Patch -Headers $USER_AUTH -ContentType 'application/json' `
  -Body (@{ tagIds = @() } | ConvertTo-Json)

# === 10. 我的音乐 ===
Invoke-RestMethod -Uri "$BASE/api/musics/my" -Headers $USER_AUTH

# === 错误场景 ===
function Get-Status([scriptblock]$block) {
  try { & $block | Out-Null; 200 } catch { [int]$_.Exception.Response.StatusCode }
}

# 未登录：401
Get-Status { Invoke-RestMethod -Uri "$BASE/api/musics" -Method Post -ContentType 'application/json' -Body (@{ title = 'x' } | ConvertTo-Json) }

# 参数校验失败：400（响应带 details）
Get-Status { Invoke-RestMethod -Uri "$BASE/api/auth/register" -Method Post -ContentType 'application/json' `
  -Body (@{ username = 'ab'; email = 'notemail'; password = '12' } | ConvertTo-Json) }

# 无权限：403（普通用户查他人资料）
Get-Status { Invoke-RestMethod -Uri "$BASE/api/users/admin" -Headers $USER_AUTH }

# 404：接口不存在
Get-Status { Invoke-RestMethod "$BASE/api/nonexist" }
```

---

## 八、权限说明

- **USER**：可注册、登录、创建标签、增删改查自己上传的音乐、喜欢音乐、关注/取关其他用户、查看自己的粉丝与关注列表、读公开接口
- **ADMIN**：在 USER 基础上，可管理用户（改角色/删除）、修改/删除标签、操作任意用户的音乐与资料
- 管理员通过 `npm run seed` 初始化（默认 admin / admin123456），其余注册用户默认 USER，管理员可通过 `PATCH /api/users/:id/role` 调整角色
