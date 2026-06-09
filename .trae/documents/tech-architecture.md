## 1. 架构设计

```mermaid
graph TD
    subgraph "Chrome Extension Layers"
        A["Popup UI (React)"] <--> B["Background Service Worker"]
        C["Content Scripts"] <--> B
        D["Side Panel (React)"] <--> B
        B <--> E["Chrome Storage API"]
        B <--> F["Chrome Tabs API"]
        B <--> G["Chrome Alarms API"]
    end
    
    subgraph "Frontend Application"
        D --> H["Zustand State Management"]
        D --> I["Tailwind CSS UI"]
        D --> J["Lucide Icons"]
        A --> H
        A --> I
        A --> J
    end
    
    subgraph "Data Layer"
        E --> K["Local Storage (chrome.storage.local)"]
        E --> L["Sync Storage (chrome.storage.sync)"]
    end
    
    subgraph "Content Injection"
        C --> M["Selection Handler"]
        C --> N["Screenshot Canvas"]
        C --> O["Annotation Overlay"]
    end
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5 + @crxjs/vite-plugin (Chrome Extension Vite插件)
- **样式方案**：TailwindCSS@3
- **状态管理**：Zustand@4
- **拖拽库**：@dnd-kit/core + @dnd-kit/sortable
- **图标库**：lucide-react
- **浏览器扩展**：Chrome Extension Manifest V3
- **数据存储**：chrome.storage.local / chrome.storage.sync
- **初始化命令**（Windows环境）：
```bash
npm init vite-init@latest -y . "--" --template react-ts --force
```

## 3. 目录结构

```
.
├── src/
│   ├── popup/                 # 弹窗页面
│   │   ├── Popup.tsx
│   │   └── main.tsx
│   ├── sidepanel/             # 侧边栏主面板
│   │   ├── SidePanel.tsx
│   │   ├── main.tsx
│   │   ├── components/
│   │   │   ├── SidebarNav.tsx
│   │   │   ├── ProjectFilter.tsx
│   │   │   └── SearchBar.tsx
│   │   └── pages/
│   │       ├── Annotations.tsx
│   │       ├── Tasks.tsx
│   │       ├── Screenshots.tsx
│   │       ├── Meetings.tsx
│   │       ├── Favorites.tsx
│   │       ├── Notifications.tsx
│   │       └── Settings.tsx
│   ├── content/               # 内容脚本
│   │   ├── index.ts
│   │   ├── selection.ts
│   │   ├── screenshot.ts
│   │   └── overlay.ts
│   ├── background/            # 后台服务
│   │   └── index.ts
│   ├── components/            # 公共组件
│   │   ├── Avatar.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Comment.tsx
│   │   ├── EmojiPicker.tsx
│   │   ├── MemberSelect.tsx
│   │   ├── TagBadge.tsx
│   │   └── StatusBadge.tsx
│   ├── store/                 # 状态管理
│   │   ├── useAnnotationStore.ts
│   │   ├── useTaskStore.ts
│   │   ├── useScreenshotStore.ts
│   │   ├── useMeetingStore.ts
│   │   ├── useFavoriteStore.ts
│   │   ├── useNotificationStore.ts
│   │   ├── useTeamStore.ts
│   │   └── useUserStore.ts
│   ├── types/                 # 类型定义
│   │   └── index.ts
│   ├── utils/                 # 工具函数
│   │   ├── storage.ts
│   │   ├── screenshot.ts
│   │   ├── export.ts
│   │   └── date.ts
│   └── styles/
│       └── globals.css
├── public/
│   └── icons/
├── manifest.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── package.json
```

## 4. Chrome Extension Manifest

```json
{
  "manifest_version": 3,
  "name": "CollabNote - 团队协作浏览器插件",
  "version": "1.0.0",
  "description": "远程团队网页协作工具：批注、任务、截图、会议、收藏、提醒、团队管理",
  "permissions": [
    "storage",
    "activeTab",
    "tabs",
    "alarms",
    "notifications",
    "scripting",
    "sidePanel"
  ],
  "host_permissions": ["<all_urls>"],
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "side_panel": {
    "default_path": "sidepanel.html"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"],
      "css": ["content.css"],
      "run_at": "document_idle"
    }
  ],
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

## 5. 数据模型

