(() => {
  const events = ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'];
  const shortcutCodes = new Set(['KeyC', 'KeyX', 'KeyA']);
  const shortcutKeys = new Set(['c', 'x', 'a']);
  const attrs = ['oncopy', 'oncut', 'oncontextmenu', 'onselectstart', 'ondragstart'];
  const attrSelector = attrs.map(a => `[${a}]`).join(',');

  const isEditableTarget = target => {
    if (!(target instanceof Element)) return false;
    if (target.isContentEditable) return true;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
    return Boolean(
      target.closest(
        '[contenteditable="true"], [contenteditable=""], [role="textbox"], .monaco-editor, .CodeMirror, .ProseMirror'
      )
    );
  };

  // نوقف وصول أحداث منع النسخ إلى سكربتات الموقع دون تعطيل المحررات أو السحب المشروع
  events.forEach(type => {
    window.addEventListener(type, e => {
      if (isEditableTarget(e.target)) return;
      if (type === 'dragstart' && e.target instanceof Element && e.target.closest('[draggable="true"]')) {
        return;
      }
      e.stopImmediatePropagation();
    }, true);
  });

  // اختصارات لوحة المفاتيح: Ctrl/Cmd + C, X, A (يدعم جميع تخطيطات لوحة المفاتيح)
  window.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || isEditableTarget(e.target)) return;
    const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
    if (shortcutCodes.has(e.code) || shortcutKeys.has(key)) {
      e.stopImmediatePropagation();
    }
  }, true);

  // CSS يلغي منع التحديد
  const style = document.createElement('style');
  style.textContent = `
    *, *::before, *::after {
      -webkit-user-select: text !important;
      user-select: text !important;
      -webkit-touch-callout: default !important;
    }
  `;

  const ensureStyle = () => {
    if (style.isConnected) return;
    const target = document.head || document.documentElement;
    if (target) target.appendChild(style);
  };

  const cleanNode = node => {
    if (!node || node.nodeType !== 1) return;
    attrs.forEach(a => {
      if (node.hasAttribute(a)) node.removeAttribute(a);
      try {
        if (node[a]) node[a] = null;
      } catch (_) {}
    });
  };

  const cleanSubtree = root => {
    if (!root) return;
    cleanNode(root);
    if (root.querySelectorAll) {
      root.querySelectorAll(attrSelector).forEach(cleanNode);
    }
  };

  const clearGlobalHandlers = () => {
    attrs.forEach(a => {
      try {
        if (document[a]) document[a] = null;
        if (window[a]) window[a] = null;
      } catch (_) {}
    });
  };

  const init = () => {
    ensureStyle();
    cleanSubtree(document.documentElement);
    clearGlobalHandlers();

    const observerTarget = document.documentElement || document;
    const observer = new MutationObserver(mutations => {
      ensureStyle();
      for (const m of mutations) {
        if (m.type === 'attributes') {
          cleanNode(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach(cleanSubtree);
        }
      }
    });

    observer.observe(observerTarget, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: attrs
    });
  };

  if (document.documentElement) {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    ensureStyle();
    cleanSubtree(document.documentElement);
    clearGlobalHandlers();
  });

  window.addEventListener('load', () => {
    ensureStyle();
    cleanSubtree(document.documentElement);
    clearGlobalHandlers();
  });
})();
