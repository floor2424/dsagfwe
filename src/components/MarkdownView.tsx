import { useState, type ReactNode } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { getPreviewKind } from '../services/codePreviewUtils';
import { CodePreviewRunner } from './CodePreviewRunner';

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const previewKind = getPreviewKind(language);

  const handleCopy = () => {
    void navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="code-block-wrap">
      <div className="code-block-header">
        <span>{language || 'code'}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {previewKind && (
            <button
              type="button"
              className={`code-run-btn ${showPreview ? 'active' : ''}`}
              onClick={() => setShowPreview((v) => !v)}
            >
              <Play size={11} fill="currentColor" />
              <span>
                {showPreview
                  ? 'Hide Preview'
                  : previewKind === 'web' || previewKind === 'react'
                    ? 'Preview'
                    : 'Run'}
              </span>
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            onClick={handleCopy}
            style={{ padding: '3px 8px', fontSize: '11.5px' }}
          >
            {copied ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className="code-block-pre">
        <code>{code}</code>
      </pre>
      {showPreview && (
        <CodePreviewRunner
          language={language}
          code={code}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}

function renderInline(text: string): ReactNode[] {
  const tokens = text.split(
    /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g
  );
  return tokens.map((tok, idx) => {
    const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(tok);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: '#38bdf8',
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
            fontWeight: 600,
          }}
        >
          {linkMatch[1]} ↗
        </a>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length >= 2) {
      return (
        <code key={idx} className="inline-code">
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length >= 4) {
      return <strong key={idx}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length >= 2) {
      return <em key={idx}>{tok.slice(1, -1)}</em>;
    }
    return tok;
  });
}

function renderTextSegment(segment: string, keyPrefix: string): ReactNode[] {
  const lines = segment.split('\n');
  const elements: ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (idx: number) => {
    if (!listItems) return;
    if (listItems.ordered) {
      elements.push(
        <ol key={`${keyPrefix}-ol-${idx}`}>
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`${keyPrefix}-ul-${idx}`}>
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    if (trimmed === '---') {
      flushList(idx);
      elements.push(
        <hr
          key={`${keyPrefix}-hr-${idx}`}
          style={{
            border: 'none',
            borderTop: '1px solid rgba(167, 139, 250, 0.16)',
            margin: '14px 0',
          }}
        />
      );
      return;
    }

    if (trimmed.startsWith('### ')) {
      flushList(idx);
      elements.push(
        <h3 key={`${keyPrefix}-h3-${idx}`} style={{ fontSize: '16px' }}>
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushList(idx);
      elements.push(
        <h2 key={`${keyPrefix}-h2-${idx}`} style={{ fontSize: '18px' }}>
          {renderInline(trimmed.slice(3))}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith('# ')) {
      flushList(idx);
      elements.push(
        <h1 key={`${keyPrefix}-h1-${idx}`} style={{ fontSize: '20px' }}>
          {renderInline(trimmed.slice(2))}
        </h1>
      );
      return;
    }

    const bulletMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      if (!listItems || listItems.ordered) {
        flushList(idx);
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      if (!listItems || !listItems.ordered) {
        flushList(idx);
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(idx);
    elements.push(
      <p key={`${keyPrefix}-p-${idx}`}>{renderInline(rawLine)}</p>
    );
  });

  flushList(lines.length);
  return elements;
}

export function MarkdownView({
  content,
  isStreaming,
}: {
  content: string;
  isStreaming?: boolean;
}) {
  const blocks: ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let segIndex = 0;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const prose = content.slice(lastIndex, match.index);
      blocks.push(...renderTextSegment(prose, `seg-${segIndex++}`));
    }
    blocks.push(
      <CodeBlock
        key={`code-${segIndex++}`}
        language={match[1]}
        code={match[2].replace(/\n$/, '')}
      />
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    const remaining = content.slice(lastIndex);
    // Handle unclosed streaming code fence cleanly
    const openFence = remaining.indexOf('```');
    if (openFence >= 0) {
      const before = remaining.slice(0, openFence);
      if (before.trim()) {
        blocks.push(...renderTextSegment(before, `seg-${segIndex++}`));
      }
      const afterFence = remaining.slice(openFence + 3);
      const newlineIdx = afterFence.indexOf('\n');
      const lang = newlineIdx >= 0 ? afterFence.slice(0, newlineIdx).trim() : '';
      const partialCode = newlineIdx >= 0 ? afterFence.slice(newlineIdx + 1) : '';
      blocks.push(
        <CodeBlock
          key={`code-open-${segIndex++}`}
          language={lang}
          code={partialCode}
        />
      );
    } else {
      blocks.push(...renderTextSegment(remaining, `seg-${segIndex++}`));
    }
  }

  return (
    <div className="assistant-markdown">
      {blocks}
      {isStreaming && !content && (
        <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic', marginRight: '4px' }}>
          Thinking...
        </span>
      )}
      {isStreaming && <span className="streaming-cursor" />}
    </div>
  );
}
