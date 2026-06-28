import { ref, computed, onMounted } from 'vue';
import {
  getLorebooks, saveLorebook, deleteLorebook,
  getPresets, savePreset, deletePreset,
  getSettings, saveSettings, initializeDatabase,
  getChats, saveChat, deleteChat as deleteChatById,
  assemblePrompt, extractVariables, mergeVariables, USER_ROLE, truncateChatAt, branchChat,
  type Lorebook, type ChatPreset, type AppSettings, type ChatSession, type ChatMessage,
} from '../sillytavern';

export function useSillytavern() {
  const lorebooks = ref<Lorebook[]>([]);
  const presets = ref<ChatPreset[]>([]);
  const settings = ref<AppSettings | null>(null);
  const activeLorebookIds = ref<string[]>([]);
  const chats = ref<ChatSession[]>([]);
  const activeChatId = ref<string | null>(null);
  const isSending = ref(false);
  const isLoading = ref(true);

  onMounted(() => {
    loadAll();
  });

  const loadAll = async () => {
    isLoading.value = true;
    await initializeDatabase();
    const [l, p, s, c] = await Promise.all([getLorebooks(), getPresets(), getSettings(), getChats()]);
    lorebooks.value = l;
    presets.value = p;

    // Setup defaults if empty
    let currentSettings = s as AppSettings | undefined;
    if (!currentSettings) {
      currentSettings = {
        api: { baseUrl: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-3.5-turbo', timeout: 60000 },
        apiMode: 'single',
        userName: 'User',
        characterName: 'Character',
        activePresetId: null,
        activeLorebookIds: [],
        uiMode: 'game',
        customTags: ['maintext', 'option', 'sum', 'vars', 'thinking', 'think'],
        theme: 'dark',
        language: 'zh',
        autoSave: true,
        autoSaveInterval: 30,
        formatPromptTemplate: '',
        thinkingDisplay: 'fold'
      };
      await saveSettings(currentSettings);
    }

    settings.value = currentSettings || null;
    activeLorebookIds.value = currentSettings?.activeLorebookIds || [];
    chats.value = c;
    isLoading.value = false;
  };

  const activeChat = computed(() => chats.value.find(c => c.id === activeChatId.value) || null);

  const toggleLorebook = async (id: string) => {
    const newIds = activeLorebookIds.value.includes(id)
      ? activeLorebookIds.value.filter(i => i !== id)
      : [...activeLorebookIds.value, id];
    activeLorebookIds.value = newIds;
    if (settings.value) {
      const newSettings = JSON.parse(JSON.stringify({ ...settings.value, activeLorebookIds: newIds }));
      await saveSettings(newSettings);
      settings.value = newSettings;
    }
  };

  const updateSettings = async (updates: Partial<AppSettings>) => {
    if (!settings.value) return;
    const newSettings = JSON.parse(JSON.stringify({ ...settings.value, ...updates }));
    await saveSettings(newSettings);
    settings.value = newSettings;
  };

  const createChat = async (name?: string) => {
    if (!settings.value) throw new Error('Settings not loaded');
    const chatCount = chats.value.filter(c => c.characterName === settings.value!.characterName).length;
    const chatName = name || `${settings.value.characterName} - 新对话 ${chatCount + 1}`;
    const newChat: ChatSession = {
      id: crypto.randomUUID(),
      name: chatName,
      messages: [],
      characterName: settings.value.characterName,
      userName: settings.value.userName,
      presetId: settings.value.activePresetId || presets.value[0]?.id || null,
      lorebookIds: JSON.parse(JSON.stringify([...activeLorebookIds.value])),
      variables: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveChat(newChat);
    chats.value = [...chats.value, newChat];
    activeChatId.value = newChat.id;
    return newChat.id;
  };

  const loadChat = (id: string) => {
    if (activeChatId.value === id) return;
    activeChatId.value = id;
  };

  const deleteChat = async (id: string) => {
    await deleteChatById(id);
    chats.value = chats.value.filter(c => c.id !== id);
    if (activeChatId.value === id) activeChatId.value = null;
  };

  const updateVariables = async (updates: Record<string, string | number>) => {
    if (!activeChat.value) return;
    const merged = mergeVariables(activeChat.value.variables, updates);
    const updatedChat = JSON.parse(JSON.stringify({ ...activeChat.value, variables: merged, updatedAt: Date.now() }));
    await saveChat(updatedChat);
    chats.value = chats.value.map(c => c.id === updatedChat.id ? updatedChat : c);
  };

  const sendMessage = async (content: string) => {
    if (!settings.value || !activeChat.value) {
      throw new Error('No active chat or settings not loaded');
    }
    isSending.value = true;

    try {
      const activePreset = presets.value.find(p => p.id === settings.value!.activePresetId) || presets.value[0];
      if (!activePreset) throw new Error('No preset available');

      const activeBooks = lorebooks.value.filter(b => activeLorebookIds.value.includes(b.id));
      const currentVariables = activeChat.value.variables || {};

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content,
        timestamp: Date.now(),
        variables: { ...currentVariables },
      };

      const updatedMessages = [...activeChat.value.messages, userMessage];
      let updatedChat = { ...activeChat.value, messages: updatedMessages, updatedAt: Date.now() };

      const { messages: promptMessages } = assemblePrompt({
        userInput: content,
        history: updatedMessages,
        preset: activePreset,
        lorebooks: activeBooks,
        userName: settings.value.userName,
        characterName: settings.value.characterName,
        variables: currentVariables,
      });

      const requestBody: Record<string, any> = {
        model: activePreset.settings.openai_model || settings.value.api.model,
        messages: promptMessages,
      };
      if (activePreset.settings.temp_openai !== undefined) requestBody.temperature = activePreset.settings.temp_openai;
      if (activePreset.settings.openai_max_tokens !== undefined) requestBody.max_tokens = activePreset.settings.openai_max_tokens;
      if (activePreset.settings.top_p_openai !== undefined) requestBody.top_p = activePreset.settings.top_p_openai;
      if (activePreset.settings.freq_pen_openai !== undefined) requestBody.frequency_penalty = activePreset.settings.freq_pen_openai;
      if (activePreset.settings.pres_pen_openai !== undefined) requestBody.presence_penalty = activePreset.settings.pres_pen_openai;
      if (activePreset.settings.stream_openai !== undefined) requestBody.stream = activePreset.settings.stream_openai;

      const response = await fetch(settings.value.api.baseUrl + '/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${settings.value.api.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const data = await response.json();
      const rawReply = data.choices?.[0]?.message?.content || '';
      const { cleanedText: reply, updates: extractedVars } = extractVariables(rawReply);
      const nextVariables = mergeVariables(currentVariables, extractedVars);

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: reply,
        timestamp: Date.now(),
        variables: { ...nextVariables },
      };

      updatedChat = JSON.parse(JSON.stringify({ ...updatedChat, messages: [...updatedChat.messages, assistantMessage], variables: nextVariables }));
      await saveChat(updatedChat);
      chats.value = chats.value.map(c => c.id === updatedChat.id ? updatedChat : c);
    } finally {
      isSending.value = false;
    }
  };

  const editMessage = async (messageId: string, newContent: string) => {
    if (!activeChat.value) return;
    const idx = activeChat.value.messages.findIndex(m => m.id === messageId);
    if (idx === -1) return;
    if (activeChat.value.messages[idx].role !== USER_ROLE) return;

    const updatedChat = JSON.parse(JSON.stringify(truncateChatAt(activeChat.value, idx, activeChat.value.messages[idx].variables)));
    await saveChat(updatedChat);
    chats.value = chats.value.map(c => c.id === updatedChat.id ? updatedChat : c);
    await sendMessage(newContent);
  };

  const deleteMessagesFrom = async (messageId: string) => {
    if (!activeChat.value) return;
    const idx = activeChat.value.messages.findIndex(m => m.id === messageId);
    if (idx === -1) return;

    const updatedChat = JSON.parse(JSON.stringify(truncateChatAt(activeChat.value, idx)));
    await saveChat(updatedChat);
    chats.value = chats.value.map(c => c.id === updatedChat.id ? updatedChat : c);
  };

  const branchFromMessage = async (messageId: string, name?: string) => {
    if (!activeChat.value || !settings.value) throw new Error('No active chat');
    const idx = activeChat.value.messages.findIndex(m => m.id === messageId);
    if (idx === -1) throw new Error('Message not found');

    const branchCount = chats.value.filter(c => c.characterName === settings.value!.characterName).length;
    const branchName = name || `${settings.value.characterName} - 分支 ${branchCount + 1}`;
    const newChat = branchChat(activeChat.value, idx, {
      name: branchName,
      presetId: settings.value.activePresetId || presets.value[0]?.id || null,
      lorebookIds: [...activeLorebookIds.value],
      variables: activeChat.value.messages[idx].variables,
    });
    await saveChat(newChat);
    chats.value = [...chats.value, newChat];
    activeChatId.value = newChat.id;
    return newChat.id;
  };

  const savePresetWrap = async (preset: ChatPreset) => {
    // Vue Proxy objects cannot be cloned directly by IndexedDB (DataCloneError).
    // We must unwrap them by doing JSON.parse(JSON.stringify())
    const purePreset = JSON.parse(JSON.stringify(preset));
    await savePreset(purePreset);
    const idx = presets.value.findIndex(p => p.id === purePreset.id);
    if (idx >= 0) presets.value[idx] = purePreset;
    else presets.value.push(purePreset);
  };

  const deletePresetWrap = async (id: string) => {
    await deletePreset(id);
    presets.value = presets.value.filter(p => p.id !== id);
  };

  const saveLorebookWrap = async (book: Lorebook) => {
    const pureBook = JSON.parse(JSON.stringify(book));
    await saveLorebook(pureBook);
    const idx = lorebooks.value.findIndex(b => b.id === pureBook.id);
    if (idx >= 0) lorebooks.value[idx] = pureBook;
    else lorebooks.value.push(pureBook);
  };

  const deleteLorebookWrap = async (id: string) => {
    await deleteLorebook(id);
    lorebooks.value = lorebooks.value.filter(b => b.id !== id);
  };

  return {
    lorebooks: computed(() => lorebooks.value),
    presets: computed(() => presets.value),
    settings: computed(() => settings.value),
    activeLorebookIds: computed(() => activeLorebookIds.value),
    chats: computed(() => chats.value),
    activeChatId: computed(() => activeChatId.value),
    activeChat,
    isSending: computed(() => isSending.value),
    isLoading: computed(() => isLoading.value),
    loadAll,
    toggleLorebook,
    updateSettings,
    createChat,
    loadChat,
    deleteChat,
    sendMessage,
    updateVariables,
    editMessage,
    deleteMessagesFrom,
    branchFromMessage,
    saveLorebook: saveLorebookWrap,
    deleteLorebook: deleteLorebookWrap,
    savePreset: savePresetWrap,
    deletePreset: deletePresetWrap,
  };
}
