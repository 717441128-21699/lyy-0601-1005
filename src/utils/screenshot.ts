import type { AnnotationElement } from '../types';

export async function captureVisibleTab(): Promise<string> {
  if (typeof chrome !== 'undefined' && chrome.tabs) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab.id) {
        return await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      }
    } catch (error) {
      console.error('Screenshot capture failed:', error);
    }
  }
  return createFallbackScreenshot();
}

function createFallbackScreenshot(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#1E293B');
    gradient.addColorStop(1, '#0F172A');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('截图预览', canvas.width / 2, canvas.height / 2);
  }
  return canvas.toDataURL('image/png');
}

export function renderAnnotationsOnCanvas(
  ctx: CanvasRenderingContext2D,
  annotations: AnnotationElement[],
  scale = 1
): void {
  annotations.forEach(annotation => {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.lineWidth = annotation.strokeWidth || 3;
    ctx.strokeStyle = annotation.color;
    ctx.fillStyle = annotation.color;

    switch (annotation.type) {
      case 'arrow':
        drawArrow(ctx, annotation);
        break;
      case 'highlight':
        drawHighlight(ctx, annotation);
        break;
      case 'rectangle':
        drawRectangle(ctx, annotation);
        break;
      case 'text':
        drawText(ctx, annotation);
        break;
      case 'freehand':
        drawFreehand(ctx, annotation);
        break;
    }
    ctx.restore();
  });
}

function drawArrow(ctx: CanvasRenderingContext2D, ann: AnnotationElement): void {
  const { x, y, endX = x, endY = y } = ann;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  const angle = Math.atan2(endY - y, endX - x);
  const headLength = 15;
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - headLength * Math.cos(angle - Math.PI / 6),
    endY - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - headLength * Math.cos(angle + Math.PI / 6),
    endY - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
}

function drawHighlight(ctx: CanvasRenderingContext2D, ann: AnnotationElement): void {
  const { x, y, width = 0, height = 0 } = ann;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(x, y, width, height);
  ctx.globalAlpha = 1;
}

function drawRectangle(ctx: CanvasRenderingContext2D, ann: AnnotationElement): void {
  const { x, y, width = 0, height = 0 } = ann;
  ctx.strokeRect(x, y, width, height);
}

function drawText(ctx: CanvasRenderingContext2D, ann: AnnotationElement): void {
  if (!ann.text) return;
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText(ann.text, ann.x, ann.y);
}

function drawFreehand(ctx: CanvasRenderingContext2D, ann: AnnotationElement): void {
  if (!ann.points || ann.points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(ann.points[0].x, ann.points[0].y);
  for (let i = 1; i < ann.points.length; i++) {
    ctx.lineTo(ann.points[i].x, ann.points[i].y);
  }
  ctx.stroke();
}

export function getXPath(element: Element): string {
  if (element.id !== '') {
    return `id("${element.id}")`;
  }
  if (element === document.body) {
    return element.tagName.toLowerCase();
  }

  let ix = 0;
  const siblings = element.parentNode?.childNodes || [];
  for (let i = 0; i < siblings.length; i++) {
    const sibling = siblings[i] as Element;
    if (sibling === element) {
      const parentPath = getXPath(element.parentNode as Element);
      return `${parentPath}/${element.tagName.toLowerCase()}[${ix + 1}]`;
    }
    if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
      ix++;
    }
  }
  return '';
}

export function getElementByXPath(xpath: string): Element | null {
  try {
    const result = document.evaluate(
      xpath,
      document,
      null,
      XPathResult.FIRST_ORDERED_NODE_TYPE,
      null
    );
    return result.singleNodeValue as Element | null;
  } catch {
    return null;
  }
}
