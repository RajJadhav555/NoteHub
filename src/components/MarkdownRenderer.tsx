import React from "react";
// @ts-ignore
const { useState } = React;
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import "katex/dist/katex.min.css";
import { Copy, Check } from "lucide-react/dist/esm/lucide-react";

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children: any;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const language = match?.[1] || "text";
  const codeText = String(children).replace(/\n$/, "");

  const handleCopy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(codeText).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      });
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-stone-200/80 dark:border-stone-800 bg-stone-950 text-stone-100 shadow-sm">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-stone-900 border-b border-stone-800 text-[11px] font-mono text-stone-400">
        <span className="uppercase tracking-wider">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-stone-800 text-stone-300 transition"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
        <code className={className}>{codeText}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  isStreaming = false,
  className = "",
}: {
  content: string;
  isStreaming?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`prose prose-sm dark:prose-invert max-w-none prose-headings:font-heading prose-headings:mt-3 prose-headings:mb-1.5 prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-table:text-xs ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code({ className: codeClassName, children, ...props }: any) {
            const isBlock = Boolean(codeClassName) || String(children).includes("\n");
            if (isBlock) {
              return <CodeBlock className={codeClassName}>{children}</CodeBlock>;
            }
            return (
              <code
                className="px-1.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 font-mono text-[12px] text-indigo-600 dark:text-indigo-300"
                {...props}
              >
                {children}
              </code>
            );
          },
          table({ children }: any) {
            return (
              <div className="my-3 overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
                <table className="w-full text-left border-collapse">{children}</table>
              </div>
            );
          },
          th({ children }: any) {
            return (
              <th className="px-3 py-2 bg-stone-100 dark:bg-stone-800/80 font-semibold text-xs border-b border-stone-200 dark:border-stone-700">
                {children}
              </th>
            );
          },
          td({ children }: any) {
            return (
              <td className="px-3 py-2 border-b border-stone-100 dark:border-stone-800/60 text-xs">
                {children}
              </td>
            );
          },
        }}
      >
        {content || ""}
      </ReactMarkdown>
      {isStreaming && (
        <span
          className="inline-block w-2 h-4 ml-1 align-middle bg-indigo-500 dark:bg-indigo-400 animate-pulse rounded-[2px]"
          aria-label="Streaming response"
        />
      )}
    </div>
  );
}
