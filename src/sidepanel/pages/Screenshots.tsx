import React from 'react';
import {
  Camera,
  ArrowUpRight,
  Highlighter,
  Type,
  Square,
  Pencil,
  Trash2,
  Link2,
  MoreHorizontal,
  X,
  Download,
  Check,
  ChevronLeft,
  Plus,
  MessageSquare,
  CheckSquare,
  ExternalLink,
  Search,
} from 'lucide-react';
import type { Screenshot, AnnotationElement, AnnotationElementType, Task, Annotation } from '../../types';
import { useScreenshotStore } from '../../store/useScreenshotStore';
import { useUserStore } from '../../store/useUserStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useAnnotationStore } from '../../store/useAnnotationStore';
import { Card, CardBody } from '../../components/Card';
import { Avatar } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { SearchBar, ProjectFilter } from '../../components/SearchBar';
import { TagBadge } from '../../components/TagBadge';
import { formatDate } from '../../utils/date';
import { renderAnnotationsOnCanvas } from '../../utils/screenshot';
import clsx from 'clsx';

const annotationTools: { type: AnnotationElementType; icon: React.ElementType; label: string }[] = [
  { type: 'arrow', icon: ArrowUpRight, label: '箭头' },
  { type: 'highlight', icon: Highlighter, label: '高亮' },
  { type: 'rectangle', icon: Square, label: '矩形' },
  { type: 'text', icon: Type, label: '文字' },
  { type: 'freehand', icon: Pencil, label: '画笔' },
];

const colors = [
  { value: '#F43F5E', label: '红色' },
  { value: '#F59E0B', label: '橙色' },
  { value: '#10B981', label: '绿色' },
  { value: '#3B82F6', label: '蓝色' },
  { value: '#8B5CF6', label: '紫色' },
  { value: '#EC4899', label: '粉色' },
];

