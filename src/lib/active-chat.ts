// Chat yang lagi dibuka, biar pesannya nggak dinotifikasi lagi
let activeChatId: number | null = null;

export const setActiveChat = (id: number | null) => {
  activeChatId = id;
};

export const getActiveChat = () => activeChatId;
