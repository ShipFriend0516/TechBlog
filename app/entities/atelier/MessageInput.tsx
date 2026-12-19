'use client';
import { KeyboardEvent, useRef, useState } from 'react';
import { EFFECT_REGISTRY, AtelierEffect } from '@/app/lib/atelierEffects';
import useThemeStore from '@/app/stores/useThemeStore';
import MarkdownPreview from '@uiw/react-markdown-preview';

const GUEST_MAX_LENGTH = 200;

interface MessageInputProps {
  onSend: (content: string) => void | boolean | Promise<void | boolean>;
  placeholder?: string;
  disabled?: boolean;
  isAdmin?: boolean;
}

// 하단 입력 바 — IME 조합 중엔 전송 안함, Enter 전송, Shift+Enter 줄바꿈
const MessageInput = ({
  onSend,
  placeholder,
  disabled = false,
  isAdmin = false,
}: MessageInputProps) => {
  const maxLength = isAdmin ? undefined : GUEST_MAX_LENGTH;
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const theme = useThemeStore((state) => state.theme);
  const isComposing = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
  };

  const handleCompositionStart = () => {
    isComposing.current = true;
  };

  const handleCompositionEnd = () => {
    isComposing.current = false;
  };

  const isOverLimit = maxLength !== undefined && input.length > maxLength;
  const detectedEffect: AtelierEffect | null = (() => {
    const trimmed = input.trimStart();
    for (const [key, cfg] of Object.entries(EFFECT_REGISTRY) as [AtelierEffect, typeof EFFECT_REGISTRY[AtelierEffect]][]) {
      if (trimmed.startsWith(cfg.command + ' ') && trimmed.length > cfg.command.length + 1) {
        return key;
      }
    }
    return null;
  })();

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || disabled || isSending || isOverLimit) return;
    setIsSending(true);
    try {
      const result = await onSend(trimmed);
      if (result === false) return;
      setInput('');
      setIsPreviewing(false);
      textareaRef.current?.focus();
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing.current) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTabClick = (preview: boolean) => {
    setIsPreviewing(preview);
    if (!preview) {
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      {/* 탭 */}
      <div className="flex self-start p-1 bg-surface rounded-full">
        <button
          type="button"
          onClick={() => handleTabClick(false)}
          className={`px-3 py-1 text-xs rounded-full transition-colors ${
            !isPreviewing ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'
          }`}
        >
          작성
        </button>
        <button
          type="button"
          onClick={() => handleTabClick(true)}
          className={`px-3 py-1 text-xs rounded-full transition-colors ${
            isPreviewing ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'
          }`}
        >
          미리보기
        </button>
      </div>

      {/* 이펙트 커맨드 힌트 */}
      <div className="h-5 flex items-center">
        {detectedEffect && (
          <p className={`text-xs ${EFFECT_REGISTRY[detectedEffect].hintColor} px-1 flex items-center gap-1`}>
            <span>{EFFECT_REGISTRY[detectedEffect].hintIcon}</span>
            {EFFECT_REGISTRY[detectedEffect].hintText}
          </p>
        )}
      </div>

      {/* 입력 영역 + 전송 버튼 */}
      <div className="flex gap-2 items-stretch">
        {isPreviewing ? (
          <div className="flex-1 min-h-[4.75rem] rounded-xl bg-raised p-3 text-sm text-fg overflow-y-auto">
            {input.trim() ? (
              <MarkdownPreview
                source={input}
                style={{ background: 'transparent', color: 'inherit', fontSize: 'inherit' }}
                wrapperElement={{ 'data-color-mode': theme }}
              />
            ) : (
              <span className="text-fg-faint">내용이 없어요</span>
            )}
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleChange}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            className={`input-field flex-1 resize-none p-3 disabled:opacity-50 ${
              isOverLimit ? 'ring-2 ring-danger focus:ring-danger' : ''
            }`}
            rows={2}
            placeholder={placeholder ?? '생각을 던져보세요... (Enter)'}
          />
        )}
        <button
          type="button"
          onClick={handleSend}
          disabled={!input.trim() || disabled || isSending || isOverLimit}
          className="px-4 rounded-xl bg-accent text-on-accent text-sm font-semibold transition-all hover:bg-accent-strong hover:shadow-glow-sm disabled:opacity-30 disabled:hover:bg-accent disabled:hover:shadow-none"
        >
          {isSending ? (
            <span className="inline-block w-4 h-4 border-2 border-on-accent/40 border-t-on-accent rounded-full animate-spin" />
          ) : (
            '전송'
          )}
        </button>
      </div>
    </div>
  );
};

export default MessageInput;
