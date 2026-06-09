let selectionText = '';
let isScreenshotMode = false;
let screenshotOverlay: HTMLDivElement | null = null;
let startX = 0;
let startY = 0;

document.addEventListener('mouseup', (e) => {
  if (isScreenshotMode) return;
  
  const selection = window.getSelection();
  if (selection && selection.toString().trim()) {
    selectionText = selection.toString().trim();
    showFloatingButton(e.clientX, e.clientY);
  }
});

function showFloatingButton(x: number, y: number) {
  const existingBtn = document.getElementById('collabnote-float-btn');
  if (existingBtn) existingBtn.remove();

  const btn = document.createElement('div');
  btn.id = 'collabnote-float-btn';
  btn.innerHTML = `
    <button style="
      padding: 8px 12px;
      background: linear-gradient(135deg, #3B82F6, #6366F1);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s;
    " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0)'">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
      添加批注
    </button>
  `;
  btn.style.cssText = `
    position: fixed;
    z-index: 999999;
    left: ${x}px;
    top: ${y + 20}px;
    animation: collabnote-fadeIn 0.2s ease-out;
  `;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes collabnote-fadeIn {
      from { opacity: 0; transform: translateY(-5px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  btn.querySelector('button')?.addEventListener('click', () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      const pendingAnnotation = {
        text: selection.toString().trim(),
        url: window.location.href,
        xpath: getXPath(range.startContainer),
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
        timestamp: Date.now(),
      };
      
      chrome.storage.local.set({ pendingAnnotation });
    }
    chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
    btn.remove();
  });

  document.body.appendChild(btn);

  setTimeout(() => {
    const removeBtn = document.getElementById('collabnote-float-btn');
    if (removeBtn) removeBtn.remove();
  }, 5000);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'CREATE_ANNOTATION' && message.payload?.text) {
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    const rect = range?.getBoundingClientRect();
    
    const pendingAnnotation = {
      text: message.payload.text,
      url: window.location.href,
      xpath: range ? getXPath(range.startContainer) : '',
      rect: rect ? {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      } : null,
      timestamp: Date.now(),
    };
    
    chrome.storage.local.set({ pendingAnnotation });
    chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
  }

  if (message.type === 'START_SCREENSHOT') {
    startScreenshotMode();
  }

  if (message.type === 'ADD_FAVORITE') {
    const storageKey = 'collabnote_favorites';
    const userKey = 'collabnote_user';
    
    chrome.storage.sync.get([storageKey, userKey], (result) => {
      const storedFavorites = result[storageKey] ? JSON.parse(result[storageKey]) : [];
      const currentUser = result[userKey] ? JSON.parse(result[userKey]) : null;
      const currentUrl = window.location.href;
      
      const existing = storedFavorites.find((f: any) => 
        f.url === currentUrl && f.userId === (currentUser?.id || 'user-1')
      );
      
      if (existing) {
        return;
      }
      
      const newFavorite = {
        id: `fav-${Date.now()}`,
        url: currentUrl,
        title: document.title,
        favicon: `https://www.google.com/s2/favicons?domain=${window.location.hostname}&sz=32`,
        tags: [],
        userId: currentUser?.id || 'user-1',
        createdAt: new Date().toISOString(),
      };
      
      const updatedFavorites = [newFavorite, ...storedFavorites];
      chrome.storage.sync.set({ [storageKey]: JSON.stringify(updatedFavorites) });
    });
  }
});

