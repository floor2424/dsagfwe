import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Play, RefreshCw, Terminal, X } from 'lucide-react';

export type PreviewKind = 'web' | 'react' | 'js' | 'python' | null;

export function getPreviewKind(language: string): PreviewKind {
  const lang = language.trim().toLowerCase();
  if (['html', 'htm', 'svg', 'css'].includes(lang)) return 'web';
  if (['jsx', 'tsx', 'react'].includes(lang)) return 'react';
  if (['js', 'javascript', 'mjs', 'ts', 'typescript'].includes(lang)) return 'js';
  if (['py', 'python', 'python3'].includes(lang)) return 'python';
  return null;
}

function buildWebSrcDoc(language: string, code: string): string {
  const lang = language.trim().toLowerCase();
  if (lang === 'svg') {
    return `<!doctype html><html><head><style>
      html,body{margin:0;padding:16px;min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#0d0b1a;color:#f8f7ff;font-family:system-ui,sans-serif;}
      svg{max-width:100%;max-height:85vh;}
    </style></head><body>${code}</body></html>`;
  }
  if (lang === 'css') {
    return `<!doctype html><html><head><style>${code}</style></head><body style="padding:20px;font-family:system-ui,sans-serif;background:#0d0b1a;color:#f8f7ff;">
      <div class="card container box">
        <h2>CSS Preview</h2>
        <p>Sample paragraph with a <a href="#">link</a> and <button class="btn button">Button</button>.</p>
      </div>
    </body></html>`;
  }
  return code;
}

function buildReactSrcDoc(code: string, runId: string): string {
  // Strip import/export statements so standalone component snippets mount cleanly via UMD React + Babel
  const sanitized = code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, 'const __DefaultExport__ = ')
    .replace(/^\s*export\s+(?=function|const|class)/gm, '');

  const escaped = JSON.stringify(sanitized);
  return `<!doctype html><html><head>
    <meta charset="utf-8" />
    <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
      html,body{margin:0;padding:14px;background:#0f0d1f;color:#f8f7ff;font-family:Inter,system-ui,sans-serif;}
      #err{color:#fb7185;font-family:monospace;white-space:pre-wrap;font-size:13px;}
    </style>
  </head><body>
    <div id="root"></div>
    <pre id="err"></pre>
    <script>
      const send = (type, text) => window.parent.postMessage({ source: 'aurachat-runner', runId: ${JSON.stringify(runId)}, type, text }, '*');
      try {
        const src = ${escaped} + "\\n;const __Root__ = typeof __DefaultExport__ !== 'undefined' ? __DefaultExport__ : (typeof App !== 'undefined' ? App : null); if (__Root__) { ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(__Root__)); }";
        const transformed = Babel.transform(src, { presets: ['react', 'typescript'], filename: 'preview.tsx' }).code;
        eval(transformed);
        send('done', '');
      } catch (e) {
        document.getElementById('err').textContent = e && e.stack ? e.stack : String(e);
        send('error', String(e));
      }
    </script>
  </body></html>`;
}

