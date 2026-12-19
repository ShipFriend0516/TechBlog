'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import ChatFeed from '@/app/entities/atelier/ChatFeed';
import MessageInput from '@/app/entities/atelier/MessageInput';
import NicknameGate from '@/app/entities/atelier/NicknameGate';
import useAtelierAuthor from '@/app/hooks/atelier/useAtelierAuthor';
import useAtelierMessages from '@/app/hooks/atelier/useAtelierMessages';
import useAtelierMutations from '@/app/hooks/atelier/useAtelierMutations';
import useToast from '@/app/hooks/useToast';
import { AtelierEmoji } from '@/app/types/Atelier';

const AtelierPage = () => {
  const toast = useToast();
  const author = useAtelierAuthor();

  const {
    messages,
    hasMore,
    isInitialLoading,
    isLoadingOlder,
    loadOlder,
    appendOptimistic,
    replaceOptimistic,
    removeOptimistic,
    updateMessage,
    removeMessage,
    getSnapshot,
    restoreMessage,
    lastAppendedId,
  } = useAtelierMessages({ limit: 30 });

  const mutations = useAtelierMutations({
    author: {
      nickname: author.nickname,
      githubId: author.githubUser?.id,
      avatarUrl: author.githubUser?.image,
      fingerprint: author.fingerprint,
      isAdmin: author.isAdmin,
    },
    messagesApi: {
      appendOptimistic,
      replaceOptimistic,
      removeOptimistic,
      updateMessage,
      removeMessage,
      getSnapshot,
      restoreMessage,
    },
  });

  // 닉네임 게이트 노출 여부
  const [isGateOpen, setIsGateOpen] = useState(false);

  // 루트 메시지 전송
  const handleSendRoot = async (content: string) => {
    if (author.needsNickname) {
      setIsGateOpen(true);
      return false;
    }
    await mutations.sendMessage(content);
  };

  const handleSubmitNickname = (nickname: string) => {
    author.setNickname(nickname);
    setIsGateOpen(false);
    toast.success(`${nickname}님, 환영해요!`);
  };

  const handleCloseGate = () => {
    setIsGateOpen(false);
  };

  const handleReact = async (messageId: string, emoji: AtelierEmoji) => {
    await mutations.toggleReaction(messageId, emoji);
  };

  const handleEdit = async (
    messageId: string,
    content: string
  ): Promise<boolean> => {
    return await mutations.editMessage(messageId, content);
  };

  const handleDelete = async (messageId: string) => {
    await mutations.deleteMessage(messageId);
  };

  const handleTogglePublic = async (messageId: string, isPublic: boolean) => {
    await mutations.togglePublic(messageId, isPublic);
  };

  const handleBlock = async (identifier: string) => {
    await mutations.blockUser(identifier);
  };

  // 답글 전송 후 부모 메시지의 threadCount 만 로컬 갱신
  const handleReplySent = (parentId: string) => {
    const parent = messages.find((m) => m._id === parentId);
    if (parent) {
      updateMessage(parentId, { threadCount: parent.threadCount + 1 });
    }
  };

  const placeholder = author.isAdmin
    ? '생각을 던져보세요... (Enter)'
    : '방문자 댓글... (Enter)';

  return (
    <>
      <section className="w-full max-w-6xl mx-auto px-4 h-[calc(100dvh-4rem)] flex flex-col gap-4 py-4">
        <div className="flex flex-col gap-4 flex-1 min-h-0">
          {/* 타이틀은 NavBar 이름 자리에 노출 */}
          <h1 className="sr-only">Atelier — 생각들을 던져두는 곳</h1>

          {/* 채팅 피드 */}
          <div className="relative flex-1 min-h-0">
            {/* 이전 메시지 로딩 스피너 */}
            {hasMore && (
              <div
                className={`absolute top-3 left-1/2 -translate-x-1/2 z-10 w-3 h-3 rounded-full border-2 border-raised border-t-accent transition-opacity duration-200 ${isLoadingOlder ? 'opacity-100 animate-spin' : 'opacity-0'}`}
              />
            )}
            <ChatFeed
              messages={messages}
              isAdmin={author.isAdmin}
              currentFingerprint={author.fingerprint}
              currentGithubId={author.githubUser?.id ?? null}
              hasMore={hasMore}
              isLoadingOlder={isLoadingOlder}
              isInitialLoading={isInitialLoading}
              onLoadOlder={loadOlder}
              onReact={handleReact}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onTogglePublic={handleTogglePublic}
              onBlock={handleBlock}
              onReplySent={handleReplySent}
              lastAppendedId={lastAppendedId}
            />
          </div>

          {/* 입력 */}
          <div className="shrink-0">
            <MessageInput
              onSend={handleSendRoot}
              placeholder={placeholder}
              isAdmin={author.isAdmin}
            />
          </div>

          {/* 닉네임 게이트 (익명 방문자 전용) */}
          {isGateOpen &&
            createPortal(
              <NicknameGate
                onSubmit={handleSubmitNickname}
                onClose={handleCloseGate}
              />,
              document.body
            )}
        </div>
      </section>
    </>
  );
};

export default AtelierPage;
