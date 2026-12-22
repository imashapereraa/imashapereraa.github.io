import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

const ArticleBody = styled.article`
  line-height: 1.72;
  color: #1f261e;
  font-size: 1rem;

  h1, h2, h3, h4, h5, h6 {
    margin-top: 1.8em;
    margin-bottom: 0.6em;
    font-weight: 600;
    scroll-margin-top: 2rem;
  }

  h2 {
    font-size: 1.45rem;
    border-bottom: 1px solid #d9e4cf;
    padding-bottom: 0.25rem;
  }

  h3 {
    font-size: 1.2rem;
  }

  p {
    margin-bottom: 1.1em;
  }

  a {
    color: #1f261e;
    text-decoration: underline;
    text-decoration-color: #b0acba;
    text-underline-offset: 2px;

    &:hover {
      opacity: 0.6;
    }
  }

  ul, ol {
    margin-bottom: 1.1em;
    padding-left: 1.5rem;
  }

  li + li {
    margin-top: 0.3rem;
  }

  img {
    max-width: 100%;
    height: auto;
    border-radius: 0.65rem;
    margin: 1.25rem 0;
    display: block;
    border: 1px solid #dde6d5;
  }

  pre {
    background-color: #eef4e9;
    border: 1px solid #d4e0ca;
    border-radius: 0.6rem;
    padding: 0.9rem 1.1rem;
    overflow-x: auto;
    font-size: 0.88rem;
    line-height: 1.55;
    margin: 1.25rem 0;
  }

  code {
    background-color: #eef4e9;
    border-radius: 0.3rem;
    padding: 0.1rem 0.35rem;
    font-size: 0.9em;
  }

  pre code {
    background: transparent;
    padding: 0;
    border-radius: 0;
    font-size: inherit;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 1.25rem 0;
    font-size: 0.94rem;
  }

  th, td {
    border: 1px solid #d4e0ca;
    padding: 0.5rem 0.75rem;
    text-align: left;
  }

  th {
    background-color: #eef4e9;
    font-weight: 600;
  }

  hr {
    border: none;
    border-top: 1px solid #d4e0ca;
    margin: 2rem 0;
  }

  input[type='checkbox'] {
    margin-right: 0.45rem;
    accent-color: #7c946a;
  }
`;

const StyledBlockquote = styled.blockquote`
  border-left: 3px solid #c0cfb2;
  background-color: #f1f7ed;
  padding: 0.7rem 1rem;
  margin: 1.2rem 0;
  border-radius: 0 0.45rem 0.45rem 0;

  > p:last-child {
    margin-bottom: 0;
  }
`;

const CALLOUT_STYLES: Record<string, { border: string; bg: string; label: string }> = {
  note: { border: '#7b99a8', bg: '#eef4f7', label: 'Note' },
  info: { border: '#7b99a8', bg: '#eef4f7', label: 'Info' },
  tip: { border: '#7c946a', bg: '#edf4e8', label: 'Tip' },
  hint: { border: '#7c946a', bg: '#edf4e8', label: 'Hint' },
  success: { border: '#6b9466', bg: '#ecf5ea', label: 'Success' },
  warning: { border: '#c49650', bg: '#fbf4e7', label: 'Warning' },
  caution: { border: '#bf6c60', bg: '#f9ecea', label: 'Caution' },
  danger: { border: '#bf6c60', bg: '#f9ecea', label: 'Danger' },
  bug: { border: '#bf6c60', bg: '#f9ecea', label: 'Bug' },
  important: { border: '#8e7ca3', bg: '#f2eef7', label: 'Important' },
  question: { border: '#8e7ca3', bg: '#f2eef7', label: 'Question' },
  example: { border: '#8e7ca3', bg: '#f2eef7', label: 'Example' },
  quote: { border: '#9aa09a', bg: '#f1f3f1', label: 'Quote' },
};

const CalloutBox = styled.aside<{ $border: string; $bg: string }>`
  border-left: 3px solid ${(p) => p.$border};
  background-color: ${(p) => p.$bg};
  border-radius: 0 0.5rem 0.5rem 0;
  padding: 0.75rem 1rem;
  margin: 1.25rem 0;

  > :last-child {
    margin-bottom: 0;
  }
`;

const CalloutTitle = styled.div`
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.35rem;
`;

function slugifyHeading(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getTextContent(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getTextContent).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getTextContent(node.props.children);
  }
  return '';
}

function createHeading(Tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') {
  return function Heading({ children }: { children?: React.ReactNode }) {
    const id = slugifyHeading(getTextContent(children));
    return <Tag id={id || undefined}>{children}</Tag>;
  };
}

function parseCallout(children: React.ReactNode) {
  const nodes = React.Children.toArray(children).filter(
    (child) => !(typeof child === 'string' && child.trim() === ''),
  );
  if (nodes.length === 0) return null;

  const first = nodes[0];
  if (!React.isValidElement<{ children?: React.ReactNode }>(first) || first.type !== 'p') {
    return null;
  }

  const firstLineChildren = React.Children.toArray(first.props.children);
  if (firstLineChildren.length === 0) return null;

  const leading = firstLineChildren[0];
  if (typeof leading !== 'string') return null;

  const match = leading.match(/^\s*\[!([a-zA-Z-]+)\][+-]?(?:[ \t]+([^\n]*))?(?:\n([\s\S]*))?$/);
  if (!match) return null;

  const type = match[1].toLowerCase();
  const customTitle = match[2]?.trim();
  const remainderFirstString = match[3] ?? '';
  const style = CALLOUT_STYLES[type] ?? {
    border: '#9aaa8d',
    bg: '#f1f7ed',
    label: type.charAt(0).toUpperCase() + type.slice(1),
  };

  const remainingFirstParagraph = [
    ...(remainderFirstString ? [remainderFirstString] : []),
    ...firstLineChildren.slice(1),
  ];

  // Drop leading <br /> if Obsidian callout had a hard line break after [!type]
  while (
    remainingFirstParagraph.length > 0 &&
    React.isValidElement(remainingFirstParagraph[0]) &&
    remainingFirstParagraph[0].type === 'br'
  ) {
    remainingFirstParagraph.shift();
  }

  const bodyNodes = [
    ...(remainingFirstParagraph.length > 0
      ? [<p key="callout-first-p">{remainingFirstParagraph}</p>]
      : []),
    ...nodes.slice(1),
  ];

  return {
    title: customTitle || style.label,
    border: style.border,
    bg: style.bg,
    bodyNodes,
  };
}

interface MarkdownRendererProps {
  content: string;
}

function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <ArticleBody>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: createHeading('h1'),
          h2: createHeading('h2'),
          h3: createHeading('h3'),
          h4: createHeading('h4'),
          h5: createHeading('h5'),
          h6: createHeading('h6'),
          a: ({ href, children }) => {
            if (!href) return <a>{children}</a>;
            if (href.startsWith('/')) {
              return <Link to={href}>{children}</Link>;
            }
            if (href.startsWith('#')) {
              return <a href={href}>{children}</a>;
            }
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          blockquote: ({ children }) => {
            const callout = parseCallout(children);
            if (!callout) {
              return <StyledBlockquote>{children}</StyledBlockquote>;
            }
            return (
              <CalloutBox $border={callout.border} $bg={callout.bg}>
                <CalloutTitle>{callout.title}</CalloutTitle>
                {callout.bodyNodes}
              </CalloutBox>
            );
          },
          img: ({ src, alt }) => (
            <img src={src} alt={alt ?? ''} loading="lazy" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </ArticleBody>
  );
}

export default MarkdownRenderer;