function buildJsSrcDoc(language: string, code: string, runId: string): string {
  const isTs = ['ts', 'typescript'].includes(language.trim().toLowerCase());
  const escaped = JSON.stringify(code);

  if (isTs) {
    return `<!doctype html><html><head>
      <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    </head><body><script>
      const send = (type, text) => window.parent.postMessage({ source: 'aurachat-runner', runId: ${JSON.stringify(runId)}, type, text }, '*');
      const fmt = (...args) => args.map(a => {
        if (typeof a === 'string') return a;
        try { return JSON.stringify(a, null, 2); } catch { return String(a); }
      }).join(' ');
      console.log = (...a) => send('log', fmt(...a));
      console.info = (...a) => send('log', fmt(...a));
      console.warn = (...a) => send('warn', fmt(...a));
      console.error = (...a) => send('error', fmt(...a));
      try {
        const js = Babel.transform(${escaped}, { presets: ['typescript'], filename: 'snippet.ts' }).code;
        const result = eval(js);
        if (result !== undefined) send('log', '→ ' + fmt(result));
        send('done', '');
      } catch (e) {
        send('error', e && e.stack ? e.stack : String(e));
      }
    </script></body></html>`;
  }

  return `<!doctype html><html><body><script>
    const send = (type, text) => window.parent.postMessage({ source: 'aurachat-runner', runId: ${JSON.stringify(runId)}, type, text }, '*');
    const fmt = (...args) => args.map(a => {
      if (typeof a === 'string') return a;
      try { return JSON.stringify(a, null, 2); } catch { return String(a); }
    }).join(' ');
    console.log = (...a) => send('log', fmt(...a));
    console.info = (...a) => send('log', fmt(...a));
    console.warn = (...a) => send('warn', fmt(...a));
    console.error = (...a) => send('error', fmt(...a));
    try {
      const result = eval(${escaped});
      if (result !== undefined) send('log', '→ ' + fmt(result));
      send('done', '');
    } catch (e) {
      send('error', e && e.stack ? e.stack : String(e));
    }
  </script></body></html>`;
}

// Singleton lazy loader for Pyodide (in-browser WebAssembly Python 3.12)
type PyodideInstance = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (msg: string) => void }) => void;
  setStderr: (opts: { batched: (msg: string) => void }) => void;
};

let pyodidePromise: Promise<PyodideInstance> | null = null;

async function getPyodide(): Promise<PyodideInstance> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise<PyodideInstance>((resolve, reject) => {
    const win = window as unknown as {
      loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideInstance>;
    };
    const init = () => {
      if (!win.loadPyodide) {
        reject(new Error('Pyodide failed to initialize'));
        return;
      }
      win
        .loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/',
        })
        .then(resolve)
        .catch(reject);
    };
    if (win.loadPyodide) {
      init();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js';
    script.onload = init;
    script.onerror = () =>
      reject(new Error('Could not load Python WebAssembly runtime (Pyodide).'));
    document.head.appendChild(script);
  });
  return pyodidePromise;
}

interface LogLine {
  type: 'log' | 'warn' | 'error';
  text: string;
}