function startScreenshotMode() {
  isScreenshotMode = true;
  document.body.style.cursor = 'crosshair';

  screenshotOverlay = document.createElement('div');
  screenshotOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.5);
    z-index: 999998;
    cursor: crosshair;
  `;

  const selectionBox = document.createElement('div');
  selectionBox.style.cssText = `
    position: absolute;
    border: 2px solid #3B82F6;
    background: rgba(59, 130, 246, 0.1);
    pointer-events: none;
    display: none;
  `;
  screenshotOverlay.appendChild(selectionBox);

  const toolbar = document.createElement('div');
  toolbar.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 10px;
    ">
      <span>拖拽选择截图区域</span>
      <button id="collabnote-cancel-screenshot" style="
        padding: 4px 12px;
        background: #EF4444;
        border: none;
        border-radius: 4px;
        color: white;
        cursor: pointer;
        font-size: 12px;
      ">取消</button>
    </div>
  `;
  screenshotOverlay.appendChild(toolbar);

  screenshotOverlay.addEventListener('mousedown', (e) => {
    startX = e.clientX;
    startY = e.clientY;
    selectionBox.style.display = 'block';
    selectionBox.style.left = `${startX}px`;
    selectionBox.style.top = `${startY}px`;
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
  });

  screenshotOverlay.addEventListener('mousemove', (e) => {
    if (selectionBox.style.display === 'block') {
      const width = e.clientX - startX;
      const height = e.clientY - startY;
      selectionBox.style.left = `${width < 0 ? e.clientX : startX}px`;
      selectionBox.style.top = `${height < 0 ? e.clientY : startY}px`;
      selectionBox.style.width = `${Math.abs(width)}px`;
      selectionBox.style.height = `${Math.abs(height)}px`;
    }
  });

  screenshotOverlay.addEventListener('mouseup', async (e) => {
    const endX = e.clientX;
    const endY = e.clientY;
    const width = Math.abs(endX - startX);
    const height = Math.abs(endY - startY);

    if (width > 10 && height > 10) {
      try {
        const left = Math.min(startX, endX);
        const top = Math.min(startY, endY);
        
        const dataUrl = await captureScreenshot(left, top, width, height);
        
        const pendingScreenshot = {
          imageData: dataUrl,
          url: window.location.href,
          title: document.title,
          timestamp: Date.now(),
        };
        
        chrome.storage.local.set({ pendingScreenshot });
      } catch (err) {
        console.error('Screenshot failed:', err);
      }
    }

    endScreenshotMode();
  });

  screenshotOverlay.querySelector('#collabnote-cancel-screenshot')?.addEventListener('click', () => {
    endScreenshotMode();
  });

  document.addEventListener('keydown', handleEscKey);
  document.body.appendChild(screenshotOverlay);
}

async function captureScreenshot(x: number, y: number, width: number, height: number): Promise<string> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_TAB' }, (dataUrl) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        canvas.width = width;
        canvas.height = height;
        
        const scaleX = img.naturalWidth / window.innerWidth;
        const scaleY = img.naturalHeight / window.innerHeight;
        
        ctx.drawImage(
          img,
          x * scaleX, y * scaleY, width * scaleX, height * scaleY,
          0, 0, width, height
        );
        
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    });
  });
}

function handleEscKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    endScreenshotMode();
  }
}

function endScreenshotMode() {
  isScreenshotMode = false;
  document.body.style.cursor = '';
  if (screenshotOverlay) {
    screenshotOverlay.remove();
    screenshotOverlay = null;
  }
  document.removeEventListener('keydown', handleEscKey);
}

function getXPath(element: Node): string {
  if (element.nodeType === Node.DOCUMENT_NODE) return '/';
  
  const parts: string[] = [];
  let currentNode: Node | null = element;
  
  while (currentNode && currentNode.nodeType !== Node.DOCUMENT_NODE) {
    if (currentNode.nodeType === Node.ELEMENT_NODE) {
      const el = currentNode as Element;
      let index = 1;
      let sibling = el.previousSibling;
      
      while (sibling) {
        if (sibling.nodeType === Node.ELEMENT_NODE && 
            (sibling as Element).tagName === el.tagName) {
          index++;
        }
        sibling = sibling.previousSibling;
      }
      
      const tagName = el.tagName.toLowerCase();
      parts.unshift(index > 1 ? `${tagName}[${index}]` : tagName);
    }
    currentNode = currentNode.parentNode;
  }
  
  return '/' + parts.join('/');
}

export {};
