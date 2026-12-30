import { useCallback, useEffect, useRef, useState } from 'react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  FORMAT_TEXT_COMMAND, $createParagraphNode, $getSelection, $isRangeSelection,
  $setSelection, $getRoot, COMMAND_PRIORITY_HIGH, KEY_DOWN_COMMAND, type RangeSelection,
} from 'lexical';
import { $setBlocksType } from '@lexical/selection';
import { $isHeadingNode, $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { $insertList, $isListNode, $removeList } from '@lexical/list';
import { $createLinkNode, $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import { $createTextNode } from 'lexical';
import { createPortal } from 'react-dom';
import { $createCodeNode } from '@lexical/code';
import './LexicalToolbar.css';

function $getBlockType(selection: RangeSelection) {
  const node = selection.anchor.getNode();
  for (const block of [node, ...node.getParents()]) {
    if ($isHeadingNode(block)) return block.getTag();
    if ($isListNode(block)) return block.getListType();
    if (block.getType() === 'quote' || block.getType() === 'code') return block.getType();
  }
  return 'normal';
}

export default function LexicalToolbar() {
  const [editor] = useLexicalComposerContext();
  const [blockType, setBlockType] = useState('normal');
  const lastSelection = useRef<RangeSelection | null>(null);

  useEffect(() => {
    const syncBlock = () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      // The native select can take focus away from the editor.
      lastSelection.current = selection.clone();
      setBlockType($getBlockType(selection));
    };
    editor.getEditorState().read(syncBlock);
    return editor.registerUpdateListener(({ editorState }) => editorState.read(syncBlock));
  }, [editor]);

  function changeBlock(value: string) {
    editor.update(() => {
      if (!$getSelection() && lastSelection.current) {
        $setSelection(lastSelection.current.clone());
      }
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      if (value === 'bullet' || value === 'number') {
        $insertList(value);
        return;
      }
      const current = $getBlockType(selection);
      if (current === 'bullet' || current === 'number' || current === 'check') {
        $removeList();
      }
      const range = $getSelection();
      if (!$isRangeSelection(range)) return;
      $setBlocksType(range, () => {
        if (value === 'h2' || value === 'h3' || value === 'h4') return $createHeadingNode(value);
        if (value === 'quote') return $createQuoteNode();
        if (value === 'code') return $createCodeNode();
        return $createParagraphNode();
      });
    });
  }

  const handleFormat = useCallback(
    (format: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code') => {
      editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
    },
    [editor]
  );

  const dialog = useRef<HTMLDialogElement>(null);
  const address = useRef<HTMLInputElement>(null);
  const linkSelection = useRef<RangeSelection | null>(null);
  const [editingLink, setEditingLink] = useState(false);

  const handleLink = useCallback(() => {
    const input = address.current;
    if (!input || !dialog.current) return;
    editor.getEditorState().read(() => {
      const current = $getSelection();
      const selection = $isRangeSelection(current) ? current : lastSelection.current;
      linkSelection.current = selection?.clone() ?? null;
      const node = selection?.anchor.getNode();
      const link = node && [node, ...node.getParents()].find($isLinkNode);
      setEditingLink(Boolean(link));
      input.value = link?.getURL() ?? '';
    });
    input.setCustomValidity('');
    dialog.current.showModal();
    input.select();
  }, [editor]);

  useEffect(() => editor.registerCommand(KEY_DOWN_COMMAND, event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return false;
    event.preventDefault();
    handleLink();
    return true;
  }, COMMAND_PRIORITY_HIGH), [editor, handleLink]);

  function applyLink(url: string | null) {
    dialog.current?.close();
    editor.update(() => {
      const selection = linkSelection.current ?? $getRoot().selectEnd();
      $setSelection(selection);
      if (url && selection.isCollapsed() && !editingLink) {
        selection.insertNodes([$createLinkNode(url).append($createTextNode(url))]);
      } else {
        editor.dispatchCommand(TOGGLE_LINK_COMMAND, url);
      }
    });
  }

  return (
    <div className="lex-toolbar">
      <div className="lex-toolbar-group">
        <select
          className="lex-toolbar-select"
          aria-label="Formato do bloco"
          value={blockType}
          onChange={(event) => changeBlock(event.target.value)}
        >
          <option value="normal">Texto Normal</option>
          <option value="h2">Título</option>
          <option value="h3">Subtítulo</option>
          <option value="h4">Subtítulo Menor</option>
          <option value="quote">Citação</option>
          <option value="code">Bloco de código</option>
          <option value="number">Lista numerada</option>
          <option value="bullet">Lista com marcadores</option>
        </select>
      </div>

      <div className="lex-toolbar-divider"></div>

      <div className="lex-toolbar-group">
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => handleFormat('bold')}
          title="Negrito (Ctrl+B)"
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => handleFormat('italic')}
          title="Itálico (Ctrl+I)"
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => handleFormat('underline')}
          title="Sublinhado (Ctrl+U)"
        >
          <u>U</u>
        </button>
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => handleFormat('strikethrough')}
          title="Tachado"
        >
          <s>S</s>
        </button>
      </div>

      <div className="lex-toolbar-divider"></div>

      <div className="lex-toolbar-group">
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => changeBlock('quote')}
          title="Citação"
        >
          "
        </button>
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => changeBlock('code')}
          title="Bloco de Código"
        >
          &lt;&gt;
        </button>
      </div>

      <div className="lex-toolbar-divider"></div>

      <div className="lex-toolbar-group">
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => changeBlock('number')}
          title="Lista Numerada"
        >
          1.
        </button>
        <button
          type="button"
          className="lex-toolbar-button"
          onClick={() => changeBlock('bullet')}
          title="Lista com Bullets"
        >
          •
        </button>
      </div>

      <div className="lex-toolbar-divider"></div>

      <div className="lex-toolbar-group">
        <button
          type="button"
          className="lex-toolbar-button"
          onMouseDown={event => event.preventDefault()}
          onClick={handleLink}
          aria-label="Inserir ou editar link"
          title="Link (Ctrl+K)"
        >
          🔗
        </button>
        {createPortal(
          <dialog ref={dialog} className="lex-link-dialog" aria-label="Link">
            <form onSubmit={event => {
              event.preventDefault();
              event.stopPropagation();
              const input = address.current!;
              const value = input.value.trim();
              let url: URL;
              try {
                url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : 'https://' + value);
                if (!['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) throw new Error();
              } catch {
                input.setCustomValidity('Informe um endereço válido, como https://exemplo.com.');
                input.reportValidity();
                return;
              }
              applyLink(url.href);
            }}>
              <label htmlFor="lex-link-address">Endereço do link</label>
              <input id="lex-link-address" ref={address} required placeholder="https://exemplo.com"
                onInput={event => event.currentTarget.setCustomValidity('')} />
              <div>
                {editingLink && <button type="button" onClick={() => applyLink(null)}>Remover link</button>}
                <button type="button" onClick={() => dialog.current?.close()}>Cancelar</button>
                <button type="submit">Aplicar</button>
              </div>
            </form>
          </dialog>,
          document.body,
        )}
      </div>
    </div>
  );
}