export function CodePreviewRunner({
  language,
  code,
  onClose,
}: {
  language: string;
  code: string;
  onClose: () => void;
}) {
  const kind = getPreviewKind(language);
  const [runCount, setRunCount] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState<'running' | 'done' | 'error'>('running');
  const [logs, setLogs] = useState<LogLine[]>([]);
  const runIdRef = useRef(`run-${Math.random().toString(36).slice(2, 9)}`);

  const executePython = useCallback(async () => {
    setStatus('running');
    setLogs([{ type: 'log', text: 'Loading Python (Pyodide WebAssembly)...' }]);
    try {
      const pyodide = await getPyodide();
      const collected: LogLine[] = [];
      pyodide.setStdout({
        batched: (msg: string) => {
          collected.push({ type: 'log', text: msg });
        },
      });
      pyodide.setStderr({
        batched: (msg: string) => {
          collected.push({ type: 'error', text: msg });
        },
      });
      const result = await pyodide.runPythonAsync(code);
      if (result !== undefined && result !== null) {
        collected.push({ type: 'log', text: `→ ${String(result)}` });
      }
      setLogs(
        collected.length > 0
          ? collected
          : [{ type: 'log', text: '(Finished with no stdout output)' }]
      );
      setStatus('done');
    } catch (err) {
      setLogs((prev) => [
        ...prev.filter((l) => !l.text.startsWith('Loading Python')),
        {
          type: 'error',
          text: err instanceof Error ? err.message : String(err),
        },
      ]);
      setStatus('error');
    }
  }, [code]);

  useEffect(() => {
    const currentRunId = `run-${Date.now()}-${runCount}`;
    runIdRef.current = currentRunId;

    if (kind === 'python') {
      void executePython();
      return;
    }

    if (kind === 'js') {
      setStatus('running');
      setLogs([]);
      const onMsg = (ev: MessageEvent) => {
        const d = ev.data as {
          source?: string;
          runId?: string;
          type?: string;
          text?: string;
        };
        if (d?.source !== 'aurachat-runner' || d?.runId !== currentRunId) return;
        if (d.type === 'done') {
          setStatus((prev) => (prev === 'error' ? 'error' : 'done'));
          return;
        }
        if (d.type === 'log' || d.type === 'warn' || d.type === 'error') {
          if (d.type === 'error') setStatus('error');
          setLogs((prev) => [
            ...prev,
            { type: d.type as 'log' | 'warn' | 'error', text: d.text || '' },
          ]);
        }
      };
      window.addEventListener('message', onMsg);
      return () => window.removeEventListener('message', onMsg);
    }

    setStatus('done');
  }, [kind, runCount, executePython]);

  const rerun = () => setRunCount((c) => c + 1);

  const renderBody = () => {
    if (kind === 'web' || kind === 'react') {
      const srcDoc =
        kind === 'web'
          ? buildWebSrcDoc(language, code)
          : buildReactSrcDoc(code, runIdRef.current);

      return (
        <iframe
          key={`${runCount}-${kind}`}
          title="Live Code Preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="code-preview-iframe"
          style={{ height: expanded ? '72vh' : '320px' }}
        />
      );
    }

    // JS/TS uses a hidden sandboxed iframe + console output; Python uses Pyodide + console output
    return (
      <>
        {kind === 'js' && (
          <iframe
            key={`${runCount}-js`}
            title="JS Sandbox"
            sandbox="allow-scripts"
            srcDoc={buildJsSrcDoc(language, code, `${runIdRef.current}`)}
            style={{ display: 'none' }}
          />
        )}
        <div className="code-console-output">
          {logs.length === 0 ? (
            <span style={{ color: 'var(--text-muted)' }}>
              {status === 'running'
                ? 'Running...'
                : '(Completed with no console output)'}
            </span>
          ) : (
            logs.map((line, i) => (
              <div
                key={i}
                className={`console-line console-${line.type}`}
              >
                {line.text}
              </div>
            ))
          )}
        </div>
      </>
    );
  };

  const panel = (
    <div className={`code-preview-drawer ${expanded ? 'expanded' : ''}`}>
      <div className="code-preview-bar">
        <span className="code-preview-title">
          {kind === 'web' || kind === 'react' ? (
            <Play size={12} color="#34d399" />
          ) : (
            <Terminal size={12} color="#a78bfa" />
          )}
          <span>
            {kind === 'web' || kind === 'react'
              ? 'Live Browser Preview'
              : kind === 'python'
                ? 'Python (WebAssembly) Output'
                : 'JavaScript Sandbox Output'}
          </span>
          {status === 'running' && (
            <span className="preview-status-pill">Running</span>
          )}
          {status === 'error' && (
            <span className="preview-status-pill error">Error</span>
          )}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            className="btn-ghost"
            style={{ padding: '3px 7px', fontSize: '11.5px' }}
            onClick={rerun}
            title="Re-run"
          >
            <RefreshCw size={12} />
            <span>Re-run</span>
          </button>

          {(kind === 'web' || kind === 'react') && (
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: '3px 7px', fontSize: '11.5px' }}
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? 'Exit Fullscreen' : 'Expand Preview'}
            >
              {expanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            </button>
          )}

          <button
            type="button"
            className="btn-ghost"
            style={{ padding: '3px 6px' }}
            onClick={onClose}
            title="Close preview"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {renderBody()}
    </div>
  );

  if (expanded) {
    return (
      <div className="modal-backdrop" onClick={() => setExpanded(false)}>
        <div
          className="modal-panel wide"
          style={{ maxWidth: '1040px', padding: '14px' }}
          onClick={(e) => e.stopPropagation()}
        >
          {panel}
        </div>
      </div>
    );
  }

  return panel;
}