export const Screenshots: React.FC = () => {
  const { screenshots, getFilteredScreenshots, addAnnotation, removeAnnotation, deleteScreenshot, addLink, removeLink, init } = useScreenshotStore();
  const { members, projects, currentProjectId, setCurrentProject } = useUserStore();
  const { tasks } = useTaskStore();
  const { annotations } = useAnnotationStore();

  const [search, setSearch] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const handleStartScreenshot = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'START_SCREENSHOT' });
      }
    });
  };

  React.useEffect(() => {
    init();
  }, [init]);

  const filtered = React.useMemo(() => {
    return getFilteredScreenshots(currentProjectId, search)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [screenshots, currentProjectId, search, getFilteredScreenshots]);

  const author = (userId: string) => members.find(m => m.id === userId);
  const project = (projectId: string) => projects.find(p => p.id === projectId);
  const selected = screenshots.find(s => s.id === selectedId);

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-dark-700/50 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">截图标注</h2>
          <Button size="sm" leftIcon={<Camera size={14} />} onClick={handleStartScreenshot}>
            区域截图
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="搜索截图..."
            className="flex-1"
          />
          <ProjectFilter
            projects={projects}
            value={currentProjectId}
            onChange={setCurrentProject}
          />
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {selected ? (
          <ScreenshotDetail
            screenshot={selected}
            author={author(selected.authorId)}
            project={project(selected.projectId)}
            tasks={tasks}
            annotations={annotations}
            members={members}
            onBack={() => setSelectedId(null)}
            onAddAnnotation={(ann) => addAnnotation(selected.id, ann)}
            onRemoveAnnotation={(annId) => removeAnnotation(selected.id, annId)}
            onAddLink={(refId, refType) => addLink(selected.id, refId, refType)}
            onRemoveLink={(linkId) => removeLink(selected.id, linkId)}
            onDelete={() => {
              deleteScreenshot(selected.id);
              setSelectedId(null);
            }}
          />
        ) : (
          <div className="h-full overflow-y-auto p-4">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Camera size={48} className="text-dark-600 mb-3" />
                <p className="text-dark-400 text-sm">暂无截图</p>
                <p className="text-dark-500 text-xs mt-1">点击"区域截图"按钮开始</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filtered.map((screenshot, index) => (
                  <ScreenshotCard
                    key={screenshot.id}
                    screenshot={screenshot}
                    author={author(screenshot.authorId)}
                    project={project(screenshot.projectId)}
                    style={{ animationDelay: `${index * 30}ms` }}
                    onClick={() => setSelectedId(screenshot.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface ScreenshotCardProps {
  screenshot: Screenshot;
  author?: { id: string; name: string; avatar: string };
  project?: { id: string; name: string; color: string };
  style?: React.CSSProperties;
  onClick: () => void;
}

const ScreenshotCard: React.FC<ScreenshotCardProps> = ({
  screenshot,
  author,
  project,
  style,
  onClick,
}) => {
  return (
    <Card hover className="animate-fade-in animate-stagger" style={style} onClick={onClick}>
      <CardBody className="p-0 overflow-hidden">
        <div className="relative aspect-video bg-dark-800 overflow-hidden">
          <img
            src={screenshot.imageData}
            alt={screenshot.title}
            className="w-full h-full object-cover"
          />
          {screenshot.annotations.length > 0 && (
            <div className="absolute top-2 right-2 bg-dark-900/80 backdrop-blur-sm px-2 py-1 rounded-full text-xs text-white">
              {screenshot.annotations.length} 标注
            </div>
          )}
        </div>
        <div className="p-3">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h4 className="font-medium text-sm text-white line-clamp-1 flex-1">
              {screenshot.title}
            </h4>
            <IconButton size="xs">
              <MoreHorizontal size={14} />
            </IconButton>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <Avatar src={author?.avatar} alt={author?.name} size="xs" />
            <span className="text-xs text-dark-400">{author?.name}</span>
            <span className="text-xs text-dark-600">·</span>
            <span className="text-xs text-dark-500">{formatDate(screenshot.createdAt)}</span>
          </div>
          {project && (
            <TagBadge color="default">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              {project.name}
            </TagBadge>
          )}
        </div>
      </CardBody>
    </Card>
  );
};

interface ScreenshotDetailProps {
  screenshot: Screenshot;
  author?: { id: string; name: string; avatar: string };
  project?: { id: string; name: string; color: string };
  tasks: Task[];
  annotations: Annotation[];
  members: { id: string; name: string; avatar: string }[];
  onBack: () => void;
  onAddAnnotation: (annotation: Omit<AnnotationElement, 'id'>) => void;
  onRemoveAnnotation: (annotationId: string) => void;
  onAddLink: (referenceId: string, referenceType: 'task' | 'annotation') => void;
  onRemoveLink: (linkId: string) => void;
  onDelete: () => void;
}

const ScreenshotDetail: React.FC<ScreenshotDetailProps> = ({
  screenshot,
  author,
  project,
  tasks,
  annotations,
  members,
  onBack,
  onAddAnnotation,
  onRemoveAnnotation,
  onAddLink,
  onRemoveLink,
  onDelete,
}) => {
  const [showLinkModal, setShowLinkModal] = React.useState(false);
  const [linkType, setLinkType] = React.useState<'task' | 'annotation'>('task');
  const [selectedReference, setSelectedReference] = React.useState<string | null>(null);
  const [searchReference, setSearchReference] = React.useState('');

  const linkedTaskIds = screenshot.links.filter(l => l.referenceType === 'task').map(l => l.referenceId);
  const linkedAnnotationIds = screenshot.links.filter(l => l.referenceType === 'annotation').map(l => l.referenceId);

  const availableTasks = tasks.filter(t => !linkedTaskIds.includes(t.id));
  const availableAnnotations = annotations.filter(a => !linkedAnnotationIds.includes(a.id));

  const filteredTasks = availableTasks.filter(t =>
    t.title.toLowerCase().includes(searchReference.toLowerCase()) ||
    t.description.toLowerCase().includes(searchReference.toLowerCase())
  );
  const filteredAnnotations = availableAnnotations.filter(a =>
    a.text.toLowerCase().includes(searchReference.toLowerCase()) ||
    a.selectedText.toLowerCase().includes(searchReference.toLowerCase())
  );

  const handleAddLink = () => {
    if (selectedReference) {
      onAddLink(selectedReference, linkType);
      setShowLinkModal(false);
      setSelectedReference(null);
      setSearchReference('');
    }
  };
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [selectedTool, setSelectedTool] = React.useState<AnnotationElementType>('arrow');
  const [selectedColor, setSelectedColor] = React.useState(colors[0].value);
  const [isDrawing, setIsDrawing] = React.useState(false);
  const [startPos, setStartPos] = React.useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = React.useState({ x: 0, y: 0 });
  const [freehandPoints, setFreehandPoints] = React.useState<{ x: number; y: number }[]>([]);
  const [textInput, setTextInput] = React.useState('');
  const [showTextInput, setShowTextInput] = React.useState(false);
  const [textPos, setTextPos] = React.useState({ x: 0, y: 0 });
  const [selectedAnnotationId, setSelectedAnnotationId] = React.useState<string | null>(null);

  const imageRef = React.useRef<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = React.useState(false);

  React.useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImageLoaded(true);
    };
    img.src = screenshot.imageData;
  }, [screenshot.imageData]);

  React.useEffect(() => {
    if (!canvasRef.current || !imageLoaded || !imageRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = Math.min(
      canvas.clientWidth / imageRef.current.width,
      canvas.clientHeight / imageRef.current.height
    );

    canvas.width = imageRef.current.width;
    canvas.height = imageRef.current.height;

    ctx.drawImage(imageRef.current, 0, 0);
    renderAnnotationsOnCanvas(ctx, screenshot.annotations, 1);

    if (isDrawing && selectedTool !== 'text') {
      ctx.save();
      ctx.lineWidth = 3;
      ctx.strokeStyle = selectedColor;
      ctx.fillStyle = selectedColor;

      switch (selectedTool) {
        case 'arrow':
          drawArrowPreview(ctx, startPos.x, startPos.y, currentPos.x, currentPos.y);
          break;
        case 'highlight':
          ctx.globalAlpha = 0.3;
          ctx.fillRect(
            startPos.x,
            startPos.y,
            currentPos.x - startPos.x,
            currentPos.y - startPos.y
          );
          break;
        case 'rectangle':
          ctx.strokeRect(
            startPos.x,
            startPos.y,
            currentPos.x - startPos.x,
            currentPos.y - startPos.y
          );
          break;
        case 'freehand':
          if (freehandPoints.length > 1) {
            ctx.beginPath();
            ctx.moveTo(freehandPoints[0].x, freehandPoints[0].y);
            for (let i = 1; i < freehandPoints.length; i++) {
              ctx.lineTo(freehandPoints[i].x, freehandPoints[i].y);
            }
            ctx.stroke();
          }
          break;
      }
      ctx.restore();
    }
  }, [screenshot.annotations, imageLoaded, isDrawing, startPos, currentPos, freehandPoints, selectedTool, selectedColor]);

  const drawArrowPreview = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLength = 15;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLength * Math.cos(angle - Math.PI / 6),
      y2 - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLength * Math.cos(angle + Math.PI / 6),
      y2 - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isEditing) return;
    const pos = getCanvasCoords(e);
    setIsDrawing(true);
    setStartPos(pos);
    setCurrentPos(pos);

    if (selectedTool === 'text') {
      setTextPos(pos);
      setShowTextInput(true);
      setIsDrawing(false);
    } else if (selectedTool === 'freehand') {
      setFreehandPoints([pos]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pos = getCanvasCoords(e);
    setCurrentPos(pos);

    if (selectedTool === 'freehand') {
      setFreehandPoints(prev => [...prev, pos]);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (selectedTool === 'text') return;

    let annotation: Omit<AnnotationElement, 'id'> | null = null;

    switch (selectedTool) {
      case 'arrow':
        annotation = {
          type: 'arrow',
          x: startPos.x,
          y: startPos.y,
          endX: currentPos.x,
          endY: currentPos.y,
          color: selectedColor,
          strokeWidth: 3,
        };
        break;
      case 'highlight':
        annotation = {
          type: 'highlight',
          x: Math.min(startPos.x, currentPos.x),
          y: Math.min(startPos.y, currentPos.y),
          width: Math.abs(currentPos.x - startPos.x),
          height: Math.abs(currentPos.y - startPos.y),
          color: selectedColor,
        };
        break;
      case 'rectangle':
        annotation = {
          type: 'rectangle',
          x: Math.min(startPos.x, currentPos.x),
          y: Math.min(startPos.y, currentPos.y),
          width: Math.abs(currentPos.x - startPos.x),
          height: Math.abs(currentPos.y - startPos.y),
          color: selectedColor,
          strokeWidth: 3,
        };
        break;
      case 'freehand':
        if (freehandPoints.length > 1) {
          annotation = {
            type: 'freehand',
            x: freehandPoints[0].x,
            y: freehandPoints[0].y,
            color: selectedColor,
            strokeWidth: 3,
            points: freehandPoints,
          };
        }
        break;
    }

    if (annotation) {
      onAddAnnotation(annotation);
    }

    setFreehandPoints([]);
  };

  const handleTextSubmit = () => {
    if (!textInput.trim()) {
      setShowTextInput(false);
      return;
    }

    onAddAnnotation({
      type: 'text',
      x: textPos.x,
      y: textPos.y,
      color: selectedColor,
      text: textInput.trim(),
      strokeWidth: 3,
    });

    setTextInput('');
    setShowTextInput(false);
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `${screenshot.title}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 p-3 border-b border-dark-700/50">
        <IconButton size="sm" onClick={onBack}>
          <ChevronLeft size={16} />
        </IconButton>
        <h3 className="font-medium text-sm text-white flex-1 truncate">{screenshot.title}</h3>
        <Button
          size="xs"
          variant="secondary"
          leftIcon={<Link2 size={12} />}
          onClick={() => setShowLinkModal(true)}
        >
          关联
        </Button>
        <IconButton size="sm" onClick={handleDownload}>
          <Download size={16} />
        </IconButton>
        <IconButton size="sm" onClick={onDelete}>
          <Trash2 size={16} className="text-danger-500" />
        </IconButton>
      </div>

      {isEditing && (
        <div className="p-3 border-b border-dark-700/50 space-y-3">
          <div className="flex items-center gap-1">
            {annotationTools.map(tool => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.type}
                  onClick={() => setSelectedTool(tool.type)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    selectedTool === tool.type
                      ? 'bg-primary-500 text-white'
                      : 'bg-dark-700/50 text-dark-300 hover:bg-dark-700'
                  )}
                >
                  <Icon size={14} />
                  {tool.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-dark-400">颜色:</span>
            {colors.map(color => (
              <button
                key={color.value}
                onClick={() => setSelectedColor(color.value)}
                className={clsx(
                  'w-6 h-6 rounded-full transition-transform',
                  selectedColor === color.value && 'ring-2 ring-white scale-110'
                )}
                style={{ backgroundColor: color.value }}
              />
            ))}
            {selectedAnnotationId && (
              <Button
                size="xs"
                variant="secondary"
                className="ml-auto"
                onClick={() => {
                  onRemoveAnnotation(selectedAnnotationId);
                  setSelectedAnnotationId(null);
                }}
              >
                删除选中
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto p-4 bg-dark-900/50">
        <div className="relative inline-block max-w-full">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className={clsx(
              'max-w-full rounded-lg shadow-2xl',
              isEditing && 'cursor-crosshair'
            )}
            style={{ maxHeight: 'calc(100vh - 300px)' }}
          />

          {showTextInput && (
            <div
              className="absolute bg-dark-800 border border-primary-500 rounded-lg p-2 shadow-xl"
              style={{ left: textPos.x, top: textPos.y }}
            >
              <input
                type="text"
                value={textInput}
                onChange={e => setTextInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleTextSubmit()}
                placeholder="输入文字..."
                className="bg-transparent border-none outline-none text-sm text-white placeholder-dark-500 min-w-[150px]"
                autoFocus
              />
              <div className="flex justify-end gap-1 mt-1">
                <IconButton size="xs" onClick={() => setShowTextInput(false)}>
                  <X size={12} />
                </IconButton>
                <IconButton size="xs" onClick={handleTextSubmit}>
                  <Check size={12} className="text-success-500" />
                </IconButton>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-dark-700/50 bg-dark-800/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar src={author?.avatar} alt={author?.name} size="sm" />
            <div>
              <p className="text-sm text-white">{author?.name}</p>
              <p className="text-xs text-dark-500">{formatDate(screenshot.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {project && (
              <TagBadge color="default">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                {project.name}
              </TagBadge>
            )}
            <a
              href={screenshot.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-dark-400 hover:text-primary-400 transition-colors"
            >
              <Link2 size={12} />
              原页面
            </a>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Button
            variant={isEditing ? 'primary' : 'secondary'}
            size="sm"
            className="flex-1"
            onClick={() => setIsEditing(!isEditing)}
            leftIcon={isEditing ? <Check size={14} /> : <Pencil size={14} />}
          >
            {isEditing ? '完成标注' : '添加标注'}
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Download size={14} />} onClick={handleDownload}>
            下载
          </Button>
        </div>

        {screenshot.links.length > 0 && (
          <div className="mt-3 pt-3 border-t border-dark-700/50">
            <p className="text-xs text-dark-400 mb-2">
              关联内容 ({screenshot.links.length})
            </p>
            <div className="space-y-2">
              {screenshot.links.map(link => {
                if (link.referenceType === 'task') {
                  const task = tasks.find(t => t.id === link.referenceId);
                  if (!task) return null;
                  return (
                    <div key={link.id} className="flex items-center justify-between gap-2 px-2 py-1.5 bg-dark-700/30 rounded-lg">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <CheckSquare size={14} className="text-purple-400 flex-shrink-0" />
                        <span className="text-xs text-dark-200 truncate">{task.title}</span>
                      </div>
                      <IconButton
                        size="xs"
                        onClick={() => onRemoveLink(link.id)}
                        className="flex-shrink-0"
                      >
                        <X size={12} />
                      </IconButton>
                    </div>
                  );
                } else {
                  const annotation = annotations.find(a => a.id === link.referenceId);
                  if (!annotation) return null;
                  return (
                    <div key={link.id} className="flex items-center justify-between gap-2 px-2 py-1.5 bg-dark-700/30 rounded-lg">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <MessageSquare size={14} className="text-blue-400 flex-shrink-0" />
                        <span className="text-xs text-dark-200 truncate">{annotation.selectedText || annotation.text}</span>
                      </div>
                      <IconButton
                        size="xs"
                        onClick={() => onRemoveLink(link.id)}
                        className="flex-shrink-0"
                      >
                        <X size={12} />
                      </IconButton>
                    </div>
                  );
                }
              })}
            </div>
          </div>
        )}

        {screenshot.annotations.length > 0 && (
          <div className="mt-3 pt-3 border-t border-dark-700/50">
            <p className="text-xs text-dark-400 mb-2">
              标注列表 ({screenshot.annotations.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {screenshot.annotations.map((ann, index) => (
                <button
                  key={ann.id}
                  onClick={() => setSelectedAnnotationId(selectedAnnotationId === ann.id ? null : ann.id)}
                  className={clsx(
                    'px-2 py-1 text-xs rounded-lg transition-colors',
                    selectedAnnotationId === ann.id
                      ? 'bg-primary-500/20 text-primary-400'
                      : 'bg-dark-700/50 text-dark-400 hover:bg-dark-700'
                  )}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1"
                    style={{ backgroundColor: ann.color }}
                  />
                  {annotationTools.find(t => t.type === ann.type)?.label} {index + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {showLinkModal && (
        <div className="absolute inset-0 bg-dark-900/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-dark-800 rounded-xl border border-dark-700 w-full max-w-md mx-4 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-dark-700">
              <h3 className="font-medium text-white">关联内容</h3>
              <IconButton size="sm" onClick={() => setShowLinkModal(false)}>
                <X size={16} />
              </IconButton>
            </div>

            <div className="p-4 space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setLinkType('task');
                    setSelectedReference(null);
                    setSearchReference('');
                  }}
                  className={clsx(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    linkType === 'task'
                      ? 'bg-primary-500 text-white'
                      : 'bg-dark-700/50 text-dark-300 hover:bg-dark-700'
                  )}
                >
                  <CheckSquare size={16} />
                  任务
                </button>
                <button
                  onClick={() => {
                    setLinkType('annotation');
                    setSelectedReference(null);
                    setSearchReference('');
                  }}
                  className={clsx(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    linkType === 'annotation'
                      ? 'bg-primary-500 text-white'
                      : 'bg-dark-700/50 text-dark-300 hover:bg-dark-700'
                  )}
                >
                  <MessageSquare size={16} />
                  批注
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" size={16} />
                <input
                  type="text"
                  placeholder={`搜索${linkType === 'task' ? '任务' : '批注'}...`}
                  value={searchReference}
                  onChange={(e) => setSearchReference(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-dark-700/50 border border-dark-600 rounded-lg text-sm text-dark-100 placeholder:text-dark-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2">
                {linkType === 'task' ? (
                  filteredTasks.length > 0 ? (
                    filteredTasks.map(task => (
                      <button
                        key={task.id}
                        onClick={() => setSelectedReference(selectedReference === task.id ? null : task.id)}
                        className={clsx(
                          'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors',
                          selectedReference === task.id
                            ? 'bg-primary-500/20 border border-primary-500/50'
                            : 'bg-dark-700/30 hover:bg-dark-700/50 border border-transparent'
                        )}
                      >
                        <CheckSquare size={16} className={clsx(
                          'flex-shrink-0',
                          selectedReference === task.id ? 'text-primary-400' : 'text-purple-400'
                        )} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-dark-200 truncate">{task.title}</p>
                          <p className="text-xs text-dark-500 truncate">{task.description}</p>
                        </div>
                        {selectedReference === task.id && (
                          <Check size={16} className="text-primary-400 flex-shrink-0" />
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-8 text-dark-500 text-sm">
                      没有可关联的任务
                    </div>
                  )
                ) : (
                  filteredAnnotations.length > 0 ? (
                    filteredAnnotations.map(annotation => (
                      <button
                        key={annotation.id}
                        onClick={() => setSelectedReference(selectedReference === annotation.id ? null : annotation.id)}
                        className={clsx(
                          'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors',
                          selectedReference === annotation.id
                            ? 'bg-primary-500/20 border border-primary-500/50'
                            : 'bg-dark-700/30 hover:bg-dark-700/50 border border-transparent'
                        )}
                      >
                        <MessageSquare size={16} className={clsx(
                          'flex-shrink-0',
                          selectedReference === annotation.id ? 'text-primary-400' : 'text-blue-400'
                        )} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-dark-200 truncate">{annotation.selectedText || annotation.text}</p>
                          <p className="text-xs text-dark-500 truncate">{annotation.text}</p>
                        </div>
                        {selectedReference === annotation.id && (
                          <Check size={16} className="text-primary-400 flex-shrink-0" />
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-8 text-dark-500 text-sm">
                      没有可关联的批注
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="flex gap-2 p-4 border-t border-dark-700">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowLinkModal(false)}
              >
                取消
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={handleAddLink}
                disabled={!selectedReference}
              >
                确认关联
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
