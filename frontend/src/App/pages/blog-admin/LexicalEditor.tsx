import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { ListItemNode, ListNode } from '@lexical/list';
import { CodeHighlightNode, CodeNode } from '@lexical/code';
import { LinkNode, AutoLinkNode } from '@lexical/link';
import { TRANSFORMERS } from '@lexical/markdown';
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getRoot, $insertNodes, $setSelection, type EditorState } from 'lexical';
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import LexicalToolbar from './LexicalToolbar';
import './LexicalEditor.css';

const editorConfig = {
  namespace: 'BlogEditor',
  theme: {
    paragraph: 'lex-paragraph',
    heading: {
      h2: 'lex-heading-h2',
      h3: 'lex-heading-h3',
      h4: 'lex-heading-h4',
    },
    list: {
      nested: {
        listitem: 'lex-nested-listitem',
      },
      ol: 'lex-ol',
      ul: 'lex-ul',
      listitem: 'lex-listitem',
    },
    quote: 'lex-quote',
    code: 'lex-code',
    codeHighlight: {
      aml: 'lex-tokenAttr',
      atom: 'lex-tokenAtom',
      attribute: 'lex-tokenAttr',
      builtin: 'lex-tokenBuiltin',
      char: 'lex-tokenChar',
      class: 'lex-tokenClass',
      cm: 'lex-tokenComment',
      constant: 'lex-tokenConstant',
      deleted: 'lex-tokenDeleted',
      doctag: 'lex-tokenDoctag',
      documentTag: 'lex-tokenDocumentTag',
      emphasis: 'lex-tokenEmphasis',
      function: 'lex-tokenFunction',
      keyword: 'lex-tokenKeyword',
      meta: 'lex-tokenMeta',
      name: 'lex-tokenName',
      number: 'lex-tokenNumber',
      operator: 'lex-tokenOperator',
      punctuation: 'lex-tokenPunctuation',
      regexp: 'lex-tokenRegexp',
      selector: 'lex-tokenSelector',
      string: 'lex-tokenString',
      tag: 'lex-tokenTag',
      template: 'lex-tokenTemplate',
      type: 'lex-tokenType',
      title: 'lex-tokenTitle',
      variable: 'lex-tokenVariable',
      emphasis_em: 'lex-tokenEmphasisEm',
    },
    link: 'lex-link',
    image: 'lex-image',
    text: {
      bold: 'lex-text-bold',
      italic: 'lex-text-italic',
      underline: 'lex-text-underline',
      strikethrough: 'lex-text-strikethrough',
      underlineStrikethrough: 'lex-text-underlineStrikethrough',
      code: 'lex-text-code',
    },
  },
  onError: (error: Error) => {
    console.error(error);
  },
  nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, CodeNode, CodeHighlightNode, LinkNode, AutoLinkNode],
};

interface LexicalEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

function EditorStateChangePlugin({ onChange }: { onChange: (html: string) => void }) {
  const [editor] = useLexicalComposerContext();

  return (
    <OnChangePlugin
      ignoreSelectionChange
      onChange={(editorState: EditorState) => {
        editorState.read(() => {
          const html = $generateHtmlFromNodes(editor);
          onChange(html);
        });
      }}
    />
  );
}

export function LexicalEditor({ value, onChange, placeholder = 'Digite o conteúdo do seu artigo...' }: LexicalEditorProps) {
  return (
    <LexicalComposer initialConfig={{
      ...editorConfig,
      editorState: value ? (editor) => {
        const document = new DOMParser().parseFromString(value, 'text/html');
        const nodes = $generateNodesFromDOM(editor, document);
        $getRoot().select();
        $insertNodes(nodes);
        $setSelection(null);
      } : undefined,
    }}>
      <div className="lex-editor-wrapper">
        <LexicalToolbar />
        <div className="lex-editor-container">
          <RichTextPlugin
            ErrorBoundary={LexicalErrorBoundary}
            contentEditable={<ContentEditable className="lex-editor-input" />}
            placeholder={<div className="lex-editor-placeholder">{placeholder}</div>}
          />
        </div>
        <HistoryPlugin />
        <ListPlugin />
        <LinkPlugin />
        <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
        <EditorStateChangePlugin onChange={onChange} />
      </div>
    </LexicalComposer>
  );
}