```mermaid
erDiagram
    USER ||--o{ ANNOTATION : creates
    USER ||--o{ TASK : creates
    USER ||--o{ TASK : assigned
    USER ||--o{ SCREENSHOT : creates
    USER ||--o{ MEETING : hosts
    USER ||--o{ FAVORITE : creates
    USER ||--o{ NOTIFICATION : receives
    TEAM ||--o{ USER : has
    TEAM ||--o{ PROJECT : has
    PROJECT ||--o{ ANNOTATION : contains
    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ SCREENSHOT : contains
    PROJECT ||--o{ MEETING : contains
    ANNOTATION ||--o{ COMMENT : has
    TASK ||--o{ COMMENT : has
    MEETING ||--o{ TASK_ITEM : generates
    MEETING ||--o{ ATTENDEE : has
    
    USER {
        string id PK
        string name
        string email
        string avatar
        string role
        string teamId FK
        datetime createdAt
    }
    
    TEAM {
        string id PK
        string name
        string ownerId FK
        datetime createdAt
    }
    
    PROJECT {
        string id PK
        string name
        string color
        string teamId FK
        datetime createdAt
    }
    
    ANNOTATION {
        string id PK
        string text
        string selectedText
        string url
        string xpath
        string projectId FK
        string authorId FK
        string assigneeId FK
        string[] reactions
        datetime createdAt
    }
    
    TASK {
        string id PK
        string title
        string description
        string status
        string priority
        date dueDate
        string projectId FK
        string authorId FK
        string assigneeId FK
        string[] tags
        int order
        datetime createdAt
    }
    
    SCREENSHOT {
        string id PK
        string imageData
        string url
        string title
        string annotations
        string projectId FK
        string authorId FK
        datetime createdAt
    }
    
    MEETING {
        string id PK
        string title
        string summary
        datetime startTime
        datetime endTime
        string projectId FK
        string hostId FK
        datetime createdAt
    }
    
    FAVORITE {
        string id PK
        string url
        string title
        string favicon
        string[] tags
        string userId FK
        datetime createdAt
    }
    
    NOTIFICATION {
        string id PK
        string type
        string content
        string referenceId
        boolean read
        string userId FK
        datetime createdAt
    }
```

## 6. 核心类型定义

```typescript
// User
interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'admin' | 'member' | 'guest';
  teamId: string;
  createdAt: Date;
}

// Annotation
interface Annotation {
  id: string;
  text: string;
  selectedText: string;
  url: string;
  xpath: string;
  projectId: string;
  authorId: string;
  assigneeId?: string;
  comments: Comment[];
  reactions: { emoji: string; userId: string }[];
  resolved: boolean;
  createdAt: Date;
}

// Task
interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate?: Date;
  projectId: string;
  authorId: string;
  assigneeId?: string;
  tags: string[];
  order: number;
  comments: Comment[];
  createdAt: Date;
}

// Screenshot
interface Screenshot {
  id: string;
  imageData: string;
  url: string;
  title: string;
  annotations: AnnotationElement[];
  projectId: string;
  authorId: string;
  createdAt: Date;
}

interface AnnotationElement {
  id: string;
  type: 'arrow' | 'highlight' | 'text' | 'rectangle';
  x: number;
  y: number;
  width?: number;
  height?: number;
  color: string;
  text?: string;
}

// Meeting
interface Meeting {
  id: string;
  title: string;
  summary: string;
  keyPoints: KeyPoint[];
  todoItems: Task[];
  startTime: Date;
  endTime?: Date;
  projectId: string;
  hostId: string;
  attendeeIds: string[];
  createdAt: Date;
}

interface KeyPoint {
  id: string;
  content: string;
  timestamp: Date;
  authorId: string;
}
```

## 7. 存储与同步策略

- **chrome.storage.local**：大容量本地存储，用于截图图片数据、缓存数据
- **chrome.storage.sync**：跨设备同步，存储批注、任务、收藏、设置等结构化数据
- **同步触发**：数据变更时自动同步，网络恢复时重试
- **冲突处理**：以最后修改时间为准，合并非冲突字段

## 8. 导出格式

支持导出为 JSON、Markdown、CSV 三种格式：
- **JSON**：完整数据结构导出，用于备份和迁移
- **Markdown**：会议摘要、任务清单的可读格式导出
- **CSV**：任务数据表格导出，支持Excel打开
