import { create } from "zustand";
import type { ChannelId, UserId, Message } from "../types";

export const useChatStore = create<{
    currentUser: UserId;
    setCurrentUser: (u: UserId) => void;
    currentChannel: ChannelId;
    setCurrentChannel: (c: ChannelId) => void;
    drafts: Record<string, string>;
    setDraft: (key: string, value: string) => void;
    optimistic: Record<string, Message[]>;
    addOptimistic: (channel: ChannelId, msg: Message) => void;
    updateOptimistic: (
        channel: ChannelId,
        updater: (list: Message[]) => Message[]
    ) => void;
}>((set, get) => ({
    currentUser: "Sam",
    setCurrentUser: (u) => set({ currentUser: u }),
    currentChannel: "1",
    setCurrentChannel: (c) => set({ currentChannel: c }),
    drafts: {},
    setDraft: (key, value) => {
        const drafts = { ...get().drafts, [key]: value };
        set({ drafts });
    },

    optimistic: {},
    addOptimistic: (channel, msg) => {
        const cur = get().optimistic[channel] ?? [];
        set({ optimistic: { ...get().optimistic, [channel]: [...cur, msg] } });
    },
    updateOptimistic: (channel, updater) => {
        const cur = get().optimistic[channel] ?? [];
        set({ optimistic: { ...get().optimistic, [channel]: updater(cur) } });
    },
}));
